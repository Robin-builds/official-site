# Implementation Plan: Corte de dominio a almaceo.cl

**Branch**: `015-dominio-almaceo` | **Date**: 2026-12-11 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/015-dominio-almaceo/spec.md`

## Summary

Cambiar la dirección canónica del sitio a `https://almaceo.cl`. Hoy `URLS.site` es un literal con el
dominio `vercel.app`; pasa a leerse de `NEXT_PUBLIC_SITE_URL`, validada por una función pura, con
`https://almaceo.cl` como único respaldo escrito en el código. Metadata, sitemap y robots ya leen
`URLS.site` y no cambian. `vercel.json` suma una regla 308 limitada al host exacto viejo, que conserva ruta
y query, y no toca previews ni `almaceo.cl`. Un test nuevo (`domain.spec.ts`) fija el nuevo valor base
(reemplaza el literal de SC-007 de la 012), escanea `vercel.app` (2 excepciones) y valida la regla. El corte
en producción es cargar la variable en Vercel y desplegar. Search Console queda como paso manual.

## Technical Context

**Language/Version**: TypeScript 5 (strict), Next.js 16.4.5 App Router, React 19.3

**Primary Dependencies**: ninguna nueva

**Storage**: N/A

**Testing**: Playwright 1.65 contra `next build && next start` en :3100 (config existente, sin cambios)

**Target Platform**: Vercel (proyecto `storeflow-official-site`), dominio `almaceo.cl`

**Project Type**: sitio web (single project)

**Performance Goals**: sin cambio; Lighthouse SEO de Inicio y Planes no baja (SC-010)

**Constraints**: ninguna URL absoluta del sitio escrita en el código salvo el respaldo, la regla de
`vercel.json` y los valores esperados de los tests; la variable se fija en el build (R2)

**Scale/Scope**: 1 constante (`URLS.site`), 1 función nueva, 1 regla en `vercel.json`, 1 test nuevo, 3 tests
ajustados, README

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Evaluación |
|-----------|------------|
| I. Veracidad | ✅ No cambia ninguna afirmación del sitio. |
| II. URLs en una constante | ✅ La dirección sigue en `URLS` (`src/content/site.ts`); solo cambia de dónde sale su valor. El CTA a Play no cambia. |
| III. Contenido separado | ✅ Respaldo y lectura de la variable viven en `src/content/site.ts`; ningún componente cambia. |
| IV. Simplicidad | ✅ Sin dependencias. Una función de 10 líneas que exige FR-004. Se descarta migrar a `vercel.ts` (R4). Las rutas de servidor existentes no cambian. |
| V. Mobile-first / a11y | ✅ Sin cambios de UI. |
| VI. Performance | ✅ Sin cambios de recursos; SC-010 lo mide. |
| VII. Idioma | ✅ Sin copy nuevo. |
| VIII. Integridad del cobro | ✅ No aplica: el cobro (014) no existe aún en el código. La regla 308 conserva método y cuerpo si algún día se llama a una ruta de servidor por el host viejo. |
| Restricciones técnicas | ✅ APIs verificadas contra lo instalado: inyección de `NEXT_PUBLIC_*` (docs de Next 16.4.5) y `redirects`/`has` de `vercel.json` (docs de Vercel). La constitución no nombra el dominio del sitio, así que no requiere enmienda. hreflang (`es-CL`, `x-default`) se conserva. |

**Post-diseño**: sin cambios; todos los gates siguen en ✅.

## Project Structure

### Documentation (this feature)

```text
specs/015-dominio-almaceo/
├── spec.md
├── plan.md              # este archivo
├── research.md          # decisiones R1–R8
├── data-model.md        # dirección del sitio, regla, excepciones
├── quickstart.md        # cómo validar (local, preview, producción, Search Console)
├── contracts/
│   └── verification.md  # qué mide cada test y cada curl
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/content/site.ts               # resolveSiteUrl() + respaldo; URLS.site = resolveSiteUrl(env)
vercel.json                       # redirects: host viejo exacto → https://almaceo.cl/:path*, 308
tests/e2e/domain.spec.ts          # nuevo: SC-001..SC-005 (015) + forma de la regla
tests/e2e/brand.spec.ts           # SC-007 (012) sin el literal BASE_SITE
tests/e2e/brand-scan.spec.ts      # sin la excepción del host viejo
tests/e2e/traceability.spec.ts    # suma la spec 015
README.md                         # dirección del sitio + variable + redeploy
```

Sin cambios: `src/lib/metadata.ts`, `src/app/sitemap.ts`, `src/app/robots.ts`, `next.config.ts`,
`playwright.config.ts`.

**Structure Decision**: proyecto único existente; el cambio se concentra en la constante de URLs y en la
configuración de despliegue.

## Fuera del repo (orden del corte)

1. Merge de la rama (el respaldo ya produce `almaceo.cl`, así que el deploy queda correcto aunque la
   variable aún no esté).
2. Cargar `NEXT_PUBLIC_SITE_URL=https://almaceo.cl` en Production y redeploy (deja la fuente explícita).
3. curl de SC-006…SC-009, Lighthouse (SC-010), Search Console (SC-011), Umami si filtra por dominio.
4. Actualizar la memoria del proyecto (hosting: dirección `almaceo.cl`).

## Complexity Tracking

Sin violaciones.
