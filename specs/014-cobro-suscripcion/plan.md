# Implementation Plan: Cobro de suscripción de los planes pagados

**Branch**: `014-cobro-suscripcion` | **Date**: 2026-12-12 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/014-cobro-suscripcion/spec.md`

## Summary

El botón de Standard y Premium en `/planes` pasa de abrir el formulario de intención a abrir un
diálogo de contratación: correo de la cuenta, RUT y nombre. Ese diálogo crea, en el servidor, una
Checkout Session de Fintoc en modo suscripción (tarjeta o PAC, cobro automático mensual o anual).
Un webhook con firma verificada registra cada evento una sola vez y, al confirmarse un cobro,
habilita el plan en la cuenta.

**Hallazgo que define el diseño** (research R1): la base de la app ya tiene el modelo de planes.
Están `suscripciones`, `registrar_pago`, el cupo Fundador con bloqueo y `obtener_entitlement()`,
que la app ya usa para leer su plan. El cobro solo tiene que llamar a `registrar_pago` cuando
Fintoc confirma un pago: **la app no se toca** y la activación es automática, como pidió el owner.
El registro de billing vive en esa misma base, en un esquema `billing` privado, y se escribe solo
por RPC con la service role.

Sin dependencias nuevas: `fetch` a Fintoc, a PostgREST y a Resend, y `node:crypto` para la firma.

## Technical Context

**Language/Version**: TypeScript 5 (strict), Node ≥ 22 en Vercel; SQL (PostgreSQL 17, Supabase)
para la migración de billing

**Primary Dependencies**: Next.js 16.4.5 (App Router), React 19.3, Tailwind CSS 4. Servicios
externos por HTTP: Fintoc API v2, Supabase PostgREST (RPC), Resend. **No se agregan paquetes**
(research R3).

**Storage**: Supabase de la app (`Almaceo` en producción, `Almaceo-sandbox` en Preview y pruebas),
esquema `billing` nuevo + funciones existentes `private.registrar_pago` y
`private.registrar_baja` ([data-model.md](data-model.md))

**Testing**: CI mínimo en GitHub Actions para el test de firma (Principio VIII: "test en CI"; T056); Playwright 1.65 (peticiones HTTP y páginas contra `next start` en :3100); test SQL con
ROLLBACK contra Sandbox en el repo de la app; pruebas manuales guiadas en modo test de Fintoc
([quickstart.md](quickstart.md))

**Target Platform**: Vercel (Fluid Compute, runtime Node.js por defecto). Navegadores desde 360 px.

**Project Type**: sitio web Next.js (un proyecto) + migración SQL en el repo de la app

**Performance Goals**: `/planes` mantiene Lighthouse móvil ≥ 90/95/95. La página de retorno:
Accessibility ≥ 95, Performance ≥ 80. "Pago confirmado" visible ≤ 10 s después de activarse (SC-006).

**Constraints**:
- Firma obligatoria con tolerancia de 5 min.
- Idempotencia por PK.
- El cliente no escribe estado.
- Sin RUT ni nombre en la base.
- Sin rutas de servidor fuera de `/api/checkout` y `/api/fintoc/webhook`.
- Sin secretos en el repo.
- Las variables de Supabase sin `NEXT_PUBLIC_`.

**Scale/Scope**: decenas de suscripciones el primer año (cupo Fundador 100); 2 rutas, 2 páginas, 1
diálogo, 1 migración (4 tablas, 5 funciones, 1 trigger)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cómo se cumple | Estado |
|---|---|---|
| I. Veracidad | Monto cobrado = monto de la tarjeta (`priceFor`); Free, combinaciones sin cobro activo y "Próximamente" no inician cobro; la oferta Fundador no se vende por encima del cupo (tope en la base, R11) | ✅ |
| II. Una conversión | El botón de Standard sigue siendo la CTA principal y ahora abre la contratación; los otros, subordinados como hoy; las URLs de Fintoc viven en `src/content/site.ts` (`URLS`) | ✅ |
| III. Contenido separado | Textos del diálogo, de la página de retorno y de los correos en `src/content/cobro.ts`, es/en con el tipo `Localized` | ✅ |
| IV. Simplicidad | Solo las 2 rutas que autoriza la constitución; la página de retorno es una página, y el sondeo usa `router.refresh()`, sin endpoint (R9); Supabase solo para estado de suscripción, cobros y eventos; sin login; **0 dependencias nuevas** (R3) | ✅ |
| V. Mobile-first/accesible | Diálogo y página de retorno desde 360 px, foco visible, errores anunciados en `role="status"` como el diálogo de intención | ✅ |
| VI. Performance | `/planes` sigue estática: el diálogo carga con el botón; la página de retorno tiene umbral propio, ≥ 80 | ✅ |
| VII. Idioma | Tuteo, sin jerga ("se cobra solo cada mes", no "suscripción recurrente") | ✅ |
| Restricciones técnicas: "cada página se genera de forma estática" | Única excepción: la página de retorno, que es dinámica porque muestra un estado que llega por webhook. El Principio VI la reconoce expresamente ("depende de estado que llega por webhook", umbral propio). Todas las demás páginas, incluida `/planes`, siguen estáticas; la decisión de mostrar el diálogo de cobro se toma al compilar | ✅ (excepción autorizada por VI) |
| VIII. Integridad del cobro | `billing.webhook_events.fintoc_event_id` PK; firma + test 401; RLS sin políticas + `revoke` + grants solo a `service_role` + test; `activa` solo con `invoice.paid`, con check en la base; `past_due` → reintentos de Fintoc → `canceled` al agotarse (R6, R7) | ✅ |
| Restricciones técnicas | APIs de Fintoc verificadas en la documentación (Context7, 2026-12-12) y re-verificadas en modo test (R4, R6, R7); las APIs de Next se verifican en `node_modules/next/dist/docs/` antes de escribir | ✅ |
| Flujo | Rama propia; los verificadores del Principio VIII en verde son criterio de salida | ✅ |

**Re-check post-diseño**: sin violaciones. Hay un punto a vigilar, que no es violación. La
constitución dice "Independiente también del dashboard `stockflow-web`; no comparten código ni
dependencias". El sitio pasa a **compartir la base** con la app y el dashboard. No comparte código:
solo llama a RPC con contrato. Pero el contrato [billing-db.md](contracts/billing-db.md) pasa a
ser una interfaz entre repositorios, y un cambio de `registrar_pago` en la app puede romper el
cobro. Mitigación: el test SQL de billing vive en el repo de la app y corre en su `pre-push`.

## Project Structure

### Documentation (this feature)

```text
specs/014-cobro-suscripcion/
├── spec.md
├── plan.md              # este archivo
├── research.md          # R1–R15
├── data-model.md        # esquema billing y transiciones
├── quickstart.md        # validación de punta a punta
├── contracts/
│   ├── routes.md        # /api/checkout, /api/fintoc/webhook, página de retorno
│   └── billing-db.md    # tablas, RPC, permisos y verificadores SQL
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── app/
│   ├── api/
│   │   ├── checkout/route.ts            # POST: intento + Checkout Session
│   │   └── fintoc/webhook/route.ts      # POST: firma → evento → acciones
│   ├── (es)/planes/pago/page.tsx        # página de retorno (dinámica, noindex)
│   └── (en)/en/plans/payment/page.tsx
├── components/sections/
│   ├── PlanCheckoutDialog.tsx           # "use client": correo, RUT, nombre, resumen
│   ├── PaymentStatus.tsx                # vista de los 3 estados (server)
│   └── PaymentStatusRefresher.tsx       # "use client": router.refresh() 3 s × 2 min
├── content/
│   ├── planes.ts                        # + marca de cobro activo por plan × periodicidad
│   └── cobro.ts                         # textos es/en: diálogo, retorno, correos
└── lib/
    ├── rut.ts                           # validación del dígito verificador (navegador y servidor)
    ├── fintoc.ts                        # crear sesión, cancelar suscripción, verificar firma, normalizar evento
    ├── billing.ts                       # llamadas RPC a Supabase (solo servidor)
    └── billing-email.ts                 # plantillas por acción y envío con Resend

tests/e2e/
├── billing-webhook.spec.ts              # firma, tolerancia, 401 sin efecto
├── billing-checkout.spec.ts             # validación, montos ignorados, 409/503, sin cobro activo
├── billing-return.spec.ts               # 3 estados, noindex, 360 px, sin datos ajenos
└── traceability.spec.ts                 # + FR-001…FR-035 de la 014

# Repo de la app (fuera de este repositorio, research R2)
supabase/migrations/<ts>_billing_fintoc.sql
supabase/tests/billing_fintoc.sql
```

**Structure Decision**: un solo proyecto Next.js, que suma 2 rutas de API, 2 páginas, 3
componentes y 4 módulos de `lib`, siguiendo la convención existente (`lib/planes.ts`,
`api/plan-intent`). El SQL vive en el repo de la app porque es dueño de la base.
`lib/billing.ts` y `lib/fintoc.ts` no se importan desde componentes cliente: usan secretos.

## Orden de implementación sugerido

1. **Base** (bloquea todo): migración + test SQL en Sandbox. Verificadores del Principio VIII en
   verde.
2. **Webhook**: firma + normalización + `billing_procesar_evento` + test 401. Se puede probar con
   eventos firmados a mano antes de tener el checkout.
3. **Checkout**: `rut.ts`, validación, `/api/checkout`, diálogo, marca de cobro activo y
   respaldo a intención.
4. **Página de retorno**: 3 estados + sondeo + noindex.
5. **Correos**: plantillas es/en; los del cliente quedan detrás de la verificación de `almaceo.cl`
   en Resend.
6. **Modo test de Fintoc**: quickstart §2 y §3; anotar el intervalo anual, el calendario de
   reintentos y `subscription.canceled`.
7. **Producción**: quickstart §5.

## Riesgos y dependencias

| Riesgo | Mitigación |
|---|---|
| El clon de trabajo del repo de la app no está identificado (solo hay una copia de seguridad) | El owner lo confirma antes del paso 1 |
| Los reintentos de Fintoc duran más de 7 días | Se mide en modo test y se ajusta `billing.margen_cobro()` |
| Fintoc no acepta `interval: "year"` | `month` × 12 (R4) |
| Sin dominio verificado en Resend, el cliente no recibe correos | Verificar `almaceo.cl` antes de producción; la página de retorno ya informa el estado |
| La spec 015 no está en `main` | Mergear la 015 antes que la 014 |

## Complexity Tracking

Sin violaciones de la constitución que justificar.
