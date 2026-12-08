# Research — 013 Planes con precios finales, Fundador y 30 días de Standard

Fase 0 del plan. La spec no deja preguntas abiertas (todas se resolvieron el 2026-12-07); aquí se
resuelven las decisiones técnicas. Cada una con decisión, razón y alternativas descartadas.

## Punto de partida (estado del código el 2026-12-07)

- Todo el contenido de Planes vive en `src/content/planes.ts` (precios, ítems, textos, tipos). Los
  componentes son `PlansPage` (servidor), `PlansGrid` (cliente, selector y botones), `PlanCard`
  (tarjeta, sin estado) y `PlanIntentDialog` (formulario).
- El texto de precio del diálogo y del correo sale de una sola función: `priceLabel()` en
  `src/lib/planes.ts`, que arma `${precio}${unidad} ${price.tax}`. La tarjeta arma el mismo texto
  por su cuenta con los mismos campos.
- El verificador `specs/009-planes-pricing/planes-check.mjs` importa `src/content/planes.ts` y
  `src/lib/pricing.ts` con Node sin compilar (solo `import type` en esos archivos).
- **No hay pruebas e2e de Planes.** Solo `responsive.spec.ts` recorre `/planes` (sin
  desplazamiento horizontal a 360, 390 y 1023 px), porque recorre todas las rutas publicadas.
- `traceability.spec.ts` valida las specs 010, 011 y 012. Lee los SC marcados `*(auto)*` y exige un
  test cuyo título empiece por ese ID.
- La descripción de la página (`src/content/site.ts`, clave `plans`) dice "precios referenciales".
  La imagen OG de Planes usa el título, no la descripción.

## R1. Precio con "IVA incluido"

- **Decisión**: cambiar solo el valor de `price.tax`: `"IVA incluido"` / `"VAT included"`. Montos:
  `monthlyPrice` 11990 (Standard) y 21990 (Premium). El comentario del campo pasa de "CLP sin IVA" a
  "CLP con IVA incluido", y también el de `priceFor()` en `src/lib/pricing.ts`.
- **Razón**: la tarjeta, el diálogo y el correo ya leen `price.tax`. Con un solo cambio, los tres
  dicen "$119.900/año IVA incluido" (FR-003 y el caso borde del formulario). La regla anual
  (10 × mensual) no cambia: 11990 → 119900 y 21990 → 219900.
- **Alternativas**: renombrar `tax` a `taxNote`. Descartado: no lo pide ningún requisito
  (Principio IV).

## R2. Oferta Fundador: una sola bandera

- **Decisión**:
  - `Plan` suma `founder: boolean`. Solo `standard` lo tiene en `true`; los otros dos, `false`.
  - `PlansContent` suma `founder: { badge: string; line: string }` en es y en.
  - `src/lib/pricing.ts` suma una función pura `founderOffer(plan, content)`. Devuelve
    `{ badge, line }` si `plan.founder` es `true`, o `null` en caso contrario.
  - `PlanCard` obtiene la insignia y la línea **solo** de esa función, nunca de `content.founder`
    directamente.
- **Razón**:
  - FR-011 pide que la insignia y la línea aparezcan o desaparezcan juntas con un solo cambio. El
    cambio es `founder: false` en Standard.
  - SC-004 pide que el verificador lo compruebe sin navegador. Como `pricing.ts` ya lo importa Node
    sin compilar, el verificador llama `founderOffer({ ...standard, founder: false }, planes.es)` y
    exige `null`. También revisa que `PlanCard.tsx` no lea `content.founder` directamente.
  - La bandera va en el plan y no como constante suelta porque la oferta se asocia a Standard (spec,
    entidad "Oferta Fundador").
- **Alternativas**:
  - Una constante global `FOUNDER_ACTIVE`. Descartada: no dice a qué plan aplica.
  - Probar la bandera apagada con un build aparte. Descartado: duplica el build de la suite e2e por
    un solo criterio.

## R3. Insignias de Standard a 360 px

- **Decisión**: la insignia "Recomendado" deja de ser `absolute`. Las insignias pasan a una fila
  dentro del flujo de la tarjeta (`flex flex-wrap gap-2`), primer hijo del `article`, con un margen
  superior negativo que la monta sobre el borde (padding de la tarjeta + media insignia + borde:
  `-mt-10`, y `sm:-mt-12` con `sm:p-8`). "Fundador · primeros 100" va después de "Recomendado", con
  borde `border-accent`, texto `text-accent-text` y fondo `bg-surface-2`.
- **Razón**: a 360 px, el ancho útil de la tarjeta (~280 px) no alcanza para las dos insignias en
  una línea (~320 px con texto `text-sm`). Si fueran `absolute`, la segunda línea taparía el nombre
  del plan. Dentro del flujo, la segunda línea empuja el nombre hacia abajo (caso borde de 360 px,
  SC-008). Con Fundador apagado queda una sola insignia y no sobra espacio (caso borde
  "Fundador apagado").
- **Contraste**: `--accent-text` ya existe para texto naranja legible en los dos temas (`#f0921e`
  en oscuro, `#92400e` en claro) y no hace falta un token nuevo. `text-on-primary` sobre el naranja
  no sirve: en tema claro es texto claro y no llega a AA. Lo verifica axe (SC-008).
- **Alternativas**:
  - Dejar las insignias `absolute` y reservar altura fija. Descartado: con texto en inglés u otro
    tamaño de letra, la altura cambia.
  - Insignia rellena de naranja con texto oscuro. Descartada: exige un token `--on-accent` nuevo.

## R4. Línea Fundador destacada

- **Decisión**: un `<p>` justo después del bloque de precio, con `mt-3 rounded-lg border-l-4
  border-accent bg-accent/10 px-3 py-2 text-sm font-semibold text-fg`.
- **Razón**: se distingue del resto de la tarjeta por el fondo, el borde y el peso, no solo por el
  color (SC-012). Va en `text-fg` sobre un fondo apenas teñido, así que el contraste es el mismo
  del texto normal. En Tailwind v4 el modificador `/10` sobre un color del tema se resuelve con
  `color-mix` (verificado con Context7 en la documentación de Tailwind, 2026-12-07).
- **Alternativas**: un ícono de estrella. Descartado: `Icon` no tiene estrella y agregarla no lo
  pide ningún requisito.

## R5. "Todo lo de Free" / "Todo lo de Standard" como encabezado de la lista

- **Decisión**: sacar ese texto del `<ul>`. El borde superior pasa a un `div` que envuelve un
  `<p className="font-semibold text-fg">` (600) y el `<ul>`. Los ítems mantienen su peso normal
  (400) y `text-fg-2`.
- **Razón**: FR-015 pide que no sea un ítem con viñeta y que pese más que los ítems. SC-006 lo mide
  con `font-weight` calculado. Hoy ya es `font-semibold`, pero está dentro de un `li`.
- **Alternativas**: `<h4>`. Descartado: rompería el orden de encabezados de la página (las
  tarjetas usan `h3` y no hay contenido que lo justifique).

## R6. Ítems de Free y Premium (reemplazo de "Productos" confirmado por el owner, 2026-12-07)

- **Decisión**:
  - Free: el segundo ítem "Productos" / "Products" pasa a "Productos ilimitados" / "Unlimited
    products". Al final se agrega "Los primeros 30 días con todo lo de Standard" / "Your first 30
    days with everything in Standard", sin `soon`.
  - Premium: nueva frase de posicionamiento (FR-013). "Recibe primero todas las novedades, antes que
    Standard" / "Get every new feature first, before Standard" queda como primer ítem, sin `soon`;
    después vienen "Varias empresas en una cuenta" (Próximamente) y "Atención prioritaria".
- **Razón**: FR-006 dice que el segundo ítem MUST ser "Productos ilimitados", y reemplazarlo evita
  tener "Productos" dos veces. FR-014 pide el ítem nuevo "inmediatamente después de 'Todo lo de
  Standard'", que con R5 es el encabezado, así que va primero en `items`.
- **Alternativas**: agregar "Productos ilimitados" como ítem nuevo después de "1 usuario".
  Descartado: duplica "Productos".

## R7. Qué se elimina de la página

- **Decisión**: quitar `referenceNote` y `trial` del tipo `PlansContent` y de ambos idiomas, y
  sacar de `PlansPage` el párrafo del aviso y el bloque de 14 días. `soon` se mantiene: lo usa
  "Varias empresas".
- **Razón**: FR-005 y FR-016. Al quitarlos del tipo, cualquier uso que quede rompe el build.

## R8. FAQ "Precio" y descripción de la página

- **Decisión**:
  - `src/content/preguntas.ts`: la respuesta pasa a "Puedes empezar gratis, para siempre. Los
    planes pagados ya están disponibles: mira sus precios en Planes." / "You can start free,
    forever. Paid plans are available now: see their prices in Plans." Sigue con `page: "plans"`
    (el enlace). También se actualiza el comentario de cabecera.
  - `src/content/site.ts`: la descripción de `plans` toma el texto de FR-020 en es y en.
- **Razón**: FR-017 y FR-020. Ninguno de los dos muestra montos (Principio I: montos solo en
  Planes).

## R9. Verificador de contenido

- **Decisión**: mover con `git mv` `specs/009-planes-pricing/planes-check.mjs` a
  `specs/013-planes-fundador/planes-check.mjs` y adaptarlo:
  - Se quitan las verificaciones 7 (prueba de 14 días) y 8 (convención "+ IVA").
  - Se agregan: impuesto "IVA incluido" / "VAT included"; montos 11990 y 21990; ausencia de
    `referenceNote` y `trial` en el contenido; FR-006, FR-007 y FR-014 en su posición; FR-013;
    insignia y línea Fundador presentes en ambos idiomas y sin cifras de cupos; `founder` solo en
    Standard; `founderOffer` devuelve `null` con la bandera apagada; `PlanCard.tsx` no lee
    `content.founder`.
  - Se mantienen 1–6 y 9–11.
  - Se actualizan las referencias a la ruta en los comentarios de `src/content/planes.ts` y
    `src/lib/pricing.ts`.
- **Razón**: SC-001 y SC-004. Con las reglas de la constitución 6.0.0, el verificador de la 009
  fallaría en 7 y 8. Un solo verificador vigente evita dejar en el repo uno que falla. Las
  menciones en los documentos de la 009 quedan como historia.
- **Alternativas**: copiar el archivo y dejar el de la 009. Descartado: quedaría un script que
  siempre falla.

## R10. Pruebas e2e

- **Decisión**: un archivo nuevo, `tests/e2e/planes.spec.ts`. Cada título de test empieza por su
  SC, para que lo encuentre `traceability.spec.ts`:
  - `SC-001 SC-004`: corre el verificador con `execFileSync(process.execPath, [...])` y exige que
    salga con código 0. Así los criterios del verificador quedan dentro de la suite.
  - `SC-002`: `/planes` y `/en/plans`, mensual y anual: los cuatro textos de precio, sin
    "+ IVA" / "+ VAT" / "referenciales" / "Reference prices", en `body.innerText` y en
    `meta[name=description]` (FR-020).
  - `SC-003`: insignia y línea Fundador en la tarjeta Standard, en ambas periodicidades e idiomas,
    y ninguna expresión de cupos restantes (`/quedan|restantes|cupos|spots left|remaining/i`)
    **en esa tarjeta**. No se revisa toda la página: "quedan" ya aparece en otros textos del sitio
    ("creo que quedan").
  - `SC-002` sin JavaScript: con `javaScriptEnabled: false`, el HTML de `/planes` trae los precios
    mensuales con "IVA incluido" (caso borde "Sin JavaScript").
  - `SC-010`: lo que FR-018 deja igual. "Empezar gratis" enlaza a `URLS.googlePlay`, el botón de
    Premium abre el diálogo, la opción Anual dice "2 meses gratis" y las tarjetas muestran los
    límites de bodegas. Pasa antes y después del cambio. No había pruebas e2e de Planes que lo
    cubrieran.
  - `SC-005`: ni "14 días" ni "14 days" en la página.
  - `SC-006`: el encabezado "Todo lo de …" no está dentro de un `li` y su `font-weight` calculado
    es mayor que el de los ítems.
  - `SC-007`: anual, botón de Standard, correo válido, `page.route("**/api/plan-intent")` responde
    `{ ok: true }`. El resumen del diálogo dice "$119.900/año IVA incluido". El "Precio mostrado"
    del correo se prueba importando `buildIntentEmail` de `@/lib/planes` en el mismo archivo (los
    tests ya usan el alias `@/`), porque el servidor recalcula el precio y no lo recibe del
    navegador.
  - `SC-008`: a 360 px, la caja de la insignia Fundador no se cruza con la del `h3` de Standard, y
    axe (`wcag2a`, `wcag2aa`) no reporta violaciones dentro de `#planes`, en tema claro y oscuro.
    El desplazamiento horizontal ya lo cubre `responsive.spec.ts`.
  - `SC-009`: `/preguntas-frecuentes` y `/en/faq`: la respuesta de Precio no contiene "vienen
    pronto" / "coming soon" / "referenciales" / "reference" y enlaza a la página Planes.
- **Trazabilidad**: se suma "013" a `SPEC_NUMBERS` en `traceability.spec.ts`, y en la spec se
  marcan con `*(auto)*` SC-001 a SC-010, como en las specs 010–012. SC-010 se cubre con la suite
  completa y el build. Para que tenga un test con su ID, el test `SC-001 SC-004` pasa a
  `SC-001 SC-004 SC-010`, porque el verificador revisa además lo que no cambia (FR-018). El build
  lo exige `webServer`.
- **Línea base de axe**: antes de cambiar el código, se corre el test SC-008 sobre `main` para
  saber si `#planes` ya tenía violaciones. Si las tenía, se anotan y el criterio se lee como "sin
  violaciones nuevas" (así lo dice la spec).
- **Línea base de axe (resultado, 2026-12-08)**: sobre el código previo a la 013, axe (`wcag2a`,
  `wcag2aa`) dentro de `#planes` dio **0 violaciones** en tema claro y oscuro. SC-008 exige cero, sin
  exclusiones.
- **Idiomas publicados (hallazgo de implementación, 2026-12-08)**: el inglés no está publicado
  (`languages.en.published = false`) y `/en/plans` y `/en/faq` responden 404. Las pruebas de
  navegador de `planes.spec.ts` recorren solo los idiomas publicados (`isPublished` + `pageHref`,
  como `publishedRoutes` en `fixtures.ts`): hoy solo `/planes` y `/preguntas-frecuentes`, y el
  inglés se suma solo el día que se publique. El contenido en inglés lo sigue cubriendo el
  verificador (C3, C6, C8, C10–C12, C15) dentro de SC-001.

## R12. "Oferta Fundador: sí" en el correo al owner (FR-021, aclaración 2026-12-07)

- **Decisión**: `email.labels` suma la clave `founder` ("Oferta Fundador" / "Founder offer") y
  `email` suma `yes` ("sí" / "yes"). En `buildIntentEmail` (`src/lib/planes.ts`) se agrega la fila
  `[l.founder, founderOffer(plan, c) ? c.email.yes : ""]` después de la del precio. El filtro que ya
  descarta los valores vacíos la omite cuando no corresponde.
- **Razón**: la regla es la misma que la de la tarjeta (`founderOffer`), así que la bandera sigue
  siendo una sola (FR-011). Premium tiene `founder: false` y nunca trae la línea. La ruta
  `/api/plan-intent` no cambia: ya llama a `buildIntentEmail`.
- **Prueba (SC-007)**: `planes.spec.ts` importa `buildIntentEmail` y `plans`. Con Standard espera la
  línea "Oferta Fundador: sí"; con Premium, que no aparezca. Para la oferta apagada, pone
  `founder = false` en el objeto Standard de `plans` solo dentro del proceso del test (no toca el
  servidor), comprueba que la línea no aparece y restaura el valor en `finally`.
- **Alternativas**: un campo oculto en el formulario. Descartado: lo que llega del navegador no es
  confiable y el servidor ya puede calcularlo.

## R11. Fuera del código

- Lighthouse móvil de `/planes` (Principio VI) sigue pendiente desde la spec 010 (T037). Se mide en
  la vista previa de Vercel de la rama, **antes del merge**: el flujo de la constitución pide
  verificar los Principios V y VI de cada página afectada antes de mergear, y el push a `main`
  despliega a producción.
- Ningún cambio toca rutas de servidor, variables de entorno, dependencias ni medición.
