# Data Model: Cobro de suscripción (spec 014)

Vive en la base de la app (research R1), en el esquema `billing`. PostgREST no expone ese esquema
y tiene RLS activado sin políticas: nadie fuera de las funciones `security definer` lee ni
escribe. Se integra con el modelo de planes existente (`public.suscripciones`,
`private.registrar_pago`, `private.registrar_baja`, `fundador_*`), que **no se modifica**.

## Entidades nuevas

### `billing.intentos` (intento de checkout)

| Campo | Tipo | Reglas |
|---|---|---|
| `id` | uuid PK | aleatorio; viaja en `success_url`/`cancel_url` como `?i=` |
| `email` | text | normalizado (`lower(trim())`), formato válido |
| `plan` | text | `STANDARD` \| `PREMIUM` |
| `periodicidad` | text | `MENSUAL` \| `ANUAL` |
| `monto` | integer | > 0; el que calculó el servidor (FR-003) |
| `fundador_mostrado` | boolean | si la tarjeta mostraba la oferta al crear el intento |
| `locale` | text | `es` \| `en` (idioma de los correos al cliente) |
| `fintoc_checkout_id` | text UNIQUE | id de la Checkout Session |
| `fintoc_customer_id` | text | de la respuesta de creación; une los avisos (R6) |
| `estado` | text | `creado` → `terminado` \| `expirado` |
| `created_at` | timestamptz | |

No guarda RUT ni nombre (FR-017): viajan a Fintoc y se descartan.

**Correo de quien no pagó** (Principio IV: el registro no guarda datos personales de visitantes):
al pasar a `expirado` (`checkout_session.expired`), el intento queda con `email = null`; si Fintoc
no pudo crear la sesión, la ruta de checkout borra el intento. Restricción:
`check (estado <> 'expirado' or email is null)`. El correo solo permanece en intentos que llegaron
a una suscripción.

### `billing.suscripciones`

| Campo | Tipo | Reglas |
|---|---|---|
| `id` | uuid PK | |
| `intento_id` | uuid FK → intentos | |
| `email` | text | normalizado |
| `empresa_id` | uuid null FK → `public.empresas` | null mientras el correo no tenga cuenta (R8) |
| `fintoc_subscription_id` | text UNIQUE null | llega con `checkout_session.finished` |
| `fintoc_customer_id` | text | |
| `plan` | text | contratado: `STANDARD` \| `PREMIUM` |
| `periodicidad`, `monto` | | copiados del intento; no cambian al cambiar precios |
| `estado` | text | ver transiciones |
| `periodo_fin` | timestamptz null | `period_end` del último cobro pagado |
| `created_at`, `updated_at` | timestamptz | |

**Restricciones**:
- `unique (email) where estado in ('pendiente','activa','pago_pendiente')` (FR-019, R10).
- `check (estado <> 'activa' or periodo_fin is not null)`: activa ⇒ hay un período pagado
  (estado ⇐ pago, Principio VIII).

El **plan otorgado** y la **marca Fundador** no se duplican aquí: los calcula la app
(`plan_efectivo`, `fundador_otorgamientos`). La fuente de verdad del acceso sigue siendo
`public.suscripciones`.

### `billing.cobros`

| Campo | Tipo | Reglas |
|---|---|---|
| `id` | uuid PK | |
| `suscripcion_id` | uuid FK null | null si es un cobro `duplicado` sin suscripción vigente |
| `fintoc_invoice_id` | text | |
| `monto` | integer | `invoice.total` |
| `resultado` | text | `pagado` \| `fallido` \| `duplicado` |
| `periodo_inicio`, `periodo_fin` | timestamptz | de `lines[0]` |
| `proximo_intento` | timestamptz null | `next_payment_attempt_at` (solo en fallidos) |
| `hosted_invoice_url` | text null | para el correo de cobro fallido |
| `created_at` | timestamptz | |

`unique (fintoc_invoice_id, resultado)`, con `resultado = 'pagado'` (índice parcial): una factura
se paga una sola vez.

### `billing.webhook_events` (avisos del proveedor)

| Campo | Tipo | Reglas |
|---|---|---|
| `fintoc_event_id` | text **PK** | idempotencia por constraint (Principio VIII, FR-014) |
| `tipo` | text | `invoice.paid`, … |
| `recibido_at` | timestamptz | |
| `resultado` | text | `aplicado` \| `sin_efecto` \| `pendiente_union` |
| `payload` | jsonb | evento normalizado (sin datos de tarjeta; Fintoc no los envía) |

`pendiente_union`: evento de factura que llegó antes de poder unirse a una suscripción (por ejemplo,
antes de `checkout_session.finished`). Se reaplica cuando llega el evento que permite unirlo
(FR-018).

## Transiciones de `billing.suscripciones.estado`

```
                 checkout_session.finished
(intento) ─────────────────────────────▶ pendiente
                                           │ invoice.paid
                                           ▼
            invoice.paid ┌──────────────▶ activa ◀──────────┐
                         │                 │ payment_failed │ invoice.paid
                         │                 ▼ (hay reintento)│
                         └─────────── pago_pendiente ───────┘
                                           │ payment_failed sin reintento
                                           │ o subscription.canceled
                                           ▼
                                       cancelada   (terminal)
```

- Solo `invoice.paid` lleva a `activa` (FR-015). `pendiente` nunca da acceso.
- `cancelada` es terminal: volver a contratar crea una suscripción nueva, y la app no repite
  Fundador porque `fundador_otorgamientos.empresa_id` es único (FR-029).
- `pendiente` sin cobro en 24 h: queda así y no da acceso. No se limpia automáticamente (sin
  tareas programadas, Principio IV). Un nuevo checkout del mismo correo la pasa a `cancelada` antes
  de crear la nueva, si su intento está `expirado`.

## Efecto sobre el modelo de la app

| Evento de billing | Llamada | Efecto visible en la app |
|---|---|---|
| `invoice.paid` con empresa | `private.registrar_pago(empresa, plan, periodo_fin + 7 días, 'fintoc')` | plan pagado hasta esa fecha; Fundador si es el primer Standard y hay cupo |
| `invoice.paid` sin empresa | ninguna; se aplica cuando se crea el usuario con ese correo (trigger, R8) | |
| reintentos agotados / cancelación | `private.registrar_baja(empresa, 'fintoc')` | corte inmediato; Fundador perdido (motivo `BAJA`) |

`operador = 'fintoc'` deja en `plan_cambios` la auditoría de qué cambios hizo el cobro automático
y cuáles el owner.
