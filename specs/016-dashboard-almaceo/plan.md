# Implementation Plan: Abrir el dashboard en almaceo.cl/dashboard

**Branch**: `016-dashboard-almaceo` | **Date**: 2026-12-16 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/016-dashboard-almaceo/spec.md`

## Summary

El sitio reenvía `/dashboard`, `/dashboard/*` y `/dashboard-static/*` al dashboard con
tres reglas `rewrites().beforeFiles` en `next.config.ts` (patrón Multi-Zones de Next 16.4.5). El origen
del dashboard se define una sola vez, en `URLS.dashboardOrigin` (`src/content/site.ts`), con una variable
solo para pruebas que lo apunta a un simulador. `URLS.webAppLogin` pasa a ser `${URLS.site}/dashboard`, así
que todos los enlaces de ingreso cambian sin tocar componentes ni copy. Un test nuevo (`dashboard.spec.ts`)
cubre SC-001…SC-006 con el simulador de la 014 extendido con un eco: encendido en el build :3101 y apagado
en el :3100. `traceability.spec.ts` suma la 016 y exige el número de spec en los títulos de 015 y 016.

## Technical Context

**Language/Version**: TypeScript 5 (strict), Next.js 16.4.5 App Router, React 19.3

**Primary Dependencies**: ninguna nueva

**Storage**: N/A

**Testing**: Playwright 1.65; builds :3100 (dashboard apagado) y :3101 (dashboard simulado en :3199)

**Target Platform**: Vercel (proyecto `storeflow-official-site`), dominio `almaceo.cl`

**Project Type**: sitio web (single project)

**Performance Goals**: sin cambio en las páginas públicas (siguen estáticas; las reglas no agregan
funciones)

**Constraints**: el host del dashboard escrito una sola vez en `src/` y nunca en el HTML; ninguna ruta fuera
de la lista cerrada llega al dashboard; los rewrites se fijan al construir

**Scale/Scope**: 2 valores en `URLS`, 3 reglas en `next.config.ts`, 1 test nuevo, 1 test ajustado, 4
archivos de apoyo de pruebas

## Constitution Check (v7.1.0)

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Evaluación |
|-----------|------------|
| I. Veracidad | ✅ No cambia ninguna afirmación. "Ingresar" sigue llevando al panel web real. |
| II. URLs en una constante | ✅ Origen y destino viven en `URLS`; ningún componente cambia. Ingresar sigue siendo utilitario y secundario. |
| III. Contenido separado | ✅ Sin copy nuevo; los textos de ingreso no cambian. |
| IV. Simplicidad | ✅ Reenvío autorizado por la enmienda 7.1.0, solo las rutas de la lista. Sin login, sin lectura de sesión, sin datos del panel, sin código compartido. Sin `proxy.ts` ni rutas de servidor nuevas (R1). Sin dependencias. La variable `E2E_DASHBOARD_ORIGIN` la pide SC-002/003/006 (R5). |
| V. Mobile-first / a11y | ✅ Sin cambios de UI; SC-005 fija nombre accesible y pestaña nueva. |
| VI. Performance | ✅ Las páginas públicas siguen estáticas; SC-006 prueba que no dependen del panel. Sin Lighthouse nuevo: no cambia ningún recurso (tasks T024). |
| VII. Idioma | ✅ Sin copy nuevo. El panel en `/en` sigue en español (aclaración de la spec). |
| VIII. Integridad del cobro | ✅ No se toca el cobro. `/api/checkout` y `/api/fintoc/*` no calzan con ninguna regla (SC-003 prueba `/api/contact`). |
| Restricciones técnicas | ✅ `rewrites` verificado contra la doc instalada de Next 16.4.5 y su comparador de rutas (R2, R3). Sin flags experimentales nuevos (R3). Independencia del dashboard: no se comparte código ni dependencias; solo se reenvían las rutas del Principio IV. |

**Post-diseño**: sin cambios; todos los gates siguen en ✅.

## Project Structure

### Documentation (this feature)

```text
specs/016-dashboard-almaceo/
├── spec.md
├── plan.md              # este archivo
├── research.md          # decisiones R1–R9
├── data-model.md        # origen, destino, enlace de ingreso, reglas
├── quickstart.md        # cómo validar (previo, local, vista previa, producción)
├── contracts/
│   └── verification.md  # qué mide cada test y cada prueba manual
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/content/site.ts                          # URLS.dashboardOrigin (+ env de prueba); webAppLogin = `${site}/dashboard`
next.config.ts                               # 3 reglas de reenvío al final de beforeFiles
tests/e2e/dashboard.spec.ts                  # nuevo: SC-001..SC-006 (016)
tests/e2e/traceability.spec.ts               # suma 016; exige "(NNN)" en 015 y 016
tests/e2e/brand-scan.spec.ts                 # excepción: host vigente del panel (commit 83a32ba)
tests/e2e/support/billing-mock-server.mjs    # eco y log de /dashboard*
tests/e2e/support/billing-mocks.ts           # E2E_DASHBOARD_ORIGIN en BILLING_ENV
tests/e2e/support/billing-fixtures.json      # puerto del dashboard apagado (3197)
playwright.config.ts                         # env E2E_DASHBOARD_ORIGIN del build :3100
```

Sin cambios: componentes (`Navbar`, `Footer`, `Hero`, `DownloadPage`, `Button`), `inicio.ts`,
`descargar.ts`, `vercel.json`, `sitemap.ts`, `robots.ts`, `footer.spec.ts`, `domain.spec.ts`.

**Structure Decision**: proyecto único existente; el cambio se concentra en la constante de URLs y en la
configuración de Next.

## Fuera del repo (orden del corte)

1. Confirmar que el paso 1 de la spec hermana está publicado (quickstart, paso 0) y sus dependencias de
   research R8.
2. Merge y deploy a producción.
3. SC-007 en producción (español e inglés).
4. Actualizar la memoria del proyecto (Ingresar → `almaceo.cl/dashboard`).

## Complexity Tracking

Sin violaciones. Dos desviaciones de casos borde de la spec, no de FR ni SC, que se corrigen en la spec:

| Caso borde | Comportamiento real | Por qué no se evita |
|---|---|---|
| `/Dashboard` no se reenvía | Se reenvía (R3) | Evitarlo exige `experimental.caseSensitiveRoutes`, flag no permitido y que afecta todo el sitio |
| `/dashboard/`: normaliza el dashboard | El sitio responde 308 a `/dashboard` y luego reenvía (R4) | Es el comportamiento por defecto de Next; cambiarlo afecta todas las páginas |
