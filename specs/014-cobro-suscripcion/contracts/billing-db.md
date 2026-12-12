# Contrato: base de billing (esquema `billing` + RPC)

Migración propuesta para el repo de la app (research R2): `supabase/migrations/<ts>_billing_fintoc.sql`,
con su test `supabase/tests/billing_fintoc.sql`. Este documento fija la **superficie**: tablas
(ver [data-model.md](../data-model.md)), funciones y permisos. El cuerpo de las funciones se
escribe en la implementación.

## Permisos (Principio VIII: el cliente no escribe estado)

```sql
create schema billing;
revoke all on schema billing from public, anon, authenticated;
-- Cada tabla: enable row level security, SIN políticas, y
revoke all on all tables in schema billing from public, anon, authenticated;
```

- Todas las RPC de abajo: `security definer`, `set search_path = ''`,
  `revoke execute ... from public, anon, authenticated` y `grant execute ... to service_role`.
- `billing` no se agrega a los esquemas expuestos de PostgREST. El sitio solo llama a las RPC de
  `public`.

## RPC (en `public`, solo `service_role`)

### `billing_crear_intento(p jsonb) returns jsonb`

Entrada: `{ email, plan, periodicidad, monto, fundador_mostrado, locale }`.

1. Normaliza el correo.
2. Bloquea si existe una suscripción de billing `pendiente|activa|pago_pendiente` para el correo
   → `{ ok: false, motivo: 'YA_SUSCRITO' }`. Antes, si esa suscripción está `pendiente` y su
   intento `expirado`, la pasa a `cancelada` y sigue.
3. Bloquea si la empresa del correo tiene un pago manual vigente → `{ ok: false, motivo:
   'PAGO_MANUAL_VIGENTE' }`.
4. Inserta el intento → `{ ok: true, intento_id }`.

### `billing_adjuntar_checkout(p_intento uuid, p_checkout text, p_customer text) returns void`

Guarda los ids devueltos por Fintoc al crear la sesión.

### `billing_descartar_intento(p_intento uuid) returns void`

Borra un intento sin checkout cuando Fintoc no pudo crear la sesión (Principio IV: sin correos de
visitantes que no pagaron).

### `billing_procesar_evento(p_evento_id text, p_tipo text, p_datos jsonb) returns jsonb`

Una transacción:

1. `insert into billing.webhook_events (fintoc_event_id, …)`. Si viola la PK → `{ duplicado: true }` y
   termina sin cambios (FR-014).
2. Según `p_tipo`, aplica la transición de [data-model.md](../data-model.md) y, si corresponde,
   `private.registrar_pago` o `private.registrar_baja`.
3. Devuelve las **acciones** que el servidor ejecuta después del commit:
   `{ correos: [{ para: 'cliente'|'owner', plantilla, datos }], cancelar_en_fintoc: <sub_id>|null }`.

`p_datos` es el evento **normalizado por el servidor del sitio**, no el JSON crudo de Fintoc:

```json
{ "checkout_id": "cs_…", "subscription_id": "sub_…", "customer_id": "cus_…",
  "invoice_id": "inv_…", "total": 11990, "period_start": "…", "period_end": "…",
  "next_payment_attempt_at": null, "attempt_count": 5, "hosted_invoice_url": "…" }
```

Plantillas que puede devolver: `CONFIRMADO`, `COBRO_FALLIDO`, `CANCELADA` (cliente);
`NUEVA_SUSCRIPCION` (con `fundador`, `fundador_n`), `COBRO_FALLIDO`, `CANCELADA`, `SIN_CUENTA`,
`DUPLICADO` (owner).

### `billing_estado_intento(p_intento uuid) returns jsonb`

Para la página de retorno:

```json
{ "estado": "CONFIRMADO|EN_PROCESO|SIN_COBRO",
  "plan": "STANDARD", "periodicidad": "MENSUAL",
  "proximo_cobro": "…", "email_oculto": "ro***@gmail.com" }
```

Sin `monto`: la página de retorno no muestra montos (Principio I).

Con un intento inexistente devuelve `{ "estado": "SIN_COBRO" }`, sin más datos.

- `CONFIRMADO`: la suscripción del intento está `activa` (o `pago_pendiente` tras haber pagado).
- `EN_PROCESO`: el intento está `creado`/`terminado` y la suscripción, si existe, sigue `pendiente`.
- `SIN_COBRO`: el intento está `expirado`, o la suscripción está `cancelada` sin cobros pagados.

## Trigger

`after insert on public.usuarios` → `billing.aplicar_pendientes(new.email, new.empresa_id)`.
Asigna la empresa a las suscripciones de billing activas de ese correo que no la tenían y llama a
`registrar_pago` si `periodo_fin + margen > now()` (research R8).

## Constante

`billing.margen_cobro() returns interval` → `interval '7 days'` (research R7). Es el único lugar
donde se define el margen.

## Verificadores (test SQL, transacción con ROLLBACK, contra Sandbox)

| Caso | Esperado | Cubre |
|---|---|---|
| mismo `p_evento_id` dos veces | segunda llamada `duplicado: true`; filas sin cambio | FR-014, SC-002 |
| solo `checkout_session.finished` | estado `pendiente`; `plan_efectivo` sin cambio | FR-015 |
| `invoice.paid` antes que `finished` | estado final idéntico al orden normal | FR-018 |
| `invoice.paid` | `activa`; `pagado_hasta = period_end + 7 d`; `plan_cambios.operador = 'fintoc'` | FR-024 |
| `payment_failed` con reintento | `pago_pendiente`; plan efectivo sin cambio | FR-025 |
| `payment_failed` sin reintento | `cancelada`; plan efectivo FREE; acción `cancelar_en_fintoc` | FR-026 |
| Standard, primer pago, cupo disponible | Fundador otorgado; `fundador_n` correcto | FR-028, FR-030 |
| cupo lleno | no Fundador; plan efectivo STANDARD | R11 |
| re-suscripción tras `cancelada` | no Fundador | FR-029 |
| correo sin cuenta → luego se crea el usuario | `sin_cuenta` → al insertar usuario, plan pagado | FR-023 |
| segunda suscripción activa del mismo correo | violación del índice único → cobro `duplicado` | FR-019 |
| `anon` y `authenticated`: insert/update/select en `billing.*` y execute de las RPC | todo falla | FR-016, SC-003 |
| `activa` sin `periodo_fin` | violación del check | Principio VIII |
| `checkout_session.expired` | intento `expirado` con `email` null; `expirado` con correo viola el check | Principio IV |
| columnas de `billing.*` | ninguna se llama `rut`, `nombre`/`name` ni guarda datos de pago (`information_schema.columns`) | FR-017 |
| segundo `invoice.paid` de otra suscripción Fintoc del mismo correo | cobro `duplicado`, acciones `DUPLICADO` (owner) y `cancelar_en_fintoc` | FR-019 |
