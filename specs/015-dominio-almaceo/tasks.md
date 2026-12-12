# Tasks: Corte de dominio a almaceo.cl

**Input**: Design documents from `specs/015-dominio-almaceo/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/verification.md, quickstart.md

**Tests**: sí. La spec exige que cada SC `(auto)` tenga su test (trazabilidad) y FR-010 pide fijar el
literal `https://almaceo.cl` en los tests. Los tests se escriben primero y deben fallar antes del cambio.

**Convenciones**:
- Valor esperado: `https://almaceo.cl`, escrito literal solo en `tests/e2e/domain.spec.ts` y como respaldo
  en `src/content/site.ts` (data-model).
- El host viejo dentro de `tests/` se arma por partes (`"store" + "flow-official-site.vercel.app"`), porque
  `brand-scan` revisa `tests/` (research R5).
- Títulos de test: empiezan con el ID del SC y llevan "(015)" en el texto (research R6).
- No tocar `specs/001…014` (registro histórico).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: historia de spec.md (US1…US3)

---

## Phase 1: Setup

- [X] T001 Confirmar la rama `015-dominio-almaceo`, que no hay `next start` huérfano en :3100 (`Get-NetTCPConnection -LocalPort 3100`) y que ni el entorno ni un `.env*` definen `NEXT_PUBLIC_SITE_URL`. Correr `npx playwright test brand brand-scan traceability` para registrar la línea base (verde con el dominio viejo).

---

## Phase 2: Foundational (dirección del sitio con una sola fuente)

**⚠️ CRITICAL**: US1 y el escaneo dependen de que `URLS.site` salga de la variable.

- [X] T002 Crear `tests/e2e/domain.spec.ts` con el test `SC-005 (015) resolveSiteUrl valida la variable y usa el respaldo`, que importa `resolveSiteUrl` de `@/content/site` y recorre la tabla de `data-model.md`:
  - `undefined`, `""`, `"   "` → `"https://almaceo.cl"`;
  - `"https://almaceo.cl"`, `"https://almaceo.cl/"`, `"https://ALMACEO.cl"` → `"https://almaceo.cl"`;
  - `"almaceo.cl"`, `"http://almaceo.cl"`, `"https://almaceo.cl/planes"`, `"https://almaceo.cl?x=1"`, `"https://almaceo.cl#a"` → lanza un error cuyo mensaje contiene `NEXT_PUBLIC_SITE_URL`.
  Debe fallar (la función aún no existe).
- [X] T003 En `src/content/site.ts` (research R1, R3):
  - agregar una constante local `SITE_URL_FALLBACK = "https://almaceo.cl"` (única aparición de `almaceo.cl` en `src/`) con un comentario que cite la spec 015 (FR-004);
  - exportar `resolveSiteUrl(raw: string | undefined): string`: vacío/espacios → respaldo; si no, `new URL(raw.trim())` y exigir `protocol === "https:"`, `pathname === "/"`, `search === ""`, `hash === ""`, `username === ""`, `password === ""`; devolver `url.origin`; ante cualquier falla (incluido `new URL` inválido) lanzar `Error("NEXT_PUBLIC_SITE_URL inválida: … (spec 015, FR-004)")`;
  - cambiar `URLS.site` a `resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL)` y reemplazar el comentario "PLACEHOLDER" por uno que diga que la dirección se fija en el build y que cambiarla exige redeploy (research R2).
  `src/lib/metadata.ts`, `src/app/sitemap.ts`, `src/app/robots.ts` y `next.config.ts` no se tocan.
- [X] T004 Correr `npx playwright test domain`. Esperado: SC-005 en verde.

**Checkpoint**: `URLS.site` sale de la variable; sin ella vale `https://almaceo.cl`.

---

## Phase 3: User Story 1 - Los buscadores indexan almaceo.cl (Priority: P1) 🎯 MVP

**Goal**: canonical, `og:url`, hreflang, sitemap y robots en `https://almaceo.cl` (FR-001, FR-002, FR-009, FR-010).

**Independent Test**: `npx playwright test domain brand` contra el build local (sin la variable → respaldo).

### Tests

- [X] T005 [US1] En `tests/e2e/domain.spec.ts` agregar `const SITE = "https://almaceo.cl"` (literal, FR-010) y los tests (contracts/verification.md):
  - `SC-003 (015) sitemap y robots usan almaceo.cl`: pedir `/sitemap.xml`; todo `<loc>` y todo `href` de `xhtml:link` empiezan por `SITE`; hay al menos un `<loc>`; `/robots.txt` contiene `Sitemap: https://almaceo.cl/sitemap.xml`;
  - `SC-001 (015) canonical y og:url empiezan por almaceo.cl`: para `/`, `/planes` y cada ruta del sitemap (`loc.slice(SITE.length) || "/"`), `link[rel=canonical]` y `meta[property="og:url"]` empiezan por `SITE`; `/` y `/planes` se afirman por nombre aunque estén en el sitemap;
  - `SC-002 (015) hreflang apunta a almaceo.cl`: en cada ruta del sitemap, hay `link[rel=alternate][hreflang="es-CL"]` y `[hreflang="x-default"]`, y todo `link[rel=alternate][hreflang]` empieza por `SITE`.
  Con `test.setTimeout(120_000)` en los que recorren el sitemap.
- [X] T006 [P] [US1] En `tests/e2e/brand.spec.ts` (research R6): borrar la constante `BASE_SITE` y la aserción `expect(URLS.site).toBe(BASE_SITE)` del test `SC-007`; el test conserva su título con `SC-007` y sigue comprobando que sitemap, robots y canonical usan `URLS.site`. Actualizar el comentario de cabecera ("el valor base del dominio vive en domain.spec.ts, spec 015") y el comentario "Valores base que esta spec no puede cambiar" para que solo nombre Play.

### Implementation

- [X] T007 [US1] Correr `npx playwright test domain brand`. Esperado: todo en verde (el cambio de T003 ya basta: metadata, sitemap y robots leen `URLS.site`). Si SC-002 falla, revisar que `build()` en `src/lib/metadata.ts` arme hreflang con rutas relativas a `metadataBase`, sin cambiar el comportamiento de idiomas.

**Checkpoint**: el sitio construido sin la variable publica todo en `almaceo.cl`.

---

## Phase 4: User Story 2 - La dirección vieja lleva a la nueva (Priority: P1)

**Goal**: 308 host-scoped del host viejo a `https://almaceo.cl`, con ruta y query (FR-005, FR-007).

**Independent Test**: test estático de `vercel.json`; tras el deploy, `curl` de SC-006/SC-007/SC-009.

- [X] T008 [US2] En `tests/e2e/domain.spec.ts` agregar `FR-005 FR-006 (015) la regla de vercel.json redirige solo el host viejo`: leer y parsear `vercel.json`; filtrar `redirects` con algún `has` de `type: "host"` → exactamente 1; afirmar `source === "/:path*"`, `destination === "https://almaceo.cl/:path*"`, `permanent === true`, sin `statusCode`; con `new RegExp(value)` del `has`: coincide con el host viejo (armado por partes) y NO con `almaceo.cl`, `www.almaceo.cl`, `storeflow-official-site-git-main-robin.vercel.app` (armado por partes), `storeflow-official-site-abc123-robin.vercel.app` (armado por partes) ni `localhost`. Debe fallar.
- [X] T009 [US2] En `vercel.json` agregar la clave `redirects` con la regla de research R4, sin tocar las demás claves:
  `{ "source": "/:path*", "has": [{ "type": "host", "value": "^storeflow-official-site\\.vercel\\.app$" }], "destination": "https://almaceo.cl/:path*", "permanent": true }`.
- [X] T010 [US2] Correr `npx playwright test domain`. Esperado: la regla en verde.

**Checkpoint**: regla versionada; se valida en producción en la Phase 6.

---

## Phase 5: User Story 3 - Las vistas previas siguen funcionando (Priority: P2)

**Goal**: la regla no aplica a previews (FR-006); las previews usan el respaldo.

**Independent Test**: T008 cubre la regex; SC-008 se mide en la vista previa real.

- [X] T011 [US3] Tras el push de la rama, correr `curl -sI <url de la vista previa>` (SC-008): no debe ser un 308 a `almaceo.cl`. En el HTML de `/` de la vista previa, `canonical` y `og:url` en `https://almaceo.cl`. Anotar el resultado en este archivo.
  - **Resultado 2026-12-11** (vista previa `storeflow-official-site-fr1z8llq8-robin-builds.vercel.app`,
    commit `17dafad`): `curl -sI /planes?x=1` → `302` al login SSO de Vercel (protección activa) con
    `X-Robots-Tag: noindex`; no es un 308 a `almaceo.cl` ✓. HTML de `/` (vía `vercel curl`): canonical
    `https://almaceo.cl`, `og:url` `https://almaceo.cl`, hreflang `es-CL` y `x-default` en
    `https://almaceo.cl` ✓.

---

## Phase 6: Polish & Cross-Cutting

- [X] T012 [P] En `tests/e2e/domain.spec.ts` agregar `SC-004 (015) vercel.app solo en las dos excepciones` (research R5): recorrer `src/`, `public/`, `tests/`, `README.md`, `package.json`, `next.config.ts`, `vercel.json` (saltar `node_modules`, `.next`, `test-results`, `playwright-report` y binarios, como `brand-scan.spec.ts`); contar líneas que cumplen `/vercel\\*\.app/i` → exactamente 2, una en `vercel.json` y una en `src/content/site.ts` (la de `webAppLogin`). Además: en `src/` y `public/`, `almaceo.cl` aparece en exactamente 1 línea (`src/content/site.ts`) y el host viejo (armado por partes) en 0. El propio test no debe escribir `vercel.app` literal (armar `"vercel" + ".app"`).
- [X] T013 [P] En `tests/e2e/brand-scan.spec.ts` quitar la entrada del host viejo de `EXCEPTIONS` (quedan 2: el ID del paquete y el panel web) y actualizar el comentario de cabecera.
- [X] T014 [P] En `tests/e2e/traceability.spec.ts` sumar `"015"` a `SPEC_NUMBERS` y al comentario de cabecera.
- [X] T015 [P] En `README.md` (FR-011): dirección del sitio `https://almaceo.cl`; la variable `NEXT_PUBLIC_SITE_URL` (solo Production, respaldo `https://almaceo.cl`, valor inválido rompe el build); que cambiarla exige redeploy; y que el host `vercel.app` viejo redirige por `vercel.json`.
- [X] T016 Correr la suite completa `npx playwright test` y `npm run lint`. Esperado: verde. Comprobar FR-004 a mano: `$env:NEXT_PUBLIC_SITE_URL = "almaceo.cl"; npm run build` falla nombrando la variable; luego `Remove-Item Env:NEXT_PUBLIC_SITE_URL`.
- [X] T017 Producción (quickstart §3; lo hace el owner o con su confirmación): cargar `NEXT_PUBLIC_SITE_URL=https://almaceo.cl` en Production, merge a `main`, redeploy si hace falta. Correr los `curl` de SC-006, SC-007 y SC-009 (contracts/verification.md) y anotar status y `location` en este archivo.
  Resultado 2026-12-12 (merge 0294385 + arreglo 6190c19): `NEXT_PUBLIC_SITE_URL` cargada en Production.
  SC-006: `vercel.app/planes?x=1` → 308 `https://almaceo.cl/planes?x=1`; `vercel.app/` → 308
  `https://almaceo.cl/` (antes 200: en Vercel `/:path*` no captura la raíz, se agregó la regla `/`);
  `vercel.app/en/pricing?x=1` → 308 `https://almaceo.cl/en/pricing?x=1` (404 final, esperado).
  SC-007: `www.almaceo.cl` → 308 `https://almaceo.cl/`. SC-008: vista previa de `main` → 302 al SSO de
  Vercel, sin 308. SC-009: un salto y 200 final en `https://almaceo.cl`. Canonical, robots y sitemap
  con `https://almaceo.cl`.
- [X] T018 Lighthouse móvil de `https://almaceo.cl/` y `/planes` (SC-010): SEO ≥ última medición (013, T039). Anotar en este archivo.
  Resultado 2026-12-12 (Lighthouse móvil, producción): `https://almaceo.cl/` Performance 95,
  Accessibility 100, Best Practices 100, SEO **100** (LCP 1,3 s, CLS 0); `https://almaceo.cl/planes`
  Performance 98, Accessibility 98, Best Practices 100, SEO **100** (LCP 1,0 s, CLS 0). Referencia 013
  (T039, producción `/planes`): SEO 100. Sin baja.
- [ ] T019 Fuera del repo (quickstart §4, owner): Search Console con TXT en Vercel DNS y envío de `https://almaceo.cl/sitemap.xml` (SC-011); Umami si filtra por dominio. Actualizar la memoria del proyecto (hosting en `almaceo.cl`, spec 015 en producción).
  - _Revisión 2026-12-12 (Claude):_ requiere al owner (Search Console y Umami).

---

## Dependencies & Execution Order

- **Setup (T001)** → **Foundational (T002 → T003 → T004)** → US1, US2, Polish.
- **US1 (T005–T007)**: depende de T003. T006 es independiente de T005 (otro archivo).
- **US2 (T008–T010)**: no depende de US1; T008 y T005 tocan el mismo archivo, así que van en serie.
- **US3 (T011)**: depende de T009 y de un push de la rama.
- **Polish**: T012 depende de T009 (cuenta la regla) y de T003; T013–T015 independientes; T016 al final del código; T017–T019 después del merge.

### Parallel Opportunities

```text
Tras T004:  T006 (brand.spec.ts) | T013 (brand-scan.spec.ts) | T014 (traceability.spec.ts) | T015 (README.md)
En serie:   T005 → T008 → T012   (los tres en domain.spec.ts)
```

## Implementation Strategy

1. **MVP = Foundational + US1**: con solo T002–T007 desplegado, producción ya publica canónicas en
   `almaceo.cl` gracias al respaldo, aunque la variable no esté cargada.
2. **US2** suma la redirección del host viejo; desplegar junto con US1 para no dejar dos dominios
   indexables con canónicas al nuevo sin redirección.
3. **US3** es verificación sobre la vista previa antes del merge.
4. Polish cierra escaneos, README y la parte manual en producción.
