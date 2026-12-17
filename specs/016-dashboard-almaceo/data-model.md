# Data model — 016

Sin almacenamiento. Las "entidades" son valores de configuración en `src/content/site.ts` y reglas en
`next.config.ts`.

## Origen del dashboard — `URLS.dashboardOrigin`

| Campo | Valor |
|---|---|
| Producción | Host actual del panel en Vercel (el que hoy está en `URLS.webAppLogin`), sin barra final ni ruta |
| Pruebas | `process.env.E2E_DASHBOARD_ORIGIN` cuando está definida (research R5) |
| Lo leen | Solo `next.config.ts` (reglas de reenvío) |

Reglas:
- El literal aparece exactamente 1 vez en `src/` (SC-004) y 0 veces en el HTML publicado (FR-004).
- Es un origen: `https://host`, sin ruta, query ni barra final (el destino de cada regla agrega la ruta).

## Destino de ingreso — `URLS.webAppLogin`

| Campo | Valor |
|---|---|
| Valor | `${URLS.site}/dashboard` → en producción `https://almaceo.cl/dashboard` |
| Lo usan (sin cambios) | `ui.es.nav.login`, `ui.en.nav.login` (`site.ts`), `Footer.tsx`, `loginLine` de `inicio.ts` y `descargar.ts` (es y en) |

Se mantiene el nombre de la clave: cambia el valor, no los consumidores.

## Enlace de ingreso

| Atributo | Regla |
|---|---|
| Texto | Sin cambios: "Ingresar", "Ingresar a la versión web", "Ingresa a la versión web" / "Log in", "Log in to the web version" |
| Destino | `URLS.webAppLogin` (FR-001) |
| Apertura | Pestaña nueva, `rel="noopener noreferrer"`, aviso `sr-only` "(se abre en una pestaña nueva)" / "(opens in a new tab)" (FR-006) |
| Elemento | `<a>`, nunca `<Link>`: el destino es absoluto (`Button` y `Footer` ya lo resuelven así) |

## Regla de reenvío

Tres reglas en `rewrites().beforeFiles`, después de las de rutas no publicadas (research R2):

| `source` | `destination` |
|---|---|
| `/dashboard` | `${dashboardOrigin}/dashboard` |
| `/dashboard/:path+` | `${dashboardOrigin}/dashboard/:path+` |
| `/dashboard-static/:path+` | `${dashboardOrigin}/dashboard-static/:path+` |

Reglas:
- Lista cerrada (FR-003, constitución 7.1.0): otra ruta exige una spec.
- Sin `has`/`missing`: aplica a todo método y a toda petición.
- Comparación sin distinguir mayúsculas (research R3); `/dashboard/` pasa por el 308 de Next a `/dashboard`
  (research R4).
