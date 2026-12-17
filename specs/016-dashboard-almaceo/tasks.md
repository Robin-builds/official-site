# Tasks: Abrir el dashboard en almaceo.cl/dashboard

**Input**: Design documents from `specs/016-dashboard-almaceo/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/verification.md, quickstart.md

**Tests**: sí. Cada SC `(auto)` necesita su test (trazabilidad). Los tests se escriben primero y deben
fallar antes del cambio.

**Convenciones**:
- Destino esperado: `https://almaceo.cl/dashboard`, literal solo en `tests/e2e/dashboard.spec.ts`.
- El host del dashboard no se escribe en `tests/`: se importa `URLS.dashboardOrigin` de `@/content/site`.
  `domain.spec.ts` (SC-004 de la 015) no acepta `vercel.app` fuera de `src/content/site.ts` y `vercel.json`,
  y `brand-scan` no acepta el nombre viejo en `tests/`.
- Títulos de test: empiezan con el ID del SC y llevan "(016)" (research R7), p. ej.
  `test("SC-002 (016) …")`.
- Comentarios inline en todo bloque no obvio, citando la spec 016 y la decisión de research.
- No tocar `specs/001…015` (registro histórico).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: historia de spec.md (US1, US2)

---

## Phase 1: Setup

- [X] T001 Crear la rama `016-dashboard-almaceo` desde `main`. Confirmar que no hay `next start` huérfano en :3100, :3101 ni :3102 y que nada escucha en :3197 (`Get-NetTCPConnection -LocalPort 3100,3101,3102,3197`, research R6) y que ni el entorno ni un `.env*` definen `E2E_DASHBOARD_ORIGIN`.
- [X] T002 Requisito previo de la spec hermana (quickstart, paso 0): `curl -sI "<origen actual del dashboard>/dashboard"` responde 200 o una redirección dentro de `/dashboard`. Si responde 404, detener la implementación y avisar al owner: la 016 no puede mergearse antes que el paso 1 de `005-dominio-almaceo`.
  **2026-12-16**: no se cumple todavía. `/dashboard` del dashboard responde 307 a `/login` (sin `basePath`): el paso 1 de la spec hermana no está publicado. Bloquea el merge (T026), no el trabajo local.
  **2026-12-16, revisado de nuevo**: cumple. `/dashboard` → 307 a `/dashboard/login` (relativa), `/dashboard/login` 200, `/` y `/login` llevan bajo `/dashboard`, estáticos en `/dashboard-static` 200, `X-Robots-Tag: noindex`, HTML sin rutas fuera de los dos prefijos. Paso 1 de la spec hermana publicado.
- [X] T003 Correr `npx playwright test footer domain traceability brand-scan` y registrar la línea base. Se espera que `brand-scan` falle (SC-006 de la 011/012): el commit 83a32ba cambió el host del panel y no actualizó la excepción. T009 lo corrige.

---

## Phase 2: Foundational (dashboard simulado y origen configurable)

**⚠️ CRITICAL**: SC-002, SC-003 y SC-006 necesitan el simulador y los dos builds con origen fijado.

- [X] T004 [P] En `tests/e2e/support/billing-fixtures.json` agregar en `ports` `"dashboardOff": 3197` (puerto donde nada escucha: dashboard apagado, research R6).
- [X] T005 [P] En `tests/e2e/support/billing-mock-server.mjs` (research R6, contracts "Eco del simulador"):
  - agregar `dashboard: []` al objeto `log` inicial y al que deja `POST /__reset`;
  - antes de cualquier otra ruta, si `url.pathname` es `/dashboard`, empieza por `/dashboard/`, es `/dashboard-static` o empieza por `/dashboard-static/`: guardar `{ method, path, query, body, cookie }` en `log.dashboard` y responder `200` JSON `{ "dashboard": true, "method", "path", "query", "body", "cookie" }`, donde `query` es `url.search` (con `?`, o `""`), `body` es el cuerpo crudo recibido (`raw`) y `cookie` es `req.headers.cookie ?? ""`;
  - documentar las dos rutas nuevas en el comentario de cabecera del archivo.
- [X] T006 En `tests/e2e/support/billing-mocks.ts`: agregar `export const DASHBOARD_OFF_URL = \`http://localhost:${fx.ports.dashboardOff}\``; sumar `E2E_DASHBOARD_ORIGIN: MOCK_URL` a `BILLING_ENV` (el build `.next-billing` reenvía al simulador); sumar `log.dashboard` al tipo `MockLog` (`{ method: string; path: string; query: string; body: string; cookie: string }[]`); actualizar el comentario de puertos con :3197. Depende de T004.
- [X] T007 En `playwright.config.ts`, al webServer del build normal (:3100) agregar `env: { E2E_DASHBOARD_ORIGIN: DASHBOARD_OFF_URL }` (importado de `billing-mocks`), con un comentario: dashboard apagado para SC-006 y para que la suite no toque el panel de producción (research R6). Depende de T006.
- [X] T008 En `src/content/site.ts` (research R5, data-model "Origen del dashboard"):
  - agregar a `URLS` la clave `dashboardOrigin: process.env.E2E_DASHBOARD_ORIGIN || "<host actual de webAppLogin, como origen: https://… sin barra final>"`, con un comentario: origen de producción del panel (spec 016, FR-005); "El literal aparece exactamente 1 vez en `src/` (SC-004) y 0 veces en el HTML publicado (FR-004)"; la variable existe solo para las pruebas e2e, como `FINTOC_API_BASE`, y en Vercel no se define;
  - todavía NO cambiar `webAppLogin` (eso es T015).

- [X] T009 [P] En `tests/e2e/brand-scan.spec.ts`, en `EXCEPTIONS`, reemplazar la excepción del panel viejo (`"stock" + "flow-web-eight." + "vercel" + ".app"`) por el host vigente, armado por partes: `"store" + "flow-dashboard-bice." + "vercel" + ".app"`. Ajustar el comentario: panel web vigente (commit 83a32ba), otro proyecto; justificado en la spec 016 (Assumptions). Correr `npx playwright test brand-scan` y confirmar que pasa.

**Checkpoint**: `npx playwright test footer domain brand-scan` sigue verde; el simulador responde el eco en `http://localhost:3199/dashboard`.

---

## Phase 3: User Story 1 - Ingresar sin salir de almaceo.cl (Priority: P1) 🎯 MVP

**Goal**: los enlaces de ingreso apuntan a `https://almaceo.cl/dashboard` y el sitio entrega el panel en esas rutas sin cambiar la dirección (FR-001, FR-002, FR-004, FR-005, FR-006).

**Independent Test**: `npx playwright test dashboard -g "SC-001|SC-002|SC-004|SC-005"` con :3100 y :3101 construidos de nuevo.

### Tests (deben fallar antes de T015–T016)

- [X] T010 [US1] Crear `tests/e2e/dashboard.spec.ts` con cabecera que cite la spec 016 y `contracts/verification.md`, `const LOGIN = "https://almaceo.cl/dashboard"` (literal) y un helper `sitemapPaths(page)` igual al de `domain.spec.ts` (rutas del `sitemap.xml` sin el dominio). Agregar `SC-001 (016) los enlaces de ingreso de cada página van a almaceo.cl/dashboard`: para cada ruta del sitemap, según su idioma (`/en` o `/en/…` → `en`, si no `es`), tomar las etiquetas `ui[locale].nav.login.label`, `ui[locale].footer.loginLabel` y `loginLine.link` de `inicio` y `descargar` de ese idioma; todo `a` cuyo texto visible, sin el aviso `sr-only`, sea una de ellas tiene `href === LOGIN`; en `/` (y `/en` si `languages.en.published`) hay al menos 1. `test.setTimeout(120_000)`.
- [X] T011 [US1] En `tests/e2e/dashboard.spec.ts` agregar `SC-002 (016) el panel llega con ruta, query, cuerpo y cookies intactos`, contra `BILLING_URL` (:3101), con `request` de Playwright y `maxRedirects: 0`:
  - `GET /dashboard` con `Cookie: sb=abc` → 200, eco `{ method: "GET", path: "/dashboard", query: "", cookie: "sb=abc" }`;
  - `POST /dashboard/api/x?y=1` con cuerpo `a=1` (`Content-Type: application/x-www-form-urlencoded`) y `Cookie: sb=abc` → eco `{ method: "POST", path: "/dashboard/api/x", query: "?y=1", body: "a=1", cookie: "sb=abc" }`;
  - `GET /dashboard-static/x.js` → eco `{ method: "GET", path: "/dashboard-static/x.js" }`;
  - en las tres, la respuesta no es 3xx (la dirección no cambia).
- [X] T012 [US1] En `tests/e2e/dashboard.spec.ts` agregar `SC-004 (016) el host del dashboard no está en el HTML y está una vez en src`: `const host = new URL(URLS.dashboardOrigin).host`; el HTML (`(await page.request.get(path)).text()`) de cada ruta del sitemap de :3100 no contiene `host`; un recorrido de los archivos de texto de `src/` (mismo `walk`/`grep` que `domain.spec.ts`, copiado o extraído a `tests/e2e/fixtures.ts` si se usa en ambos) encuentra `host` en exactamente 1 línea, de `src/content/site.ts`. Ojo: los tests corren sin `E2E_DASHBOARD_ORIGIN`, así que `URLS.dashboardOrigin` es el literal de producción.
- [X] T013 [US1] En `tests/e2e/dashboard.spec.ts` agregar `SC-005 (016) los enlaces de ingreso abren pestaña nueva con nombre accesible`: en cada ruta del sitemap (`sitemapPaths`, idioma según la ruta como en T010; `test.setTimeout(120_000)`), cada `a[href="${LOGIN}"]` tiene `target="_blank"`, `rel` que contiene `noopener`, y nombre accesible (`getByRole("link")` / `toHaveAccessibleName`) igual al texto visible + `" "` + `ui[locale].a11y.newTab`.
- [X] T014 [US1] Correr `npx playwright test dashboard`. Esperado: SC-001 y SC-005 fallan (destino viejo), SC-002 falla (no hay reenvío) y SC-004 falla (host en el HTML).

### Implementación

- [X] T015 [US1] En `src/content/site.ts` (research R5, data-model "Destino de ingreso"): sacar el cálculo de la dirección del sitio a una constante local antes de `URLS` (`const SITE = resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL)`; `URLS.site: SITE`) y cambiar `webAppLogin` a `` `${SITE}/dashboard` `` con el comentario "Panel web en el dominio del sitio (spec 016, FR-001); el sitio lo reenvía al dashboard (next.config.ts)". Quitar el literal viejo: el host queda solo en `dashboardOrigin`. No tocar `Navbar`, `Footer`, `Hero`, `DownloadPage`, `Button`, `inicio.ts` ni `descargar.ts`.
- [X] T016 [US1] En `next.config.ts` (research R1, R2; data-model "Regla de reenvío"): importar `URLS` de `./src/content/site` y, dentro de `rewrites()`, devolver `beforeFiles` = las reglas actuales de rutas no publicadas seguidas de estas tres, en este orden y sin `has`/`missing`:
  - `{ source: "/dashboard", destination: \`${URLS.dashboardOrigin}/dashboard\` }`
  - `{ source: "/dashboard/:path+", destination: \`${URLS.dashboardOrigin}/dashboard/:path+\` }`
  - `{ source: "/dashboard-static/:path+", destination: \`${URLS.dashboardOrigin}/dashboard-static/:path+\` }`
  Actualizar el comentario del bloque: reenvío del panel web autorizado por la constitución 7.1.0 (Principio IV), lista cerrada (FR-003); se compara sin distinguir mayúsculas (R3) y `/dashboard/` pasa antes por el 308 de Next (R4).
- [X] T017 [US1] Cerrar los servidores de :3100 y :3101 si quedaron levantados (se reconstruyen con el origen nuevo) y correr `npx playwright test dashboard footer domain`. Esperado: SC-001, SC-002, SC-004, SC-005 (016), SC-009 (010) y los tests de la 015 en verde.

**Checkpoint**: "Ingresar" lleva a `almaceo.cl/dashboard` y esa ruta entrega el panel simulado.

---

## Phase 4: User Story 2 - El sitio público sigue igual (Priority: P1)

**Goal**: ninguna otra ruta llega al dashboard y las páginas públicas no dependen de él (FR-003, FR-007).

**Independent Test**: `npx playwright test dashboard -g "SC-003|SC-006"`.

- [X] T018 [US2] En `tests/e2e/dashboard.spec.ts` agregar `SC-003 (016) las rutas que no son del panel no llegan al dashboard`, contra `BILLING_URL` (:3101): `POST ${MOCK_URL}/__reset`; `GET /login`, `GET /acceso`, `GET /dashboardx`, `GET /dashboard-static` y `POST /api/contact` con cuerpo `{}` (cualquier estado); luego `GET ${MOCK_URL}/__log` → `log.dashboard` es `[]`. Marcar el describe como serial (`test.describe.configure({ mode: "serial" })`) para que SC-002 no escriba en el log entre el reset y la lectura, o hacer el reset y la lectura dentro del mismo test sin otro test del dashboard en paralelo.
  **Hecho así**: sin modo serial (frenaba los demás tests al primer fallo); cada petición lleva una marca en la query y se buscan ecos con esa marca, lo que no depende del orden. Sin `/__reset`: el simulador lo comparten los tests de cobro y vaciarles el log los hacía fallar (FR-029 de la 014).
- [X] T019 [US2] En `tests/e2e/dashboard.spec.ts` agregar `SC-006 (016) con el dashboard apagado las páginas públicas responden 200`: contra :3100 (origen apuntado a :3197, donde nada escucha), cada ruta del sitemap responde 200 con `page.request.get`.
- [X] T020 [US2] Correr `npx playwright test dashboard`. Esperado: SC-001…SC-006 (016) en verde.

**Checkpoint**: el panel queda aislado del resto del sitio.

---

## Phase 5: Polish & Cross-Cutting Concerns

- [X] T021 En `tests/e2e/traceability.spec.ts` (research R7): sumar `"016"` a `SPEC_NUMBERS`; agregar `const TAGGED = new Set(["015", "016"])` y, para esas specs, exigir que el título del test lleve el número: regex `` test\(\s*["'`](?:SC-\d{3} )*${sc}(?: SC-\d{3})* \(${n}\) `` (para el resto, la regex actual). Actualizar el comentario de cabecera (010…016) y explicar en un comentario por qué la 015 y la 016 exigen el número.
- [X] T022 Correr `npx playwright test traceability`. Esperado: verde para 010…016. Comprobar que falla si se renombra temporalmente un título `SC-002 (016)` a `SC-002`, y revertir.
- [X] T023 `npm run lint` y `npm run build` sin errores ni warnings nuevos.
- [X] T024 SC-008: con :3100, :3101, :3102 y :3199 libres, correr `npm run test:e2e` completo. Esperado: 0 fallas. Principios V y VI (criterios de aceptación de la constitución): solo cambia el `href` de los enlaces de ingreso, sin UI, recursos ni JS nuevos; V queda cubierto por `a11y.spec.ts` y `responsive.spec.ts` (en esta corrida) y por SC-005; VI no se vuelve a medir porque no cambia ningún recurso de las páginas públicas.
  **Hecho**: 176/176. Se corrigió `header.spec.ts` (SC-002 de la 010): excluye el selector de idioma (`a[hreflang]`), que desde 6aa4029 enlaza a la página actual.
- [X] T025 En `specs/016-dashboard-almaceo/spec.md` dejar `**Status**` en "Implementada (pendiente SC-007 en producción)".
- [X] T026 Commit en Conventional Commits (`feat: abrir el panel web en almaceo.cl/dashboard (spec 016)`) y pedir al owner aprobación para merge a `main` (el push a `main` despliega).
  **2026-12-16**: commit 95affa3 en la rama `016-dashboard-almaceo`, sin push ni merge. El merge espera T002.
- [X] T027 SC-007 (manual, tras el deploy, quickstart paso 4): en ventana privada, `https://almaceo.cl` → "Ingresar" → login → 3 pantallas → cerrar sesión, también desde el pie y desde `/en`; la barra muestra siempre `almaceo.cl/dashboard…` y no hay 404. `curl -sI https://almaceo.cl/dashboard` → 200 o redirección con `location` relativa o en `almaceo.cl`. Si falla por cookies, redirecciones, Server Actions o Supabase Auth, anotarlo para la spec hermana (research R8). Requiere al owner (credenciales).
  **2026-12-17**: el owner inició sesión en `almaceo.cl/dashboard` y funciona sin cambiar de dominio. Antes, Claude verificó en producción enlaces de ingreso (es y en), redirección a `/dashboard/login`, estáticos 200, `noindex` y HTML sin el host de Vercel.
- [X] T028 Actualizar la memoria del proyecto: "Ingresar" lleva a `almaceo.cl/dashboard` (reenvío en `next.config.ts`); la suite e2e apunta el panel a :3197 (apagado) y :3199 (simulador).
  **2026-12-17**: memoria actualizada.

---

## Dependencies & Execution Order

- **Setup (T001–T003)** → **Foundational (T004–T009)** → **US1 (T010–T017)** → **US2 (T018–T020)** → **Polish (T021–T028)**.
- T002 bloquea el merge (T026), no el trabajo local.
- Foundational: T004 y T005 en paralelo; T006 tras T004; T007 tras T006; T008 y T009 independientes de T004–T007.
- US1: T010–T013 editan el mismo archivo (secuenciales); T015 antes de T016 (`next.config.ts` lee `URLS.dashboardOrigin`, que T008 ya agregó, así que T016 podría ir antes; se dejan en orden para mantener verde el build en cada paso).
- US2 depende de T016 (las reglas) y de Foundational; sus tests van en el mismo archivo que US1.
- T021 puede hacerse en paralelo con US2 (otro archivo).

## Parallel Example

```text
# Foundational
T004 billing-fixtures.json   ‖   T005 billing-mock-server.mjs   ‖   T008 src/content/site.ts   ‖   T009 brand-scan.spec.ts

# Polish
T021 traceability.spec.ts    ‖   T018–T019 dashboard.spec.ts
```

## Implementation Strategy

- **MVP**: Setup + Foundational + US1. Con eso "Ingresar" queda en `almaceo.cl/dashboard`.
- US2 no agrega código de producción: confirma con tests que las reglas de US1 no se extienden a otras rutas ni hacen depender al sitio del panel. Se completa antes del merge.
- No se mergea sin T002 (dashboard sirviendo bajo `/dashboard`): las reglas reenviarían a un 404 y los usuarios no podrían entrar al panel.
