# Implementation Plan: Rebrand del sitio oficial a Almaceo

**Branch**: `012-rebrand-almaceo` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/012-rebrand-almaceo/spec.md`

## Summary

Reemplazar "Almacea" por "Almaceo" en todo el sitio. Eso cubre el copy (es/en), la metadata, la
imagen para compartir y el wordmark (ALMA cian + CEO naranja). También los mensajes de WhatsApp y sus
QR, el remitente de correo, los comentarios, la clave de tema, el nombre del recurso del ícono, el
README, el `package.json` y la constitución. La spec 011 dejó el nombre en una constante única
(`BRAND_NAME`), y la metadata, la imagen para compartir, la 404 y el correo ya la leen. Por eso el
cambio de código está en la constante, el wordmark y el copy literal. Los tests de marca de la 011 se
reutilizan: la expresión de marca vieja suma "almacea", y se agregan tres comprobaciones que la 011 no
tenía: la dirección exacta de Play, el dominio exacto y los datos estructurados. El dominio no cambia.

## Technical Context

**Language/Version**: TypeScript 5 (strict), Next.js 16.4.5 App Router, React 19.3
**Primary Dependencies**: Tailwind 4, `next/og` (imagen para compartir). Sin dependencias nuevas.
**Storage**: N/A (localStorage solo para el tema: la clave cambia a `almaceo-theme`)
**Testing**: Playwright 1.65 contra `next build && next start` en :3100 (config existente)
**Target Platform**: Vercel, sitio estático + 2 rutas de correo
**Project Type**: sitio web (single project)
**Performance Goals**: sin cambio. Lighthouse SEO de Inicio y Planes no baja (SC-013)
**Constraints**: se conservan las tres excepciones de la 011 (`cl.storeflow.app`,
`stockflow-web-eight.vercel.app`, `storeflow-official-site.vercel.app`); no se agrega ninguna para
"Almacea". Las rutas a `specs/011-rebrand-almacea/` que nombran los tests se arman por partes (R4).
**Scale/Scope**: ~120 apariciones de "Almacea" en 20 archivos de `src/` y `public/`, más tests,
README, `package.json` y constitución; 2 SVG de QR por regenerar

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Evaluación |
|-----------|------------|
| I. Veracidad | ✅ Solo cambia el nombre. Ninguna afirmación nueva sobre la app. Desfase con la ficha de Play aceptado por el owner (spec, Aclaraciones). |
| II. Una conversión / URLs en una constante | ✅ Las URL siguen en `URLS` (`src/content/site.ts`) y la de Play no cambia (FR-006). Los CTA conservan destino y texto ("Pruébala gratis"). |
| III. Contenido separado | ✅ El nombre vive en `src/content/site.ts` (`BRAND_NAME` + `brand.wordmark`). El copy se edita en `src/content/*`. |
| IV. Simplicidad | ✅ Sin dependencias nuevas. Los QR se regeneran con el mismo `npx qrcode@1.5.4` documentado en `contacto.ts`, que no queda como dependencia (se pide confirmación antes de correrlo, según el flujo de desarrollo). |
| V. Mobile-first / a11y | ✅ "ALMACEO" tiene las mismas 7 letras que "ALMACEA"; el ancho no cambia y el corte del logo bajo 400 px se mantiene. El nombre accesible pasa a "Almaceo". |
| VI. Performance | ✅ Sin cambio de recursos. SC-013 lo mide. |
| VII. Idioma | ✅ El nombre propio es igual en ambos idiomas. El resto del copy no se toca. |
| Restricciones técnicas | ⚠️ La constitución nombra el producto "Almacea" en el título y en el Principio II. Se enmienda con un PATCH (5.0.1 → 5.0.2) sin cambio de significado, igual que en la 011. Los nombres de repo y proyecto Vercel se conservan. |

**Post-diseño**: sin cambios; todos los gates siguen en ✅.

## Project Structure

### Documentation (this feature)

```text
specs/012-rebrand-almaceo/
├── spec.md
├── plan.md              # este archivo
├── research.md          # decisiones R1–R7
├── data-model.md        # Marca, marca vieja, excepciones y valores base
├── quickstart.md        # cómo validar
├── contracts/
│   └── verification.md  # qué mide cada test
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/content/site.ts            # BRAND_NAME "Almaceo", wordmark ALMA/CEO, mensajes WhatsApp, copy común
src/content/*.ts               # copy por página (inicio, descargar, contacto, preguntas, ayuda…)
src/components/ui/theme.ts     # THEME_STORAGE_KEY "almaceo-theme"
src/components/ui/{Logo,BrandIcon}.tsx, src/components/sections/*.tsx  # comentarios
src/app/api/{contact,plan-intent}/route.ts  # comentarios (FROM ya lee BRAND_NAME)
public/brand/almaceo-icon.svg  # renombrado desde almacea-icon.svg
public/contact/whatsapp-{es,en}.svg  # QR regenerados
tests/e2e/brand.spec.ts        # SC-001..SC-005, SC-007, SC-008, SC-012
tests/e2e/brand-scan.spec.ts   # SC-006 (expresión suma "almacea")
tests/e2e/traceability.spec.ts # pasa a validar specs 010, 011 y 012
README.md, package.json, .specify/memory/constitution.md
```

**Structure Decision**: proyecto único existente. No se crean carpetas ni archivos de test nuevos.

## Complexity Tracking

Sin violaciones que justificar.
