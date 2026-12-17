# Contrato de verificación — 016

Valor esperado del destino: `https://almaceo.cl/dashboard` (literal en el test, como en la 015). Origen del
dashboard en los tests: se importa `URLS.dashboardOrigin`; el host no se escribe en `tests/` (el escaneo de
la 015 no acepta `vercel.app` fuera de `site.ts` y `vercel.json`). Los títulos empiezan con el ID del SC y
llevan "(016)" (research R7).

Servidores (research R6):

| Puerto | Build | Dashboard |
|---|---|---|
| :3100 | `.next`, `E2E_DASHBOARD_ORIGIN=http://localhost:3197` | apagado (nada escucha en 3197) |
| :3101 | `.next-billing`, `E2E_DASHBOARD_ORIGIN=http://localhost:3199` | encendido (simulador) |
| :3199 | simulador | eco de `/dashboard*` y `/dashboard-static*`, con log |

## Eco del simulador

`GET|POST|… /dashboard…` y `/dashboard-static…` → `200` JSON:

```json
{ "dashboard": true, "method": "POST", "path": "/dashboard/api/x", "query": "?y=1", "body": "a=1", "cookie": "sb=abc" }
```

Cada petición se agrega a `log.dashboard` (`GET /__log`; `POST /__reset` lo vacía).

## Automáticos (`tests/e2e/dashboard.spec.ts`)

| SC | Servidor | Qué mide |
|----|----------|----------|
| SC-001 | :3100 | En cada URL del sitemap, todo enlace cuyo texto visible sea una etiqueta de ingreso del idioma (`ui[locale].nav.login.label`, `ui[locale].footer.loginLabel`, `loginLine.link` de Inicio y Descargar) tiene `href` = `https://almaceo.cl/dashboard`. `/` (y `/en` si está publicado) tiene al menos 1 |
| SC-002 | :3101 | `GET /dashboard` con cookie, `POST /dashboard/api/x?y=1` con cuerpo y cookie, `GET /dashboard-static/x.js`: cada respuesta es el eco con el mismo método, ruta, query, cuerpo y cookie enviados; la URL de la respuesta sigue en :3101 (sin redirección) |
| SC-003 | :3101 | Tras `/__reset`, peticiones a `/login`, `/acceso`, `/dashboardx`, `/dashboard-static` (GET) y `/api/contact` (POST vacío): `log.dashboard` queda vacío |
| SC-004 | :3100 | El HTML de cada URL del sitemap no contiene el host de `URLS.dashboardOrigin`; en `src/`, el host aparece en exactamente 1 línea, en `src/content/site.ts` |
| SC-005 | :3100 | En cada URL del sitemap: cada enlace a `https://almaceo.cl/dashboard` tiene `target="_blank"`, `rel` con `noopener`, y nombre accesible = texto visible + aviso de pestaña nueva del idioma |
| SC-006 | :3100 | Con el dashboard apagado, cada URL del sitemap responde 200 |

Ajustes a tests existentes:

| Test | Cambio |
|------|--------|
| `traceability.spec.ts` | Suma la 016; para 015 y 016 exige "(NNN)" en el título del test (research R7) |
| `brand-scan.spec.ts` › SC-006 (011/012) | La excepción del panel pasa de `stockflow-web-eight…` al host vigente (`storeflow-dashboard-bice…`, armado por partes); hoy falla desde el commit 83a32ba |
| `footer.spec.ts` | Sin cambio: ya usa `URLS.webAppLogin`, que ahora vale `https://almaceo.cl/dashboard` |
| `domain.spec.ts` › SC-004 (015) | Sin cambio: `vercel.app` sigue solo en `site.ts` y `vercel.json`; `almaceo.cl`, una vez en `src/` |

Cambios de apoyo: `playwright.config.ts` (env `E2E_DASHBOARD_ORIGIN` en el build :3100),
`billing-mocks.ts` (`E2E_DASHBOARD_ORIGIN` en `BILLING_ENV`), `billing-fixtures.json` (puerto 3197),
`billing-mock-server.mjs` (eco y log).

## Manuales

| SC | Cuándo | Cómo | Esperado |
|----|--------|------|----------|
| SC-007 | Tras el deploy a producción | En una ventana privada: `https://almaceo.cl` → "Ingresar" → login → navegar 3 pantallas → cerrar sesión. Repetir desde el pie y desde `/en` | La barra muestra siempre `almaceo.cl/dashboard…`; ninguna 404 |
| SC-007 | Tras el deploy | `curl -sI https://almaceo.cl/dashboard` | `200` o una redirección con `location` relativa o en `almaceo.cl`; nunca al host del dashboard |
| SC-008 | Antes del merge | `npm run build` y `npm run test:e2e` completos, con :3100 y :3101 libres | 0 fallas |
