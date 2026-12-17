# Research — 016 Abrir el dashboard en almaceo.cl/dashboard

APIs verificadas contra lo instalado: `rewrites` y guía de Multi-Zones de Next 16.4.5
(`node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/rewrites.md`,
`01-app/02-guides/multi-zones.md`) y el comparador de rutas de Next
(`next/dist/shared/lib/router/utils/path-match`), probado con node sobre las rutas de la spec (R2).

## R1 — Mecanismo del reenvío

- **Decisión**: `rewrites()` de `next.config.ts`, grupo `beforeFiles`, con destino externo (el origen del
  dashboard). Es el patrón documentado de Multi-Zones: el sitio es la zona por defecto y el panel es otra
  zona con `basePath` `/dashboard` y `assetPrefix` `/dashboard-static`.
- **Razones**:
  - `next.config.ts` ya importa de `src/content/site.ts`, así que el host se lee de `URLS` (FR-005) sin
    escribirlo dos veces.
  - Corre igual en `next start` (pruebas e2e) y en Vercel, que convierte las reglas en rutas de su red con
    proxy al destino.
  - `beforeFiles` se evalúa antes que cualquier archivo o ruta del sitio: nada del sitio puede responder
    esas direcciones. Ya existe ese grupo (rutas no publicadas → `/_no-publicado`); las reglas nuevas se
    agregan al final, sin tocar las anteriores.
  - No es una ruta de servidor con lógica: es la forma que autoriza la enmienda 7.1.0.
- **Alternativas descartadas**:
  - `rewrites` en `vercel.json`: no puede leer `URLS` (el host quedaría escrito dos veces) y no corre en
    `next start`, así que SC-002, SC-003 y SC-006 no serían automáticos.
  - `proxy.ts` (ex-middleware): agrega una función por petición y lógica propia; la guía de Multi-Zones lo
    reserva para decisiones dinámicas, que aquí no hay. Choca con el Principio IV.
  - Redirección (`redirects`): cambia la dirección visible; contradice US1.

## R2 — Patrones de las reglas

- **Decisión**: tres reglas, como en la guía de Multi-Zones:

  | Origen | Destino |
  |---|---|
  | `/dashboard` | `<origen>/dashboard` |
  | `/dashboard/:path+` | `<origen>/dashboard/:path+` |
  | `/dashboard-static/:path+` | `<origen>/dashboard-static/:path+` |

- **Verificación** (comparador de Next, sobre la ruta ya sin query):

  | Ruta | Regla que aplica |
  |---|---|
  | `/dashboard`, `/dashboard/` | `/dashboard` |
  | `/dashboard/productos`, `/dashboard/api/x` | `/dashboard/:path+` |
  | `/dashboard-static` | ninguna |
  | `/dashboard-static/x.js` | `/dashboard-static/:path+` |
  | `/dashboardx`, `/dashboard-x`, `/mi/dashboard`, `/login` | ninguna |
  | `/Dashboard` | `/dashboard` (ver R3) |

- La query se pasa sola al destino (las reglas no usan parámetros de query). Método, cuerpo y cookies
  viajan con la petición reenviada; SC-002 lo mide contra el simulador.
- Son tres reglas. `/dashboard-static` sin nada detrás queda fuera, porque no está en FR-002 ni en la lista
  de la enmienda 7.1.0.

## R3 — Mayúsculas

- **Hallazgo**: Next compara las reglas sin distinguir mayúsculas (`sensitive: false` por defecto;
  `caseSensitiveRoutes: false`). `/Dashboard` se reenvía al panel.
- **Decisión**: aceptarlo. El panel responde lo que corresponda (su propia 404 si no reconoce la ruta).
  FR-003 y SC-003 no cambian (no incluyen variantes con mayúscula). El caso borde de la spec se corrige
  para decirlo.
- **Alternativa descartada**: `experimental.caseSensitiveRoutes: true`. Es un flag experimental (la
  constitución solo permite `globalNotFound`) y cambiaría la comparación de todo el sitio, no solo del
  panel.

## R4 — Barra final

- **Hallazgo**: con `trailingSlash` en su valor por defecto, Next responde `/dashboard/` con un 308 a
  `/dashboard` en el mismo dominio, antes de los rewrites. Después se reenvía.
- **Decisión**: aceptarlo. El usuario llega al panel sin salir de `almaceo.cl`; la normalización la hace el
  sitio, no el dashboard. El caso borde de la spec se corrige para decirlo.

## R5 — Origen del dashboard en las pruebas

- **Decisión**: `URLS.dashboardOrigin = process.env.E2E_DASHBOARD_ORIGIN || "<host de producción>"`. La
  variable existe solo para las pruebas e2e, igual que `FINTOC_API_BASE` (spec 014, research R15). En
  Vercel no se define.
- **Razón**: SC-002, SC-003 y SC-006 piden un dashboard simulado. Los rewrites se fijan al construir, así que
  cada build de prueba fija su origen.
- El literal del host aparece una sola vez en `src/` (SC-004). No se valida la variable: solo la definen
  los builds de prueba.
- `URLS.webAppLogin` pasa a derivarse de la dirección canónica: `${site}/dashboard` (FR-001). El dominio no
  se escribe de nuevo (SC-004 de la 015 sigue pidiendo una sola aparición de `almaceo.cl` en `src/`).

## R6 — Dashboard simulado

- **Decisión**: el simulador de cobro (`tests/e2e/support/billing-mock-server.mjs`, :3199) suma un eco para
  `/dashboard` y `/dashboard-static`: responde JSON con método, ruta, query, cuerpo y cookie recibidos, y
  registra cada petición en su log (`/__log`, `/__reset`, que ya existen).
- **Dos estados del panel, sin servidores nuevos**:
  - **Encendido**: el build `.next-billing` (:3101) se construye con `E2E_DASHBOARD_ORIGIN` = el simulador.
    Ahí corren SC-002 y SC-003.
  - **Apagado**: el build normal (:3100) se construye con `E2E_DASHBOARD_ORIGIN` = un puerto donde nada
    escucha (3197, en `billing-fixtures.json`). Ahí corre SC-006, y además la suite deja de poder tocar el
    panel de producción.
- **Alternativa descartada**: un simulador y un build propios del panel: dos procesos más para el mismo
  resultado.
- **Riesgo conocido**: en local, `reuseExistingServer` reutiliza cualquier `next start` ya levantado en
  :3100 o :3101 (memoria del proyecto). Antes de correr la suite se revisa que esos puertos estén libres,
  o los builds viejos apuntarán a otro origen.

## R7 — Trazabilidad

- **Hallazgo**: `traceability.spec.ts` acepta cualquier título `test("SC-0NN …")`, de cualquier spec. Los
  SC-001…SC-006 de la 016 ya "tienen test" por specs anteriores.
- **Decisión**: suma `016` a `SPEC_NUMBERS` y, para las specs que etiquetan sus tests (015 y 016), exige que
  el título lleve el número de la spec: `test("SC-001 (016) …")` o `test("SC-001 SC-005 (016) …")`. Los
  tests de la 015 ya cumplen esa forma. 010–014 siguen con la regla actual.

## R8 — Comportamiento en Vercel y dependencias de la spec hermana

- En Vercel, un rewrite a un destino externo se sirve con proxy desde el dominio del sitio: la dirección
  visible no cambia, la petición llega al dashboard con su método, cuerpo y cookies, y la respuesta (incluido
  `Set-Cookie`) vuelve al navegador bajo `almaceo.cl`. SC-007 lo confirma en producción.
- Lo que depende del dashboard (spec hermana `005-dominio-almaceo`, fuera de este repo) y se verifica antes
  del merge:
  - Sirve todo bajo `basePath` `/dashboard` y `assetPrefix` `/dashboard-static`.
  - Sus cookies no fijan `Domain` a su host propio (si no, el navegador las descarta bajo `almaceo.cl`).
  - Sus redirecciones son relativas o apuntan a `almaceo.cl` (caso borde "host del dashboard en el HTML").
  - Si usa Server Actions, permite el origen `almaceo.cl` (`serverActions.allowedOrigins`, guía de
    Multi-Zones).
  - Las direcciones de retorno de Supabase Auth incluyen `https://almaceo.cl/dashboard/...`.
- Si alguna falla, SC-007 falla en producción; el arreglo es de la spec hermana y el sitio no cambia.

## R9 — El host en el JavaScript del cliente

- `src/content/site.ts` se importa desde componentes cliente (`PlansGrid`, `ContactForm`,
  `PlanIntentDialog`), así que el literal del host puede quedar en un archivo JS servido, como hoy queda
  `webAppLogin`. FR-004 y SC-004 hablan del HTML publicado, que no lo contiene. El host no es secreto.
- **Decisión**: no se mueve. Sacarlo de `URLS` contradice FR-005 y el SC-004 de la 015 (`vercel.app` solo en
  `site.ts`).
