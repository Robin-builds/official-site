# Research: Cobro de suscripción de los planes pagados (spec 014)

Fuentes consultadas el 2026-12-12: documentación de Fintoc (Context7 `/websites/fintoc`:
recurring payments, checkout sessions, invoices, webhooks) y el esquema real de las bases
`Almaceo` (producción) y `Almaceo-sandbox` (migraciones `planes_*`, 2026-11-21).

---

## R1. Dónde vive el registro de cobros: la base de la app

**Decisión**: las tablas de billing van en la base de Supabase de la app (`Almaceo` en
producción, `Almaceo-sandbox` en Preview y pruebas), en un esquema propio `billing` que la API
pública no expone.

**Por qué**: la app **ya tiene el modelo de planes** y lo lee sola:

- `public.suscripciones` (una por empresa) con `plan_pagado` y `pagado_hasta`.
- `private.registrar_pago(empresa, plan, hasta, operador)`: es la acción que hoy el owner ejecuta
  a mano. Extiende el período, otorga Fundador en el primer pago de Standard y deja auditoría en
  `plan_cambios`.
- `public.obtener_entitlement()`: la app (Android y panel web) obtiene el plan efectivo de la
  empresa del usuario con sesión iniciada.

Con esto, "la app habilita el plan sola" (aclaración de la spec) **no requiere cambios en la
app**. El servidor del sitio solo tiene que llamar a `registrar_pago` cuando se confirma un
cobro. FR-020 y FR-021 ya los cumple `obtener_entitlement()`: solo devuelve el plan de la empresa
del usuario autenticado y no lista otras.

**Alternativas descartadas**: un proyecto Supabase propio del sitio obligaría a sincronizar dos
bases y a cambiar la app para leer la segunda; no aporta nada.

**Choque con la constitución**: ninguno. El Principio IV permite Supabase "SOLO para el estado de
suscripción, los cobros y los eventos de webhook", y es justo lo que se escribe. Compartir la
base con la app no es compartir código ni dependencias (Restricciones técnicas).

## R2. Quién es dueño de la migración

**Decisión**: el SQL de billing se escribe en
[contracts/billing-db.md](contracts/billing-db.md) y se versiona como migración **en el
repositorio de la app** (`supabase/migrations/`). Es la única historia de migraciones de esa base:
el hook `pre-push` de ese repositorio ya corre los tests SQL de `supabase/tests/` contra Sandbox.
En este repositorio queda el contrato. La migración se aplica primero a Sandbox para las pruebas
y después a producción.

**Por qué**: si dos repositorios aplican migraciones a la misma base, `supabase db push` del repo
de la app encuentra versiones remotas que no tiene y se rompe.

**Riesgo**: la única copia local encontrada del repo de la app es
`portafolio/stpckflow.v.0.1-copioa de seguridad-09-12-2026` (rama `feat/carga-masiva`), que parece
una copia de seguridad. **Antes de aplicar la migración, el owner confirma cuál es el clon de
trabajo.**

## R3. Sin dependencias nuevas: `fetch` a Fintoc, a Supabase y a Resend

**Decisión**: no se agregan `fintoc-node` ni `@supabase/supabase-js`.

- **Fintoc**: REST con `fetch` y cabecera `Authorization: <FINTOC_SECRET_KEY>`.
- **Supabase**: solo RPC de PostgREST (`POST {SUPABASE_URL}/rest/v1/rpc/<fn>`) con la service role.
  El sitio nunca lee ni escribe tablas directamente.
- **Correos**: Resend con `fetch`, igual que `/api/contact` y `/api/plan-intent`.
- **Firma del webhook**: HMAC con `node:crypto`.

**Por qué**: el Principio IV pide aprobación para cada dependencia, y aquí cada integración son
2 o 3 llamadas HTTP. `/api/plan-intent` ya usa este patrón con Resend.

**Alternativa**: `fintoc-node` trae tipos y la verificación de firma. Si el owner lo prefiere,
basta aprobarlo en una línea; el contrato no cambia.

## R4. Checkout de Fintoc en modo suscripción

**Decisión**: `POST https://api.fintoc.com/v2/checkout_sessions` con:

- `flow: "subscription"`, `currency: "CLP"`, `amount` igual a `unit_amount`.
- `payment_method_types: ["card", "pac"]`. El flujo de suscripción solo admite esos dos.
- `customer_data: { tax_id: { type: "cl_rut", value }, name, email }`. Son obligatorios, y por eso
  FR-002 pide RUT y nombre.
- `line_items[0].price_data`: `unit_amount` = precio de la periodicidad,
  `recurring: { interval, interval_count: 1 }`, `product_data.name` = "Almaceo Standard (mensual)".
  El intervalo es `"month"` para mensual; para anual, `"year"` si Fintoc lo acepta, y si no,
  `"month"` con `interval_count: 12`. **A verificar en modo test** (tarea del plan).
- `success_url` y `cancel_url` apuntan a la página de retorno con `?i=<id del intento>` (R9).
- `metadata: { intento_id }`.

La respuesta trae `redirect_url`, a la que se envía al cliente, y `customer.id`, que se guarda en
el intento y permite unir avisos que lleguen en cualquier orden (R6).

**Monto**: se calcula con `priceFor(plan.monthlyPrice, period)` de `src/lib/pricing.ts`, la misma
función que pinta la tarjeta (FR-003, FR-004). El navegador solo envía `plan`, `period`, `email`,
`rut`, `name` y `locale`.

## R5. Verificación de la firma del webhook

**Decisión**:

1. Leer el cuerpo crudo (`await request.text()`) **antes** de parsear.
2. Separar la cabecera `Fintoc-Signature` (`t=<unix>,v1=<hex>`).
3. Calcular `HMAC-SHA256(FINTOC_WEBHOOK_SECRET, "${t}.${raw}")` y compararla con `v1` usando
   `timingSafeEqual`.
4. Rechazar si `|ahora − t| > 300 s`: la documentación recomienda 5 minutos contra repeticiones.

Sin firma, con firma inválida o fuera de tolerancia → **401** sin tocar la base (FR-013, SC-002).
Si falta `FINTOC_WEBHOOK_SECRET` → 500 sin procesar: nunca se procesa sin verificar.

## R6. Eventos que se procesan y cómo se unen

Unión: el intento guarda `fintoc_customer_id` al crearse (R4). Las facturas traen `customer` y
`subscription`. Con eso, cada evento se une al intento sin depender del orden de llegada (FR-018).

| Evento | Efecto |
|---|---|
| `checkout_session.finished` | Guarda `subscription` y `payment_method` en la suscripción de billing. Estado `pendiente`. **No activa** (FR-015; la documentación lo advierte: la suscripción sigue `incomplete`). |
| `checkout_session.expired` | El intento queda `expirado` (la página de retorno dice "No se realizó el cobro"). |
| `invoice.paid` | Registra el cobro y llama a `private.registrar_pago(empresa, plan, period_end + margen, 'fintoc')`. Estado `activa`. Correo al cliente y al owner. |
| `invoice.payment_failed` con `next_payment_attempt_at` ≠ null | Estado `pago_pendiente`. Correo al cliente con `hosted_invoice_url` y al owner. El plan sigue habilitado (R7). |
| `invoice.payment_failed` con `next_payment_attempt_at` = null | Reintentos agotados (Fintoc para tras 5 intentos, `attempt_count`). Se cancela la suscripción en Fintoc (`POST /v2/subscriptions/{id}/cancel`), se llama a `private.registrar_baja(empresa, 'fintoc')` y el estado pasa a `cancelada`. Correos a ambos. |
| `subscription.canceled` (si Fintoc lo emite; a verificar en modo test) | Cancelación hecha por el owner en el panel de Fintoc: `registrar_baja` + `cancelada`. Si no existe el evento, el owner sigue usando `registrar_baja` a mano, como hoy. |
| Cualquier otro | Se guarda como evento (idempotencia y auditoría) y no tiene efecto. |

`invoice.paid` se prefiere a `invoice.payment_succeeded` porque también cubre una factura que el
owner marca pagada fuera de Fintoc (`external_payment`), que es un pago real del cliente.

## R7. Margen de cobro: el plan no se corta entre el vencimiento y el cobro

**Problema**: `plan_efectivo` corta en `pagado_hasta`. Pero la factura de renovación se cobra al
empezar el período nuevo, y un PAC puede tardar días hábiles en confirmarse. Sin margen, cada
renovación dejaría la cuenta en Free unas horas o días, y un cobro fallido cortaría el acceso
antes de los reintentos, lo que el Principio VIII prohíbe.

**Decisión**: `pagado_hasta = period_end + 7 días` (constante `MARGEN_COBRO`, en un solo lugar del
SQL). Así, durante los reintentos de Fintoc el plan sigue habilitado y el corte llega al agotarse
los reintentos (R6) o al vencer el margen, lo que ocurra primero.

**Efecto conocido**: para un Fundador, la app ya suma 7 días de gracia sobre `pagado_hasta`
(`fundador_vigente`), así que el Fundador tiene en total hasta 14 días tras el vencimiento. Se
acepta; no se toca la lógica de la app.

**A verificar en modo test**: el calendario real de los 5 reintentos. Si supera 7 días, se ajusta
`MARGEN_COBRO` en el plan.

## R8. Correo → empresa, y pagos de un correo sin cuenta

**Decisión**: la empresa se resuelve con `lower(trim(usuarios.email)) = correo normalizado`. Hoy
no hay correos duplicados en `usuarios` (verificado en producción). Si no hay coincidencia:

- La suscripción de billing queda con `empresa_id` null y la marca `sin_cuenta`, y se avisa al
  owner (FR-023).
- Un trigger `after insert on public.usuarios` busca suscripciones de billing activas con ese
  correo y sin empresa, les asigna la empresa y llama a `registrar_pago` con el `period_end` + margen
  guardado, si aún no venció.

Así se cumple "la app habilita el plan cuando se cree la cuenta con ese correo" sin tocar la app.

## R9. Página de retorno sin rutas de servidor nuevas

**Decisión**: páginas dinámicas `src/app/(es)/planes/pago/page.tsx` y
`src/app/(en)/en/plans/payment/page.tsx`. El Server Component lee el estado con la RPC
`billing_estado_intento(i)` (service role, en el servidor). Una isla cliente mínima llama a
`router.refresh()` cada 3 s durante 2 minutos como máximo mientras el estado sea "en proceso"
(FR-010).

**Por qué**: el sondeo vuelve a renderizar la misma página. No hace falta un endpoint JSON, que
sería una tercera ruta de servidor (el Principio IV solo permite checkout y webhook).

- El identificador `i` es un UUID aleatorio, imposible de adivinar. La página muestra el correo
  parcialmente oculto y nada más personal.
- `robots: { index: false }`, fuera del sitemap y de la navegación (FR-012).
- Umbral de Performance de esta página: ≥ 80 (lo fija la spec, Principio VI).

**A verificar contra la documentación instalada** (`node_modules/next/dist/docs/`): renderizado
dinámico con `searchParams`, `router.refresh()` y `metadata.robots` en Next 16.4.

## R10. Evitar dobles suscripciones

**Decisión**: tres capas.

1. **Ruta de checkout**: rechaza (409, con mensaje para el cliente) si el correo tiene una
   suscripción de billing `pendiente`, `activa` o `pago_pendiente`, o si su empresa tiene un pago
   manual vigente (`plan_pagado` no nulo y `pagado_hasta > now()`). Una suscripción automática
   encima de un pago manual acortaría o duplicaría el período pagado.
2. **Base**: índice único parcial `billing.suscripciones (email) where estado in ('pendiente',
   'activa', 'pago_pendiente')` (FR-019).
3. **Carrera entre dos checkouts del mismo correo**: si llega un segundo `invoice.paid` de otra
   suscripción de Fintoc con el mismo correo, el índice lo impide. Ese cobro se registra como
   `duplicado`, se cancela esa suscripción en Fintoc y se avisa al owner para la devolución.

## R11. Oferta Fundador: la base pone el tope, la bandera solo muestra

**Hallazgo**: `registrar_pago` ya otorga Fundador en el primer pago de Standard, con un `for
update` sobre `fundador_olas` (ola 1, cupo 100) que serializa el conteo. **Nunca se otorga el cupo
101**, sin importar la bandera del sitio. Producción tiene la ola 1 cargada.

**Decisión** (manteniendo la aclaración "cierre manual"):

- La bandera `founder` de `src/content/planes.ts` sigue controlando solo **lo que muestra** el sitio:
  insignia, línea de la tarjeta y línea del correo.
- El otorgamiento real lo decide la base.
- El correo al owner dice "Fundador N de 100", con N contado en `fundador_otorgamientos` (ola 1).
- Si el owner apaga la bandera antes de completar el cupo, la base seguiría otorgando Fundador a
  quien pague Standard. Para alinear ambos, al apagar la bandera el owner también fija el cupo de
  la ola 1 en el número ya otorgado (`update fundador_olas set cupo = N where ola = 1`). Queda en
  el quickstart como operación del owner.

Con esto desaparece el riesgo aceptado en la spec (vender el cupo 101).

## R12. Correos al cliente: requiere el dominio verificado en Resend

**Hallazgo**: el remitente actual `onboarding@resend.dev` **solo puede enviar al dueño de la cuenta
de Resend** (memoria del proyecto, spec 007). Los correos al cliente (FR-031) necesitan un
dominio verificado.

**Decisión**: verificar `almaceo.cl` en Resend (registros DNS del dominio de la spec 015) y usar
`Almaceo <pagos@almaceo.cl>` en los correos de billing. **Bloquea FR-031 en producción**; los
correos al owner funcionan desde ya.

## R13. Medición

El evento de clic de Planes conserva su esquema y cambia `tipo` a `cobro` cuando el botón inicia
el checkout, y a `intencion` cuando abre el formulario (FR-035). Sin correo, RUT, nombre ni monto.

## R14. Cómo se prueba cada cosa

- **SQL**, contra Sandbox, en una transacción con `ROLLBACK`, al estilo de `supabase/tests/` del repo
  de la app: idempotencia, estado ⇐ pago, desorden, RLS y grants, Fundador, correo sin cuenta,
  duplicados. Verificadores del Principio VIII.
- **Playwright**, peticiones HTTP contra `next start`: firma inválida o ausente → 401 sin efecto
  (corre sin base, porque se rechaza antes), validación del checkout (RUT, correo, montos
  alterados), Free/sin cobro activo/"Próximamente" no inician cobro, página de retorno en sus
  3 estados, `noindex`, 360 px.
- **Modo test de Fintoc**, manual guiado por el quickstart: las 8 combinaciones de SC-001, el
  intervalo anual (R4), el calendario de reintentos (R7) y la existencia de `subscription.canceled`
  (R6).
- **Trazabilidad**: se extiende `tests/e2e/traceability.spec.ts` para que falle si un FR de la 014
  no aparece en ningún test.

## R15. Entornos y variables

| Variable | Preview | Production | Notas |
|---|---|---|---|
| `FINTOC_SECRET_KEY` | clave de test | clave live | solo servidor |
| `FINTOC_WEBHOOK_SECRET` | secreto del endpoint de test | del endpoint live | solo servidor |
| `SUPABASE_URL` | Sandbox | Almaceo | solo servidor (sin `NEXT_PUBLIC_`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Sandbox | Almaceo | solo servidor; nunca al cliente |
| `RESEND_API_KEY`, `CONTACT_TO_EMAIL` | existentes | existentes | |
| `BILLING_FROM_EMAIL` | `Almaceo <pagos@almaceo.cl>` (dominio verificado el 2026-12-12); sin ella, remitente de prueba que solo llega al owner | `Almaceo <pagos@almaceo.cl>` | requiere el dominio verificado (R12) |
| `FINTOC_API_BASE` | solo en pruebas e2e (servidor simulado) | sin definir | si falta, se usa la URL de `URLS` |
| `NEXT_PUBLIC_BILLING_TEST_DISABLE` | sin definir | sin definir | solo pruebas e2e: apaga combinaciones (`premium:annual`) sin tocar el contenido |
| `NEXT_DIST_DIR` | sin definir | sin definir | solo pruebas e2e: el build de cobro de prueba va a `.next-billing` |

Sin variables de Fintoc o Supabase, el botón cae al formulario de intención (FR-008): una Preview
sin configurar no rompe la página.

## Cambios que esta investigación lleva a la spec

Se aplican a `spec.md` en la misma sesión (sección "Ajustes del plan"):

1. La app **no requiere cambios**: ya lee el plan con `obtener_entitlement()`. El supuesto y el
   no-objetivo correspondientes se corrigen.
2. **FR-026**: los reintentos son los de Fintoc (hasta 5). Al agotarse, la suscripción se cancela y
   la cuenta vuelve a Free.
3. **FR-025**: el plan se mantiene durante el margen de cobro de 7 días.
4. **FR-028**: el tope de 100 lo garantiza la base. Se retira el riesgo de vender el cupo 101.
5. **FR-031**: depende de verificar `almaceo.cl` en Resend.
