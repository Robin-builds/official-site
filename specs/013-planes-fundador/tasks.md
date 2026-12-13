# Tasks: Planes con precios finales, Fundador y 30 días de Standard

**Input**: Design documents from `specs/013-planes-fundador/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/content.md, contracts/verification.md, quickstart.md

**Tests**: sí. La spec exige que cada SC automático tenga su test (trazabilidad) y que el verificador
de contenido pase. Los tests de cada historia se escriben antes de su implementación y deben fallar
primero.

**Convenciones**:
- Todo texto visible va en `src/content/` en es y en (Principio III). Los textos exactos están en
  `data-model.md` y en la tabla de FR-019 de la spec: copiarlos literales.
- `tests/e2e/planes.spec.ts` es un solo archivo: sus tareas no se paralelizan entre sí.
- `src/content/planes.ts` y `src/components/sections/PlanCard.tsx` los tocan varias historias:
  esas tareas van en orden.
- Cada título de test empieza por su ID de SC (`test("SC-002 …")`).
- No tocar `specs/001…012` (registro histórico), salvo el `git mv` del verificador (T003).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: historia de spec.md (US1…US5)

---

## Phase 1: Setup

- [X] T001 Confirmar que la rama actual es `013-planes-fundador` y que la constitución en `.specify/memory/constitution.md` dice `**Version**: 6.0.0`. Correr `npm run test:e2e` sobre el código actual y anotar el resultado como línea base (debe estar en verde).
  - **Resultado (2026-12-08)**: rama y constitución 6.0.0 confirmadas; `npm run test:e2e` 107 passed.

---

## Phase 2: Foundational (verificadores y trazabilidad)

**⚠️ CRITICAL**: los verificadores se escriben antes de tocar el contenido. Al final de esta fase el
verificador y los tests nuevos están en rojo, salvo axe.

- [X] T002 Ajustar el formato de `specs/013-planes-fundador/spec.md` para `traceability.spec.ts`, sin cambiar contenido:
  - **Measurable Outcomes**: agregar ` *(auto)*` al final de la descripción de SC-001 a SC-010 (no a SC-011 ni SC-012), como en las specs 010–012.
  - **Tabla "Trazabilidad requisito → criterio"**: un FR por fila, en orden FR-001…FR-021. La regex del test (`^\| (FR-\d{3}) \|`) no lee filas como `| FR-001, FR-002 |`. Por ejemplo, `| FR-001, FR-002 | SC-001, SC-002 |` pasa a dos filas: `| FR-001 | SC-001, SC-002 |` y `| FR-002 | SC-001, SC-002 |`. La última fila es FR-021.
- [X] T003 Mover el verificador con `git mv specs/009-planes-pricing/planes-check.mjs specs/013-planes-fundador/planes-check.mjs`. Actualizar la ruta `specs/009-planes-pricing/planes-check.mjs` → `specs/013-planes-fundador/planes-check.mjs` en los comentarios de `src/content/planes.ts` y `src/lib/pricing.ts`.
- [X] T004 Reescribir `specs/013-planes-fundador/planes-check.mjs` según `contracts/content.md`:
  - **Cabecera**: spec 013, uso `node specs/013-planes-fundador/planes-check.mjs` y la lista C1–C15.
  - **Se quitan** las verificaciones 7 (prueba de 14 días) y 8 ("+ IVA").
  - **Se mantienen** 1–6 y 9–11 (C1, C7, C12, C13, C14).
  - **C2**: `monthlyPrice` exacto, free 0, standard 11990 y premium 21990; anual = 10 × mensual.
  - **C3**: `price.tax` es exactamente "IVA incluido" en es y "VAT included" en en.
  - **C4**: `JSON.stringify(planes[l])` no coincide con `/\+ ?IVA|\+ ?VAT|referencial|reference/i`.
  - **C5**: `!("referenceNote" in planes[l])` y `!("trial" in planes[l])`.
  - **C6**:
    - `free.items[1].text` es "Productos ilimitados" / "Unlimited products";
    - el último ítem es "Los primeros 30 días con todo lo de Standard" / "Your first 30 days with everything in Standard";
    - ninguno de los dos lleva `soon`;
    - ningún ítem de Free es exactamente "Productos" / "Products".
  - **C8**:
    - `plans.filter(p => p.founder)` es solo `standard`;
    - `planes[l].founder.badge` y `.line` no están vacíos;
    - el badge es "Fundador · primeros 100" / "Founder · first 100".
  - **C9**:
    - importar `founderOffer` de `../../src/lib/pricing.ts`;
    - con Standard devuelve `{ badge, line }` iguales a `planes[l].founder`;
    - con `{ ...standard, founder: false }` devuelve `null`;
    - con Premium devuelve `null`;
    - leer `src/components/sections/PlanCard.tsx` con `fs` y exigir que no contenga `content.founder`.
  - **C10**: `founder.badge + founder.line` no coincide con `/quedan|restantes|cupos|spots left|remaining/i`.
  - **C11**:
    - `premium.tagline` igual al texto de FR-013 en es y en;
    - `premium.items[0].text` es "Recibe primero todas las novedades, antes que Standard" / "Get every new feature first, before Standard", sin `soon`.
  - **C15**: `planes[l].email.labels.founder` y `planes[l].email.yes` no están vacíos.
  - Debe seguir saliendo con código 1 si hay algún FAIL.
- [X] T005 Crear `tests/e2e/planes.spec.ts`:
  - **Cabecera**: comentario con spec 013, `contracts/verification.md` y la nota de que los títulos empiezan por su SC.
  - **Imports**: `test`, `expect`, `AxeBuilder`, `execFileSync` de `node:child_process`, `planes`, `plans` de `@/content/planes`, y `VIEWPORTS`, `gotoReady`, `setTheme` de `./fixtures`.
  - **Primeros tests**:
    - `test("SC-001 SC-004 SC-010 verificador de contenido de Planes")`: corre `execFileSync(process.execPath, ["specs/013-planes-fundador/planes-check.mjs"], { encoding: "utf8" })`. Si lanza, el test falla mostrando la salida.
    - `test("SC-008 axe sin violaciones en #planes (${theme})")` para `light` y `dark`: `setTheme`, `gotoReady(page, "/planes")` y `new AxeBuilder({ page }).include("#planes").withTags(["wcag2a", "wcag2aa"]).analyze()`. Espera `violations` vacío y muestra el detalle como en `a11y.spec.ts`.
    - `test("SC-010 se mantiene lo de FR-018 en ${path}")` para `/planes` y `/en/plans`. Este test debe pasar ya sobre el código actual: protege lo que no cambia.
      - el enlace con texto `planes[l].cta.free` tiene `href === URLS.googlePlay` (importar `URLS` de `@/content/site`);
      - clic en el botón `fillTemplate(planes[l].cta.paid, { plan: "Premium" })` abre un `dialog` visible; cerrarlo;
      - el `label` de la periodicidad anual contiene `planes[l].periods.annualSaving`;
      - en cada tarjeta, el límite visible es el que arma `planes[l].warehouses` con `plans[i].warehouses` (1 → `one`, 3 → `upTo`, `"unlimited"` → `unlimited`).
- [X] T006 [P] En `tests/e2e/traceability.spec.ts`, sumar `"013"` a `SPEC_NUMBERS` y actualizar el comentario de cabecera ("specs 010, 011, 012 y 013").
- [X] T007 Línea base: correr `npx playwright test planes traceability`. Esperado:
  - `SC-001…` en rojo (contenido viejo);
  - `SC-010 se mantiene…` en verde (si falla, el test está mal escrito: se corrige antes de seguir);
  - `traceability` en rojo para la 013 hasta que existan los tests de SC-002, 003, 005, 006, 007 y 009;
  - axe: anotar el resultado.
  - Si axe reporta violaciones sobre el código actual, anotarlas en `specs/013-planes-fundador/research.md` (R10, "Línea base de axe") y cambiar el test SC-008 para que excluya solo esas reglas o nodos ya existentes, con un comentario que lo explique.
  - **Resultado (2026-12-08)**: 12 en rojo (contenido viejo); en verde `SC-010 se mantiene…`, la
    trazabilidad de 010–013 y axe claro/oscuro. **axe: 0 violaciones** en `#planes` (anotado en
    research R10), así que SC-008 exige cero sin exclusiones.
  - **Desvío**: el inglés no está publicado (`languages.en.published = false`) y `/en/plans` y
    `/en/faq` responden 404. Las pruebas de navegador recorren solo los idiomas publicados
    (`isPublished` + `pageHref`); el inglés entra solo al publicarse. El contenido en inglés lo
    sigue revisando el verificador (SC-001). Detalle en research R10.

**Checkpoint**: verificadores listos y en rojo; desde aquí cada historia se cierra por separado.

---

## Phase 3: User Story 1 - Ver precios finales y claros (Priority: P1) 🎯 MVP

**Goal**: precios finales con "IVA incluido", sin aviso referencial. La FAQ y la descripción de la
página dejan de hablar de precios provisorios.

**Independent Test**: `/planes` y `/en/plans`, mensual y anual: los cuatro precios con "IVA incluido"
/ "VAT included"; ni "+ IVA", "+ VAT", "referenciales" ni "Reference prices" en la página ni en su
descripción; FAQ Precio sin "vienen pronto".

### Tests for User Story 1

- [X] T008 [US1] En `tests/e2e/planes.spec.ts`, agregar `test("SC-002 precios con IVA incluido en ${path} (${period})")` para `/planes` y `/en/plans`, mensual y anual:
  - para cambiar de periodicidad, clic en el `label` que contiene `planes[l].periods.annual`;
  - espera en `body.innerText` los textos de US-1: es "$11.990/mes IVA incluido", "$21.990/mes IVA incluido", "$119.900/año IVA incluido", "$219.900/año IVA incluido"; en "$11.990/month VAT included", etc.;
  - espera que ni `body.innerText` ni `meta[name="description"]` coincidan con `/\+ ?IVA|\+ ?VAT|referenciales|reference prices/i`;
  - en un `test.describe` con `test.use({ javaScriptEnabled: false })`, agregar `test("SC-002 sin JavaScript muestra precios mensuales con IVA incluido")`: `page.goto("/planes")` (sin `gotoReady`, que usa JS) y espera "$11.990/mes IVA incluido" y "$21.990/mes IVA incluido" en el HTML (`page.content()`).
- [X] T009 [US1] En `tests/e2e/planes.spec.ts`, agregar `test("SC-009 FAQ Precio sin 'vienen pronto' en ${path}")` para `/preguntas-frecuentes` y `/en/faq`:
  - ubicar la pregunta `"¿Cuánto cuesta?"` / `"How much does it cost?"` y su respuesta (abrir el `details` si hace falta);
  - el texto no coincide con `/vienen pronto|coming soon|referencial|reference/i`;
  - el bloque contiene un `a` con `href` `/planes` o `/en/plans`.
- [X] T010 [US1] En `tests/e2e/planes.spec.ts`, agregar dos tests separados:
  - `test("SC-007 resumen del diálogo con el precio de la tarjeta")` (navegador):
    - `page.route("**/api/plan-intent", r => r.fulfill({ json: { ok: true } }))`;
    - en `/planes`: Anual, clic en "Quiero el plan Standard", llenar el campo con label `planes.es.dialog.fields.email.label` con `prueba@empresa.cl` y enviar;
    - espera que el diálogo muestre "$119.900/año IVA incluido".
  - `test("SC-007 correo al owner")` (sin navegador):
    - importar `buildIntentEmail` de `@/lib/planes` y llamarlo con `{ data: { plan: "standard", period: "annual", email: "a@b.cl", whatsapp: "" }, origin: {}, locale: "es", receivedAt: new Date() }`;
    - espera que `text` contenga "Precio mostrado: $119.900/año IVA incluido". T023 suma a este test las aserciones de Fundador.

### Implementation for User Story 1

- [X] T011 [US1] En `src/content/planes.ts`:
  - `monthlyPrice` de standard `11990` y de premium `21990`; el comentario del campo pasa a "CLP con IVA incluido; free = 0" (sin "PLACEHOLDER");
  - `price.tax`: es `"IVA incluido"`, en `"VAT included"`;
  - eliminar `referenceNote` del tipo `PlansContent` y de es y en;
  - actualizar la cabecera: Principio I de la constitución 6.0.0 (precios finales con IVA incluido, sin aviso referencial; ofertas vigentes; "Próximamente" para funciones que no existen), con referencia a la spec 013.
- [X] T012 [US1] En `src/components/pages/PlansPage.tsx`, quitar el párrafo `{c.referenceNote}` y su comentario.
- [X] T013 [P] [US1] En `src/lib/pricing.ts`, cambiar el comentario de `priceFor` a "en CLP con IVA incluido". Actualizar en `src/components/sections/PlanCard.tsx` el comentario `("+ IVA")` del bloque de precio a `("IVA incluido")`.
- [X] T014 [P] [US1] En `src/content/preguntas.ts`:
  - respuesta de "¿Cuánto cuesta?": `"Puedes empezar gratis, para siempre. Los planes pagados ya están disponibles: mira sus precios en Planes."`;
  - en inglés: `"You can start free, forever. Paid plans are available now: see their prices in Plans."`;
  - mantener `page: "plans"`;
  - actualizar la línea de la cabecera sobre Precio (spec 013, FR-017).
- [X] T015 [P] [US1] En `src/content/site.ts`, página `plans`:
  - `description` en es: `"Free, Standard y Premium: qué incluye cada plan de Almaceo y sus precios. Empieza gratis, para siempre."`;
  - en en: `"Free, Standard and Premium: what each Almaceo plan includes and its prices. Start free, forever."` (FR-020).
- [X] T016 [US1] Correr `npx playwright test tests/e2e/planes.spec.ts -g "SC-002|SC-009|SC-007"`. Esperado: SC-002 y SC-009 en verde; SC-007 en verde para el precio. El verificador sigue en rojo por las otras historias.

**Checkpoint**: precios finales visibles y verificados en ambos idiomas.

---

## Phase 4: User Story 2 - Entender qué trae Free (Priority: P1)

**Goal**: Free dice "Productos ilimitados" y "Los primeros 30 días con todo lo de Standard"; se va el
bloque de 14 días.

**Independent Test**: tarjeta Free en ambos idiomas con los dos ítems, sin "prueba"/"trial"; ni
"14 días" ni "14 days" en la página.

### Tests for User Story 2

- [X] T017 [US2] En `tests/e2e/planes.spec.ts`, agregar `test("SC-005 sin bloque de prueba de 14 días en ${path}")` para `/planes` y `/en/plans`: `body.innerText` no coincide con `/14 días|14 days/i`.

### Implementation for User Story 2

- [X] T018 [US2] En `src/content/planes.ts`, `plans.free.items`:
  - es: reemplazar `{ text: "Productos" }` por `{ text: "Productos ilimitados" }` y agregar al final `{ text: "Los primeros 30 días con todo lo de Standard" }`, sin `soon`;
  - en: igual con "Unlimited products" y "Your first 30 days with everything in Standard";
  - eliminar `trial` del tipo `PlansContent` y de es y en.
- [X] T019 [US2] En `src/components/pages/PlansPage.tsx`, quitar el bloque de la prueba de 14 días (el `div` con `c.trial.title`/`c.trial.body` y su comentario). Actualizar el comentario de cabecera.
- [X] T020 [US2] Correr `npx playwright test tests/e2e/planes.spec.ts -g "SC-005"` y `npm run build` (el build confirma que no queda ningún uso de `trial` ni `referenceNote`).

**Checkpoint**: Free comunica sus dos argumentos y la página no tiene bloque de prueba.

---

## Phase 5: User Story 3 - Saber que los primeros 100 son Fundadores (Priority: P1)

**Goal**: insignia "Fundador · primeros 100" junto a "Recomendado" y línea destacada bajo el precio de
Standard, controladas por una sola bandera. El correo al owner indica la oferta.

**Independent Test**: tarjeta Standard en mensual y anual, es y en, con la insignia y la línea; sin
cifras de cupos; a 360 px la insignia no tapa "Standard"; el correo de Standard trae "Oferta
Fundador: sí" y el de Premium no.

### Tests for User Story 3

- [X] T021 [US3] En `tests/e2e/planes.spec.ts`, agregar `test("SC-003 Fundador en la tarjeta Standard en ${path} (${period})")` para `/planes` y `/en/plans`, mensual y anual:
  - la tarjeta es `page.locator("article", { has: page.getByRole("heading", { name: "Standard", exact: true }) })`;
  - contiene visibles `planes[l].founder.badge` y `planes[l].founder.line`;
  - el `innerText` de esa tarjeta (no el de toda la página: "quedan" aparece en otros textos del sitio) no coincide con `/quedan|restantes|cupos|spots left|remaining/i`.
- [X] T022 [US3] En `tests/e2e/planes.spec.ts`, agregar `test("SC-008 insignia Fundador sin tapar el nombre a 360 px")`:
  - viewport `VIEWPORTS.w360`, `/planes`;
  - `boundingBox()` del elemento con el texto de `planes.es.founder.badge` y del `h3` "Standard";
  - espera que no se crucen (`badge.y + badge.height <= h3.y`, o que no haya intersección de rectángulos).
- [X] T023 [US3] En `tests/e2e/planes.spec.ts`, ampliar `test("SC-007 correo al owner")` (creado en T010) con la parte Fundador (research R12):
  - `buildIntentEmail` con plan `standard` → `text` contiene "Oferta Fundador: sí";
  - con `premium` → no contiene "Oferta Fundador";
  - con `const std = plans.find(p => p.id === "standard")!`, poner `std.founder = false` dentro de `try` y restaurarlo a `true` en `finally` → no contiene "Oferta Fundador".

### Implementation for User Story 3

- [X] T024 [US3] En `src/content/planes.ts`:
  - tipo `Plan`: `founder: boolean; // oferta Fundador; solo standard (FR-011: una sola bandera)`;
  - `founder: false` en free y premium, `founder: true` en standard;
  - tipo `PlansContent`: `founder: { badge: string; line: string }` y en `email`: `labels` suma la clave `"founder"` y se agrega `yes: string`;
  - textos en es: `founder.badge` "Fundador · primeros 100"; `founder.line` "Los primeros 100 suscriptores obtienen Premium al precio de Standard, para siempre, mientras mantengan su suscripción activa."; `email.labels.founder` "Oferta Fundador"; `email.yes` "sí";
  - textos en en: "Founder · first 100"; "The first 100 subscribers get Premium at the Standard price, forever, as long as their subscription stays active."; "Founder offer"; "yes".
- [X] T025 [US3] En `src/lib/pricing.ts`, agregar `founderOffer(plan: Plan, content: PlansContent): { badge: string; line: string } | null`:
  - devuelve `{ badge: content.founder.badge, line: content.founder.line }` si `plan.founder`, y si no `null`;
  - solo `import type` de `../content/planes`, para que Node lo siga importando;
  - comentario: única puerta a la oferta (FR-011), la usan la tarjeta y el correo.
- [X] T026 [US3] En `src/components/sections/PlanCard.tsx` (research R3 y R4):
  - `const founder = founderOffer(plan, content)`;
  - reemplazar el `<p>` `absolute` de "Recomendado" por una fila en el flujo, primer hijo del `article`, renderizada solo si `plan.recommended || founder`: `<div className="-mt-10 mb-4 flex flex-wrap gap-2 sm:-mt-12">`;
  - "Recomendado" queda con las mismas clases menos `absolute -top-3.5 left-6`;
  - si `founder`, otra insignia `<p className="rounded-full border-2 border-accent bg-surface-2 px-3 py-1 text-sm font-semibold text-accent-text">{founder.badge}</p>`;
  - después del bloque de precio, si `founder`: `<p className="mt-3 rounded-lg border-l-4 border-accent bg-accent/10 px-3 py-2 text-sm font-semibold text-fg">{founder.line}</p>`;
  - no leer `content.founder` directamente (lo revisa C9);
  - comentarios inline: por qué las insignias van en el flujo (a 360 px pasan a dos líneas sin tapar el nombre) y por qué `text-accent-text` (AA en los dos temas);
  - quitar `relative` del `article` si ya no hay hijos `absolute`.
- [X] T027 [US3] En `src/lib/planes.ts`, `buildIntentEmail`:
  - importar `founderOffer` de `@/lib/pricing`;
  - agregar después de la fila del precio `[l.founder, founderOffer(plan, c) ? c.email.yes : ""]`, donde `plan` es el objeto de `plans` con `id === data.plan`;
  - el filtro existente omite la fila vacía;
  - comentario: FR-021, para que el owner lleve la cuenta de los 100.
- [X] T028 [US3] Correr `npx playwright test tests/e2e/planes.spec.ts -g "SC-003|SC-007|SC-008"`. Si SC-008 (360 px) falla por solaparse, ajustar el margen negativo de la fila de insignias, no las pruebas.

**Checkpoint**: Fundador visible, apagable con una bandera e informado en el correo.

---

## Phase 6: User Story 4 - Distinguir Premium de Standard (Priority: P2)

**Goal**: Premium dice para quién es y suma "Recibe primero todas las novedades, antes que Standard".

**Independent Test**: tarjeta Premium en ambos idiomas; lo verifica el verificador (C11) dentro de
SC-001.

### Implementation for User Story 4

- [X] T029 [US4] En `src/content/planes.ts`, `plans.premium`:
  - `tagline` es `"Para negocios grandes: muchas bodegas, mucho inventario y un equipo que controlar."`;
  - `tagline` en `"For large businesses: many warehouses, lots of inventory and a team to manage."`;
  - insertar como primer ítem `{ text: "Recibe primero todas las novedades, antes que Standard" }` / `{ text: "Get every new feature first, before Standard" }`, sin `soon`;
  - "Varias empresas en una cuenta" (con `soon`) y "Atención prioritaria" quedan después, en ese orden.
- [X] T030 [US4] Correr `node specs/013-planes-fundador/planes-check.mjs`. Esperado: `Todo PASS` (con US1–US4 hechas, todas las verificaciones de contenido se cumplen).
  - **Resultado**: `Todo PASS`.

**Checkpoint**: contenido completo; el verificador pasa.

---

## Phase 7: User Story 5 - Leer de un vistazo qué hereda cada plan (Priority: P3)

**Goal**: "Todo lo de Free" y "Todo lo de Standard" como encabezado de la lista, fuera de los ítems.

**Independent Test**: en Standard y Premium, el encabezado no es un `li` y pesa más que los ítems.

### Tests for User Story 5

- [X] T031 [US5] En `tests/e2e/planes.spec.ts`, agregar `test("SC-006 'Todo lo de …' es encabezado de la lista en ${path}")` para `/planes` y `/en/plans`, en las tarjetas Standard y Premium:
  - el elemento con el texto `fillTemplate(planes[l].includesFrom, { plan })` cumple `el.closest("li") === null`;
  - `parseInt(getComputedStyle(el).fontWeight)` es mayor que el del primer `li` del `ul` de esa tarjeta.

### Implementation for User Story 5

- [X] T032 [US5] En `src/components/sections/PlanCard.tsx` (research R5):
  - envolver la lista en `<div className="mt-5 flex-1 border-t border-line pt-5">`;
  - dentro, si `baseName`: `<p className="mb-3 font-semibold text-fg">{fillTemplate(content.includesFrom, { plan: baseName })}</p>`;
  - el `ul` queda con `space-y-3` y sin el `li` de "Todo lo de …";
  - los ítems no cambian de peso;
  - comentario: FR-015.
- [X] T033 [US5] Correr `npx playwright test tests/e2e/planes.spec.ts -g "SC-006"`.

**Checkpoint**: las cinco historias completas.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T034 Correr `npm run lint` y `npm run test:e2e` completo (incluye `npm run build` vía `webServer`, `traceability` con la 013, `responsive` a 360 px y las suites de las specs 010–012). Todo en verde (SC-010).
  - **Resultado (2026-12-08)**: lint 0 errores (4 warnings preexistentes en
    `.github/modernize/.runtime/agent-hooks/`, ajenos a esta spec); `tsc --noEmit` limpio;
    `npm run test:e2e` **123 passed**. Nota: había un `next start -p 3100` huérfano del 2026-12-07
    que servía el build viejo (`reuseExistingServer`); se detuvo y la suite se corrió con build nuevo.
- [X] T035 Revisar que ningún componente tenga copy nuevo escrito a mano (Principio III): `PlanCard.tsx` y `PlansPage.tsx` solo leen de `content`. Buscar en `src/` con `grep -rni "referencial\|+ IVA\|+ VAT\|14 días\|vienen pronto"` y confirmar que no queda ninguna coincidencia.
  - **Resultado**: sin coincidencias en `src/`; `PlanCard` y `PlansPage` solo leen de `content`.
- [X] T036 Revisión manual con `npm run dev` según `quickstart.md` §1 y §3:
  - _Revisión 2026-12-12 (Claude, build local con `founder: false`, sin commitear):_ `/planes` a 1440 y 360 px, claro y oscuro: 0 menciones de "Fundador", sin insignia ni línea y sin espacio vacío; bandera vuelta a `true`.
  - apagar Fundador (`founder: false`), ver que desaparecen la insignia y la línea sin dejar espacio, y volver a `true`;
  - SC-012 a 1440 y 360 px, tema claro y oscuro;
  - sin JavaScript.
  - Anotar el resultado en este archivo, bajo la tarea.
  - **Resultado parcial (2026-12-08, con capturas de Playwright sobre el build de producción)**:
    1440 y 360 px en claro y oscuro: la línea Fundador se distingue (fondo, borde y peso); las
    insignias van en dos líneas sin tapar "Standard"; "Todo lo de …" encabeza la lista. Sin
    JavaScript: precios mensuales con "IVA incluido", insignia y línea Fundador visibles.
    **Pendiente**: ver en pantalla la bandera apagada (`founder: false`). La cubren el verificador
    (C9) y SC-007 (correo), pero falta la revisión visual del owner. SC-012 la confirma el owner.
- [X] T037 SC-011 (manual, owner): presentar al owner el copy en es y en de la tabla de FR-019 tal como queda en la página, y registrar su aprobación o sus cambios en este archivo.
  - **Resultado (2026-12-08)**: el owner aprobó el copy en es y en sin cambios.
- [X] T038 Commits en Conventional Commits, en este orden:
  - `docs:` spec, plan, research, data-model, contratos, quickstart, tasks y constitución 6.0.0;
  - `test:` verificador movido, `planes.spec.ts` y trazabilidad;
  - `content:` precios, textos, FAQ y descripción;
  - `feat:` Fundador, insignias, encabezado de lista y línea del correo.
  - Pedir confirmación y hacer push de la rama `013-planes-fundador` (no de `main`). Vercel genera una vista previa de la rama.
  - **Resultado (2026-12-08)**: el owner confirmó los commits y el push de la rama.
- [X] T039 En la vista previa de la rama, **antes del merge** (`quickstart.md` §4; Principio VI y flujo de desarrollo de la constitución):
  - _Revisión 2026-12-12 (Claude):_ Lighthouse ya anotado arriba. Formulario real de Standard anual enviado el 2026-12-12 (20:53, escenario 10 de la 009): el owner confirmó el correo completo. Premium mensual enviado el 2026-12-12 (20:57): el owner confirmó el correo completo (precio $21.990/mes IVA incluido, sin línea Fundador). Merge ya hecho (en producción desde 2026-12-08).
  - Lighthouse móvil en `/planes`: Performance ≥ 90, Accessibility ≥ 95, SEO ≥ 95. Anotar los valores en este archivo.
    - **Resultado (2026-12-08)**, vista previa `storeflow-official-site-git-013-planes-fundador-robin-builds.vercel.app/planes` (acceso con el token OIDC de desarrollo, sin tocar la protección), 3 corridas: Performance **95 / 98 / 99**, Accessibility **98**, Best Practices 100, LCP 1,0–1,2 s, CLS 0. ✅
    - SEO **58** en la vista previa solo por el entorno: `is-crawlable` (Vercel pone `x-robots-tag: noindex` en toda vista previa) y `robots-txt` (Lighthouse pide el robots.txt sin la cabecera y recibe el login de Vercel; el archivo real responde 200 y es válido). Sin esas dos auditorías, SEO = **100**. Referencia: producción `/planes` da SEO 100 (Performance 99, Accessibility 98). ✅
    - Accessibility 98 y no 100 por `heading-order` (h1 → h3 de las tarjetas, sin h2): ya existe en producción, no lo trae la 013.
  - Enviar un formulario real de Standard anual y otro de Premium, y revisar en el correo las líneas "Precio mostrado" y "Oferta Fundador". Si la vista previa no tiene las variables de Resend, hacerlo en producción después del merge y anotarlo.
  - Con todo en verde, pedir confirmación para el merge a `main` (que despliega a producción).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias.
- **Foundational (Phase 2)**: depende de T001. Bloquea todas las historias (los tests se escriben sobre `planes.spec.ts` y el verificador).
- **US1 → US2 → US3 → US4 → US5**: en orden de prioridad. Comparten `src/content/planes.ts` (US1–US4) y `PlanCard.tsx` (US1 solo comentario, US3, US5), así que se hacen en secuencia.
- **Polish (Phase 8)**: depende de todas las historias.

### User Story Dependencies

- **US1 (P1)**: solo Foundational.
- **US2 (P1)**: lógicamente independiente; en la práctica después de US1, porque ambas editan el tipo `PlansContent` y `PlansPage.tsx`.
- **US3 (P1)**: independiente de US1/US2 en lo funcional. SC-007 (Fundador) reutiliza el test que arma T010.
- **US4 (P2)**: independiente; T030 (verificador en verde) necesita US1–US4.
- **US5 (P3)**: independiente; después de US3 porque ambas editan `PlanCard.tsx`.

### Within Each User Story

- Tests primero (deben fallar), luego contenido, luego componentes, luego correr los tests.

### Parallel Opportunities

- T006 (trazabilidad) en paralelo con T003–T005.
- En US1: T013, T014 y T015 en paralelo entre sí (archivos distintos), después de T011.
- El resto es secuencial por archivo compartido.

---

## Parallel Example: User Story 1

```text
# Después de T011 (planes.ts) y T012 (PlansPage.tsx):
Task: "T013 Comentarios 'con IVA' en src/lib/pricing.ts y PlanCard.tsx"
Task: "T014 Respuesta FAQ Precio en src/content/preguntas.ts"
Task: "T015 Descripción de la página plans en src/content/site.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 + Phase 2: verificadores en rojo.
2. Phase 3 (US1): precios finales con IVA incluido, sin aviso referencial, FAQ y descripción al día.
3. **Detenerse y validar**: SC-002, SC-007 (precio) y SC-009 en verde. Es lo mínimo que corrige una
   afirmación que hoy ya no es cierta (Principio I).

### Incremental Delivery

1. US1 → precios veraces.
2. US2 → Free con sus argumentos y sin el bloque de 14 días.
3. US3 → oferta Fundador y la línea en el correo.
4. US4 → Premium diferenciado; el verificador pasa completo.
5. US5 → encabezado de herencia.
6. Polish → suite completa, revisión manual, aprobación del owner y commits.

No se recomienda publicar con solo US1: la página quedaría con "Prueba los planes pagados por 14 días"
junto a precios finales, que es justo la confusión que la spec quiere quitar. Publicar con US1–US4 como
mínimo.

---

## Notes

- [P] = archivos distintos, sin dependencias pendientes.
- Si un test falla, se corrige el código, no el test, salvo que el test contradiga
  `contracts/verification.md`.
- Commit después de cada fase o grupo lógico.
- Comentarios inline en todo bloque no obvio (constitución, restricciones técnicas).
