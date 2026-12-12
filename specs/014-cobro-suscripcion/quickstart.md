# Quickstart: validar el cobro de suscripción (spec 014)

Guía de validación de punta a punta. Contratos: [routes.md](contracts/routes.md),
[billing-db.md](contracts/billing-db.md). Modelo: [data-model.md](data-model.md).

## Prerrequisitos

1. **Base**: migración de billing aplicada a **Almaceo-sandbox** desde el repo de la app
   (research R2). Su test SQL termina en `OK billing_fintoc`.
   Clon de trabajo: `Desktop/Desarrollo/storeflow` (github.com/Robin-builds/storeflow, rama
   `014-cobro-suscripcion`, hooks con `git config core.hooksPath .githooks`). Archivos:
   `supabase/migrations/20261212120000_billing_fintoc.sql` y `supabase/tests/billing_fintoc.sql`.
2. **Fintoc**: cuenta en modo test, con un endpoint de webhook apuntando a
   `<url de la vista previa>/api/fintoc/webhook` y suscrito a: `checkout_session.finished`,
   `checkout_session.expired`, `invoice.paid`, `invoice.payment_failed` y, si existe,
   `subscription.canceled`.
3. **Vercel (Preview)**: `FINTOC_SECRET_KEY` (test), `FINTOC_WEBHOOK_SECRET`, `SUPABASE_URL` y
   `SUPABASE_SERVICE_ROLE_KEY` de Sandbox (research R15). Las vistas previas tienen protección
   SSO: se leen con `vercel curl` (memoria del proyecto).
4. **Cuenta de prueba en la app** (Sandbox) con un correo conocido, por ejemplo
   `qa-cobro@<dominio de prueba>`.

## 1. Verificadores automáticos (sin Fintoc)

```bash
npm run build
npx playwright test tests/e2e/billing-webhook.spec.ts tests/e2e/billing-checkout.spec.ts tests/e2e/traceability.spec.ts
```

Esperado:
- Webhook sin firma, con firma inválida o con `t` de hace más de 5 min → 401 (SC-002).
- Checkout con RUT inválido, correo inválido, `plan=free`, combinación sin cobro activo → 400; un
  `amount` alterado no cambia el monto (FR-003, SC-005).
- Sin variables de Fintoc → el botón abre el formulario de intención (FR-008).
- Trazabilidad: ningún FR-0xx de la 014 queda sin test.

> Antes de correr la suite e2e, revisar que no quede un `next start` huérfano en :3100 (memoria del
> proyecto).

## 2. Contratación en modo test (SC-001, 8 casos)

Para cada combinación Standard/Premium × mensual/anual, con la bandera Fundador encendida y apagada:

1. En la vista previa, `/planes`, tocar el botón del plan y completar correo de la cuenta de prueba,
   RUT válido y nombre.
2. Pagar con la tarjeta de prueba de Fintoc.
3. Esperado en la página de retorno: "Pago confirmado" con plan, periodicidad y próxima fecha de
   cobro, sin montos. El monto exacto se verifica en el panel de Fintoc y en el correo.
4. Esperado en la app (Sandbox, sesión de la cuenta de prueba): `obtener_entitlement()` devuelve
   el plan (Premium si quedó Fundador) y `vencimiento` = fin del período + 7 días (+7 más si es
   Fundador).
5. Esperado en los correos: confirmación al cliente (requiere `almaceo.cl` verificado en Resend,
   research R12) y "Nueva suscripción" al owner, con "Fundador N de 100" cuando aplica.
6. Antes del caso siguiente, liberar la cuenta: cancelar la suscripción en el panel de Fintoc o
   seguir el paso 4 de abajo.

Resultados (2026-12-12, vista previa de la rama, Almaceo-sandbox):
- Standard mensual (16:55): avisos 200, pero `finished` e `invoice.paid` llegaron en paralelo y
  el segundo se tomó como duplicado (cobro `duplicado`, suscripción cancelada en Fintoc).
  Corregido en el repo de la app, migración `20261212200000_billing_carrera_mismo_intento.sql`
  (commit `a2bc454`), con su caso en `supabase/tests/billing_fintoc.sql`.
- Premium mensual (17:04), ya con el arreglo: avisos 200 en paralelo, suscripción `activa`,
  cobro `pagado`, sin cancelación en Fintoc. Correo sin cuenta → `SIN_CUENTA`.
- Nota de configuración: el webhook de Preview necesita `?x-vercel-protection-bypass=<código>` en
  la URL (sin los signos `<` `>`), o Vercel responde 401 "Protected by Vercel Authentication".

Anotar aquí el resultado y lo que se verificó del proveedor:
- Standard anual (17:12): avisos 200, suscripción `activa`, cobro `pagado` de $119.900 con
  período 12-12-2026 → 12-12-2027.
- Premium anual (17:36): suscripción `activa`, cobro `pagado` de $219.900 por un año.
- Con la oferta Fundador apagada (solo afecta a Standard; Premium nunca la muestra):
  Standard mensual (17:41) y Standard anual (17:42) → `fundador_mostrado = false`, suscripción
  `activa` y cobro `pagado` de $11.990 y $119.900. La bandera se volvió a encender después.
- Las preguntas de reintentos y `subscription.canceled` se responden en T047 (cobro fallido).
- Intervalo anual aceptado (`year` o `month`×12): **`year`** (`ANNUAL_INTERVAL` no cambia) (research R4)
- Calendario de los 5 reintentos: no se puede provocar en modo test (no hay forma de hacer fallar
  una renovación a pedido). Queda el margen de 7 días; revisar con el primer cobro fallido real
  (research R7). El endpoint ya está suscrito a `invoice.payment_failed` y el aviso de prueba
  llega (200, `pendiente_union` por ser una suscripción de ejemplo). La lógica la cubre el test SQL.
- ¿Existe `subscription.canceled`? **No.** Fintoc solo ofrece `subscription.payment_method_updated`,
  `subscription.payment_method_update_failed` y `subscription_intent.*`. Una cancelación hecha en
  el panel de Fintoc no avisa a la app: aplicar la baja a mano (§ 4) (research R6).

## 3. Casos de borde en modo test

**T047 (2026-12-12), resultados:**
- Correo ya suscrito → "Ese correo ya tiene una suscripción…" (409), sin abrir el pago. OK.
- Abandonar el pago a mitad (cerrar la ventana) → intento en `creado`, sin suscripción ni cobro;
  pasa a `expirado` cuando llegue `checkout_session.expired`.
- RUT que ya es cliente en Fintoc → antes 409 `conflicted_request` y "No pudimos preparar el pago";
  corregido en `ef1f5ec` (se busca el cliente por RUT y se reutiliza). Verificado en la vista
  previa con un RUT que chocaba: abre el pago de Fintoc.
- Aviso repetido: "Enviar webhook de prueba" de `invoice.paid` dos veces. Fintoc manda cada vez un
  id de evento nuevo con la misma factura de ejemplo (`inv_00000000`, `sub_00000000`). Ambos 200 y
  `pendiente_union`, sin cobros ni suscripciones nuevas. El mismo id repetido ya se probó en T022.
- PAC: funciona. Standard mensual (19:16) con PAC → `activa` y cobro `pagado`; también fueron con
  PAC las compras de 17:04, 17:36 y 17:41. En modo test el PAC se confirma al instante, así que el
  estado "Pago en proceso" con demora real solo se verá en producción.
- `success_url` y `cancel_url` son la misma página: al volver con "cancelar" se ve "Pago en
  proceso" hasta que la sesión vence, no "No se realizó el cobro" de inmediato. Pendiente de mejora,
  no bloquea.

**T022 (2026-12-12), avisos firmados a mano y enviados con `vercel curl` a la vista previa:**
A = `finished` → `paid`, B = `paid` → `finished`; cada aviso enviado dos veces. Los 8 respondieron
200. En Sandbox, ambos terminan iguales: suscripción `activa` con período hasta 12-01-2027,
**un solo cobro** `pagado` y 4 avisos registrados (los repetidos no se guardan otra vez). En B,
`invoice.paid` crea y activa la suscripción por el customer, y el `finished` posterior queda
`sin_efecto`. Datos de prueba: `delivered+t022a@resend.dev` y `delivered+t022b@resend.dev`.
Para firmar se usa el secreto del panel de Fintoc: `vercel env pull` no entrega variables cifradas.
En Git Bash, `vercel curl /api/...` necesita `MSYS_NO_PATHCONV=1`.

| Caso | Cómo | Esperado |
|---|---|---|
| Pago en proceso | pagar con PAC de prueba | "Pago en proceso" → cambia solo o, a los 2 min, "te avisaremos por correo" |
| Cancelar en el checkout | volver con "cancelar" | "No se realizó el cobro"; nada en `billing.suscripciones` |
| Correo ya suscrito | contratar de nuevo con el mismo correo | mensaje "ya tienes una suscripción" (409) |
| Correo sin cuenta | pagar con un correo nuevo, luego crear la cuenta en la app | correo `SIN_CUENTA` al owner; al crear la cuenta, plan habilitado |
| Cobro de renovación fallido | tarjeta de prueba que falla en la renovación (o reintento forzado) | `pago_pendiente`, plan sigue, correo con enlace de pago |
| Reintentos agotados | forzar el último fallo | `cancelada`, app en Free, suscripción cancelada en Fintoc |
| Aviso repetido | reenviar un evento desde el panel de Fintoc | 200 y sin cambios |

## 4. Operaciones del owner

- **Cerrar la oferta Fundador** (research R11): poner `founder: false` en Standard
  (`src/content/planes.ts`), desplegar y fijar el cupo en lo ya otorgado:
  `update fundador_olas set cupo = (select count(*) from fundador_otorgamientos where ola = 1) where ola = 1;`
- **Cancelar o devolver**: en el panel de Fintoc. Si no llega el aviso de cancelación, aplicar
  `private.registrar_baja(empresa, '<tu nombre>')` como hoy.

## 5. Antes de producción

1. Migración aplicada a **Almaceo** (producción) desde el repo de la app.
   Hecho 2026-12-12: `20261212120000` y `20261212200000` aplicadas y registradas; las 11 pruebas
   SQL pasan en producción y las tablas de `billing` quedan vacías. `promover-migracion.sh` falla
   en Windows con archivos con acentos (`:'contenido'`); se aplicó con el mismo archivo sin editar
   y el registro entre `$mig$`, en una transacción.
2. Variables de Production con claves **live** y la base de producción.
3. Endpoint de webhook live en Fintoc → `https://almaceo.cl/api/fintoc/webhook`.
4. `almaceo.cl` verificado en Resend.
5. Resultado 2026-12-12 (Lighthouse 12, móvil, build de producción local): `/planes` 92/98/100;
   `/planes/pago` Performance 93, Accessibility 100 (SEO 66 solo por `noindex`, intencional).
   `/en/plans` pendiente hasta publicar el inglés (`en.published = false`).
   Lighthouse móvil: `/planes` (es/en) ≥ 90/95/95; página de retorno Accessibility ≥ 95 y
   Performance ≥ 80 (SC-007).
6. Una contratación real con tarjeta y su cancelación con devolución (SC-009).
