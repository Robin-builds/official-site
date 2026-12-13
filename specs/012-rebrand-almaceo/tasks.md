# Tasks: Rebrand del sitio oficial a Almaceo

**Input**: Design documents from `specs/012-rebrand-almaceo/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/verification.md, quickstart.md

**Tests**: sí. La spec exige que cada SC `(auto)` tenga su test (trazabilidad). Los tests de la 011 se
adaptan primero y deben fallar antes del cambio de nombre.

**Convenciones**:
- "Marca vieja" = `/almacea|store ?flow|stock ?flow/i`, armada por partes en cada test (research R3).
- Reemplazo de copy: "Almacea" → "Almaceo" literal, respetando mayúsculas ("ALMACEA" → "ALMACEO").
  No tocar el resto de la frase (Principios I y VII).
- No tocar `specs/001…011` (registro histórico) ni las tres excepciones de `data-model.md`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: historia de spec.md (US1…US5)

---

## Phase 1: Setup

- [X] T001 Confirmar que la rama actual es `012-rebrand-almaceo` y correr `npx playwright test brand traceability` sobre el estado actual para registrar la línea base (debe estar en verde con "Almacea").

---

## Phase 2: Foundational (verificadores + nombre único)

**⚠️ CRITICAL**: los tests se adaptan antes de tocar el nombre y deben quedar en rojo (T005).

- [X] T002 Adaptar `tests/e2e/brand.spec.ts` según `contracts/verification.md`:
  - `OLD_BRAND` suma "almacea", armada por partes (p. ej. `"alm" + "acea"`), sin escribir la palabra completa en el archivo.
  - Reescribir el comentario de cabecera y los títulos de test sin nombrar "Almacea"; los títulos deben empezar por su ID de SC.
  - SC-002: agregar `meta[name="description"]` a los campos que no pueden cumplir `OLD_BRAND`.
  - SC-007: afirmar `URLS.site === "https://storeflow-official-site.vercel.app"`, escrito literal.
  - SC-008 (test nuevo `test("SC-008 …")`):
    - afirmar `URLS.googlePlay === "https://play.google.com/apps/testing/cl.storeflow.app"`, escrito literal;
    - en cada página del sitemap, todo `a[href*="play.google.com"]` tiene `href === URLS.googlePlay` y su `innerText` no cumple `OLD_BRAND`.
  - SC-012 (test nuevo `test("SC-012 …")`):
    - en cada página del sitemap, parsear cada `script[type="application/ld+json"]`;
    - si un objeto declara `name`, debe ser `BRAND_NAME`;
    - con 0 scripts, el test pasa.
  - SC-004: título "wordmark ALMA + CEO"; se conserva el invariante `first + second === BRAND_NAME.toUpperCase()`.
- [X] T003 [P] Adaptar `tests/e2e/brand-scan.spec.ts`: `OLD_BRAND` suma "almacea" armada por partes; el comentario de cabecera deja de nombrar "Almacea"; `EXCEPTIONS` queda igual (tres entradas, ninguna para "almacea").
- [X] T004 [P] Adaptar `tests/e2e/traceability.spec.ts` (research R4):
  - `SPECS` se resuelve listando `specs/` y tomando la carpeta que empieza por `010-`, `011-` y `012-`, sin rutas literales;
  - si falta alguna, el test falla con un mensaje claro;
  - el comentario de cabecera nombra las specs por número.
- [X] T005 Correr `npx playwright test brand traceability`. Esperado: `traceability` en verde (la 012 ya tiene tabla y los SC auto tienen test); `brand-scan` y los recorridos de `brand.spec.ts` en rojo por "Almacea". Si SC-007 o SC-008 fallan aquí, revisar el valor base antes de seguir.
- [X] T006 En `src/content/site.ts` cambiar `export const BRAND_NAME = "Almacea"` a `"Almaceo"` (data-model: fuente única para metadata, OG, 404 y correo). `src/lib/metadata.ts`, `src/lib/og.tsx`, `src/app/global-not-found.tsx` y el `FROM` de las rutas de correo no se tocan, porque ya leen `BRAND_NAME`.

**Checkpoint**: nombre único cambiado; desde aquí cada historia se puede cerrar por separado.

---

## Phase 3: User Story 1 - El visitante solo ve "Almaceo" (Priority: P1) 🎯 MVP

**Goal**: título, texto visible, textos alternativos, wordmark y CTA de descarga sin la marca vieja.

**Independent Test**: `npx playwright test brand -g "SC-001|SC-003|SC-004|SC-008"` en verde.

- [X] T007 [US1] En `src/content/site.ts`, cambiar el wordmark a `brand = { wordmark: { first: "ALMA", second: "CEO", accessibleName: BRAND_NAME } }`, con el invariante "`first + second === BRAND_NAME.toUpperCase()`". Renombrar también el copy común de `ui` (es/en): `home`, `navLabel`, `byline` ("Almaceo by chileapps.cl"), `download` ("Descargar Almaceo") y el comentario del número de WhatsApp.
- [X] T008 [P] [US1] Copy es/en "Almacea" → "Almaceo" en `src/content/inicio.ts`, salvo `ogImageAlt`, que es de la T013.
- [X] T009 [P] [US1] Copy es/en "Almacea" → "Almaceo" en `src/content/descargar.ts` y `src/content/funcionalidades.ts`.
- [X] T010 [P] [US1] Copy es/en "Almacea" → "Almaceo" en `src/content/negocios.ts`, `src/content/partner.ts` y `src/content/preguntas.ts`.
- [X] T011 [P] [US1] Copy es/en "Almacea" → "Almaceo" en `src/content/ayuda.ts`, `src/content/guias.ts` y `src/content/capturas.ts` (textos alternativos de las capturas).
- [X] T012 [US1] Comentarios de `src/components/ui/Logo.tsx` (nombre accesible "Almaceo"; describir el wordmark como "ALMA"/"CEO") y de `src/components/sections/BusinessList.tsx` ("Cómo te ayuda Almaceo"). Correr `npx playwright test brand -g "SC-001|SC-003|SC-004|SC-008"`.

**Checkpoint**: US1 verificable sola.

---

## Phase 4: User Story 2 - Lo compartido dice "Almaceo" (Priority: P1)

**Goal**: metadata social y la imagen para compartir con "Almaceo" y el wordmark "ALMACEO".

**Independent Test**: `npx playwright test brand -g "SC-002"` en verde; abrir `http://localhost:3100/opengraph-image` (imagen de inicio, `src/app/(es)/opengraph-image.tsx`) y ver "ALMACEO".

- [X] T013 [US2] En `src/content/inicio.ts`, cambiar `ogImageAlt` (es y en) de "Almacea: …" a "Almaceo: …".
- [X] T014 [US2] Revisar que `src/lib/og.tsx` toma el wordmark de `ui.es.brand.wordmark` y el alt de `BRAND_NAME`, sin texto literal de marca. Si hay alguno, moverlo a la constante. Correr `npx playwright test brand -g "SC-002"`.

**Checkpoint**: US2 verificable sola (depende de T006/T007 para el wordmark de la imagen).

---

## Phase 5: User Story 3 - Los buscadores indexan "Almaceo" sin cambiar de dirección (Priority: P2)

**Goal**: descripciones con "Almaceo"; dominio, canonical, sitemap y robots iguales al valor base.

**Independent Test**: `npx playwright test brand -g "SC-002|SC-007|SC-012"` en verde.

- [X] T015 [US3] En `src/content/site.ts`, cambiar "Almacea" → "Almaceo" en las `description` de las páginas (es/en): funcionalidades, para tu negocio, planes, preguntas, ayuda, contacto, descargar y partner. Excluir Privacidad, que es de la T020. No tocar `URLS.site` ni `URLS.googlePlay`.
- [X] T016 [US3] En `src/lib/metadata.ts`, cambiar el comentario de la plantilla de título a "Página · Almaceo". Correr `npx playwright test brand -g "SC-002|SC-007|SC-012"`.

**Checkpoint**: US3 verificable sola.

---

## Phase 6: User Story 4 - Los contactos llegan con el nombre nuevo (Priority: P2)

**Goal**: mensajes de WhatsApp, QR y remitente de correo con "Almaceo".

**Independent Test**: `npx playwright test brand -g "SC-005"` en verde, y los pasos manuales SC-009 y SC-011 de `quickstart.md`.

- [X] T017 [US4] En `src/content/site.ts`, cambiar los cuatro mensajes prellenados `whatsappGeneral`, `whatsappGeneralEn`, `whatsappPartner` y `whatsappPartnerEn` a "Almaceo" ("Hola, quiero saber más de Almaceo", "Hi, I'd like to know more about Almaceo", "Hola, quiero ser partner de Almaceo", "Hi, I'd like to become an Almaceo partner").
- [X] T018 [US4] En `src/content/contacto.ts`:
  - cambiar a "Almaceo" el copy es/en (cuerpo del chat, alt de los QR) y los comentarios, incluidos los dos comandos `npx qrcode@1.5.4` documentados (el texto URL-encoded termina en `Almaceo`);
  - **pedir confirmación al owner** y correr esos dos comandos desde la raíz para regenerar `public/contact/whatsapp-es.svg` y `public/contact/whatsapp-en.svg` (research R6).
- [X] T019 [P] [US4] Comentarios que nombran "Almacea" en `src/app/api/contact/route.ts`, `src/app/api/plan-intent/route.ts` y `src/components/sections/ContactForm.tsx`. El `FROM` ya usa `BRAND_NAME` y no cambia. Correr `npx playwright test brand -g "SC-005"`.

**Checkpoint**: US4 verificable sola (SC-009 y SC-011 quedan para la validación manual).

---

## Phase 7: User Story 5 - Los legales nombran "Almaceo" (Priority: P3)

**Goal**: lo que existe de Privacidad nombra "Almaceo". Hoy su texto es `null`: responde 404 y no está en el sitemap.

**Independent Test**: `grep -n "Almaceo" src/content/site.ts` muestra las dos descripciones de Privacidad. `src/content/privacidad.ts` sigue con `text: null`.

- [X] T020 [US5] En `src/content/site.ts`, cambiar las descripciones de Privacidad: es → "Política de privacidad de Almaceo.", en → "Almaceo privacy policy.". No inventar texto legal (`src/content/privacidad.ts` queda igual).

**Checkpoint**: US5 lista.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T021 [P] En `src/components/ui/theme.ts`, cambiar `THEME_STORAGE_KEY = "almaceo-theme"`, sin migración (research R7). Buscar otros usos literales de la clave con `grep -rn "theme\"" src`. Si un script inline la repite, actualizarlo también.
- [X] T022 [P] Renombrar el ícono con `git mv public/brand/almacea-icon.svg public/brand/almaceo-icon.svg` y actualizar el comentario de `src/components/ui/BrandIcon.tsx` que lo nombra.
- [X] T023 [P] Documentos del proyecto:
  - en `README.md`, cambiar el título y la descripción a "Almaceo";
  - en `package.json` y `package-lock.json`, cambiar `"name"` a `"almaceo-sitio-oficial"`, editando el texto a mano, sin `npm install`.
- [X] T024 Enmendar `.specify/memory/constitution.md` con un PATCH 5.0.1 → 5.0.2:
  - Sync Impact Report nuevo arriba, que diga que el producto pasa de "Almacea" a "Almaceo" (spec 012-rebrand-almaceo);
  - título "# Almaceo Sitio Oficial Constitution";
  - en el Principio II, "por correo a Almaceo";
  - **Last Amended**: 2026-12-07;
  - no cambiar ninguna regla.
- [X] T025 Correr `grep -rniE "almacea|store ?flow|stock ?flow" src public tests README.md package.json`. Solo deben aparecer las tres excepciones de `data-model.md`.
- [X] T026 Correr `npm run lint`, `npm run build` y `npm run test:e2e`, y dejarlos en verde.
- [X] T027 Revisión visual (SC-004, `quickstart.md` paso 1): encabezado y pie en tema claro y oscuro, a 360, 768 y 1440 px. "ALMA" en cian y "CEO" en naranja, y bajo 400 px solo el ícono.
- [X] T028 Manuales, tras el merge y el deploy:
  - _Revisión 2026-12-12 (Claude):_ SC-009: QR verificados por contenido; SC-010: OG con ALMACEO y título correcto en `/` y `/planes`; SC-013: SEO 100 en `/` y `/planes`. Falta SC-011 (correo de prueba con remitente "Almaceo sitio") y escanear los QR con un celular.
  - _Cierre 2026-12-12 (Claude):_ SC-009: QR leído por software (jsQR) desde la página real `almaceo.cl/contacto` a 1440 y 768 px, en claro y oscuro: los 4 abren `wa.me/56957596588?text=Hola%2C%20quiero%20saber%20m%C3%A1s%20de%20Almaceo`; en celular el QR se oculta y queda el botón directo. SC-011: remitente "Almaceo sitio" <onboarding@resend.dev> en los correos reales del 2026-12-12 (20:53 y 20:57), revisado en la casilla de destino.
  - SC-009: escanear los QR;
  - SC-010: validador OG;
  - SC-011: correo de prueba con remitente "Almaceo sitio";
  - SC-013: Lighthouse SEO de `/` y `/planes`, contra la spec 010.
  - Registrar los resultados en este archivo.

---

## Dependencies & Execution Order

- **Setup (T001)** → **Foundational (T002–T006)**. T003 y T004 en paralelo con T002; T005 después de los tres; T006 después de T005.
- **US1 (T007–T012)** depende de T006. T007 va primero (mismo archivo que T015, T017 y T020); T008–T011 en paralelo.
- **US2 (T013–T014)** depende de T006 y T007 (el wordmark de la imagen).
- **US3, US4 y US5** dependen solo de T006, pero T015, T017 y T020 editan `src/content/site.ts`, igual que T007. Hacerlas en secuencia (T007 → T015 → T017 → T020) para evitar choques.
- **Polish (T021–T028)**: T021–T023 en cualquier momento después de T005. T024 es independiente. T025–T026 al final. T027–T028 después.
- SC-006 (`brand-scan`) solo queda verde cuando todas las historias y T021–T023 están hechas.

### Parallel Example: User Story 1

```text
Después de T007:
  T008 inicio.ts
  T009 descargar.ts + funcionalidades.ts
  T010 negocios.ts + partner.ts + preguntas.ts
  T011 ayuda.ts + guias.ts + capturas.ts
```

### Parallel Example: Foundational + Polish

```text
T002 brand.spec.ts | T003 brand-scan.spec.ts | T004 traceability.spec.ts
T021 theme.ts | T022 ícono + BrandIcon.tsx | T023 README + package.json
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. T001–T006: tests en rojo y nombre único cambiado.
2. T007–T012: el visitante ya no ve "Almacea".
3. **Stop and validate** con el Independent Test de US1.

### Incremental Delivery

US1 → US2 (P1, cierran la exposición visible y compartida) → US3 → US4 → US5 → Polish. No se
publica a `main` hasta que T026 esté en verde: un sitio a medio renombrar mostraría dos marcas.

### Notes

- Un commit por fase, en Conventional Commits (`test:`, `content:`, `docs:`, `chore:`).
- Ninguna tarea instala dependencias. La T018 (`npx qrcode`) pide confirmación antes de
  correr (constitución, Flujo de desarrollo).

## Registro de implementación (2026-12-07)

- T001: línea base `brand` + `traceability` 8/8 en verde.
- T005: tras adaptar los tests, 3 en rojo (SC-006, recorrido de páginas, 404) y 8 en verde, como se esperaba.
- T018: QR regenerados con `npx qrcode@1.5.4`, con confirmación del owner.
- T025: el grep solo muestra las tres excepciones (más los valores base literales de `brand.spec.ts`, que son las mismas cadenas).
- T026: `npm run lint` sin errores (4 advertencias en `.github/modernize/`, ajenas al sitio); `npm run test:e2e` 107/107 en verde con build nuevo.
- T027: capturas de encabezado (360, 768, 1440 px) y pie, en tema claro y oscuro: "ALMA" cian + "CEO" naranja; bajo 400 px solo el ícono. La imagen para compartir de inicio muestra "ALMACEO".
- T028: pendiente; requiere merge y deploy.
