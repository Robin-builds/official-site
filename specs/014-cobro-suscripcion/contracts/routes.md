# Contrato: rutas de servidor y página de retorno

Son las dos rutas que autoriza el Principio IV para el cobro, más una página dinámica, que no es
ruta de servidor. El formulario de intención (`/api/plan-intent`) no cambia.

## `POST /api/checkout`

Crea el intento y la Checkout Session de Fintoc.

**Entrada** (JSON):

```json
{ "plan": "standard|premium", "period": "monthly|annual",
  "email": "…", "rut": "12.345.678-5", "name": "…", "locale": "es|en", "website": "" }
```

Cualquier `price`, `amount` o `founder` enviado se ignora (FR-003). `website` es el campo trampa
de los otros formularios.

**Validación en el servidor**, con las mismas funciones que el navegador:

- `plan` y `period` conocidos, combinación con cobro activo y plan distinto de Free (FR-001, FR-006).
- Correo con formato válido.
- RUT con dígito verificador válido.
- Nombre no vacío, máximo 100 caracteres.

**Respuestas**:

| Código | Cuerpo | Cuándo |
|---|---|---|
| 200 | `{ ok: true, redirectUrl }` | sesión creada; el navegador navega a `redirectUrl` (dominio de Fintoc) |
| 400 | `{ ok: false, errors: { campo: código } }` | validación |
| 409 | `{ ok: false, reason: "ALREADY_SUBSCRIBED" \| "MANUAL_PAYMENT_ACTIVE" }` | R10; la UI explica cómo cambiar de plan (FR-007) |
| 503 | `{ ok: false, reason: "UNAVAILABLE" }` | faltan variables, o Fintoc o Supabase fallan; la UI ofrece el formulario de intención (FR-008) |

**Orden**: `billing_crear_intento` → Fintoc `POST /v2/checkout_sessions` → `billing_adjuntar_checkout`.
Si Fintoc falla, se llama a `billing_descartar_intento`: no queda el correo de alguien que no pagó
(Principio IV).

Los registros (logs) no incluyen correo, RUT ni nombre; solo códigos de error.

## `POST /api/fintoc/webhook`

1. Cuerpo crudo → verificación de firma (research R5). Si falla → **401** `{ ok: false }` sin
   tocar la base.
2. Parsear, normalizar a `p_datos` (contrato [billing-db.md](billing-db.md)) y llamar a
   `billing_procesar_evento(event.id, event.type, datos)`.
3. Ejecutar las acciones devueltas: correos con Resend y, si corresponde,
   `POST /v2/subscriptions/{id}/cancel` en Fintoc.
4. **200** `{ ok: true }`. Un evento duplicado también responde 200 (FR-014).

Si la base falla → **500**, para que Fintoc reintente el aviso. Si falla un correo o la
cancelación después del commit, se registra el error y se responde 200: el estado ya está
guardado, y reintentar todo el aviso no reenviaría el correo, porque el evento ya figura procesado.
El owner ve el fallo en los logs de Vercel.

## Página de retorno

| Idioma | Ruta |
|---|---|
| es | `/planes/pago?i=<uuid>` |
| en | `/en/plans/payment?i=<uuid>` |

- Renderizado dinámico. Lee `billing_estado_intento(i)` en el servidor.
- Estados y textos: `CONFIRMADO` → "Pago confirmado"; `EN_PROCESO` → "Pago en proceso" (sondeo con
  `router.refresh()` cada 3 s, máximo 2 min; después, "te avisaremos por correo");
  `SIN_COBRO` → "No se realizó el cobro" + reintentar + escribir al owner.
- `metadata.robots = { index: false, follow: false }`. No figura en `sitemap.ts` ni en la navegación.
- Sin JavaScript: muestra el estado del momento y un enlace "Actualizar".

## Botón del plan (cambio en `PlanCard` / `PlansGrid`)

- Combinación con cobro activo **y** variables configuradas: el botón abre el diálogo de
  contratación, con correo, RUT, nombre y un resumen con plan, periodicidad, monto, "se cobra cada
  mes/año", Fundador si aplica y un aviso de que el pago lo procesa Fintoc. El envío va a
  `/api/checkout`.
- Sin cobro activo: el diálogo de intención actual, sin cambios.
- Sin JavaScript: el respaldo por WhatsApp actual.

## Medición

`tipo: "cobro" | "intencion"` en el evento existente de clic de Planes (research R13).
