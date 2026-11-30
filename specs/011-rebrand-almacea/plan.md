# Implementation Plan: Rebrand del sitio oficial a Almacea

**Branch**: `011-rebrand-almacea` | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/011-rebrand-almacea/spec.md`

## Summary

Reemplazar "StoreFlow"/"StockFlow" por "Almacea" en todo el sitio: copy (es/en), metadata, imagen para
compartir, wordmark (ALMA cian + CEA naranja), mensajes de WhatsApp y sus QR, remitente de correo,
comentarios, clave de tema, nombre del recurso del ícono, README, `package.json` y constitución. El
nombre de marca pasa a una constante única (`BRAND_NAME` en `src/content/site.ts`) que leen la metadata,
la imagen para compartir, la 404 y las rutas de correo. Un escaneo de código y una suite e2e que recorre
el `sitemap.xml` impiden que la marca vieja vuelva. El dominio no cambia (spec aparte).

## Technical Context

**Language/Version**: TypeScript 5 (strict), Next.js 16.4.5 App Router, React 19.3
**Primary Dependencies**: Tailwind 4, `next/og` (imagen para compartir). Sin dependencias nuevas.
**Storage**: N/A (localStorage solo para el tema: la clave cambia a `almacea-theme`)
**Testing**: Playwright 1.65 contra `next build && next start` en :3100 (config existente)
**Target Platform**: Vercel, sitio estático + 2 rutas de correo
**Project Type**: sitio web (single project)
**Performance Goals**: sin cambio. Lighthouse SEO no baja respecto de la spec 010 (SC-010)
**Constraints**: los identificadores externos inmutables (`cl.storeflow.app`, `stockflow-web-eight.vercel.app`,
`storeflow-official-site.vercel.app`) se conservan y quedan en la lista de excepciones del escaneo
**Scale/Scope**: ~125 apariciones en 25 archivos, 2 SVG de QR por regenerar

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Evaluación |
|-----------|------------|
| I. Veracidad | ✅ Solo cambia el nombre. Ninguna afirmación nueva sobre la app. Desfase con la ficha de Play aceptado por el owner (spec, Aclaraciones). |
| II. Una conversión / URLs en una constante | ✅ Las URL siguen en `URLS` (`src/content/site.ts`). Los CTA no cambian, solo su texto. |
| III. Contenido separado | ✅ El nombre vive en `src/content/site.ts` (`BRAND_NAME` + `brand.wordmark`). El copy se edita en `src/content/*`. |
| IV. Simplicidad | ✅ Sin dependencias nuevas. Los QR se regeneran con el mismo comando `npx qrcode@1.5.4` ya documentado en `contacto.ts`, que no queda como dependencia. |
| V. Mobile-first / a11y | ✅ "ALMACEA" (7 letras) es más angosto que "STOREFLOW" (9); el corte del logo bajo 400px no cambia. El nombre accesible pasa a "Almacea". |
| VI. Performance | ✅ Sin cambio de recursos. SC-010 lo mide. |
| VII. Idioma | ✅ El nombre propio es igual en ambos idiomas. El resto del copy no se toca. |
| Restricciones técnicas | ⚠️ La constitución nombra el producto "StoreFlow". Se enmienda (PATCH 5.0.0 → 5.0.1): cambia el nombre del producto y la regla de veracidad no varía. Los nombres de repo y proyecto Vercel (`storeflow-official-site`) se conservan porque son identificadores reales. |

**Post-diseño**: sin cambios; todos los gates siguen en ✅.

## Project Structure

### Documentation (this feature)

```text
specs/011-rebrand-almacea/
├── spec.md
├── plan.md              # este archivo
├── research.md          # decisiones R1–R6
├── data-model.md        # entidad Marca y lista de excepciones
├── quickstart.md        # cómo validar
├── contracts/
│   └── verification.md  # qué mide cada test y la lista de excepciones
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/content/site.ts            # BRAND_NAME, brand.wordmark (ALMA/CEA), copy común, WhatsApp
src/content/*.ts               # copy por página (inicio, descargar, contacto, preguntas…)
src/lib/metadata.ts            # SITE_NAME ← BRAND_NAME
src/lib/og.tsx                 # alt de la imagen ← BRAND_NAME
src/app/global-not-found.tsx   # título de la 404 ← BRAND_NAME
src/app/api/{contact,plan-intent}/route.ts  # FROM "Almacea sitio"
src/components/ui/{Logo,BrandIcon,theme}.ts(x)
public/brand/almacea-icon.svg  # renombrado desde storeflow-icon.svg
public/contact/whatsapp-{es,en}.svg  # QR regenerados
tests/e2e/brand.spec.ts        # SC-001..SC-005, SC-007 (nuevo)
tests/e2e/brand-scan.spec.ts   # SC-006 (nuevo, sin navegador)
tests/e2e/traceability.spec.ts # pasa a validar specs 010 y 011
README.md, package.json, .specify/memory/constitution.md
```

**Structure Decision**: proyecto único existente. No se crean carpetas nuevas.

## Complexity Tracking

Sin violaciones que justificar.
