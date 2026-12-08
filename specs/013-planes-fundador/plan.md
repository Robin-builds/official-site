# Implementation Plan: Planes con precios finales, Fundador y 30 días de Standard

**Branch**: `013-planes-fundador` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/013-planes-fundador/spec.md`

## Summary

La página Planes deja de presentar precios provisorios y pasa a mostrar los precios finales con IVA
incluido: Standard $11.990/mes y Premium $21.990/mes. Además:

- Comunica la oferta Fundador en la tarjeta Standard, y el correo al owner indica cuándo aplica.
- Free dice que los productos son ilimitados y que los primeros 30 días incluyen Standard.
- Premium tiene un diferencial claro frente a Standard.
- Desaparecen el aviso referencial y el bloque de prueba de 14 días.

**Enfoque técnico**: casi todo es contenido en `src/content/planes.ts`, más dos textos en
`preguntas.ts` y `site.ts`. Hay dos cambios de presentación en `PlanCard`: la fila de insignias
dentro del flujo con la línea Fundador, y "Todo lo de …" como encabezado fuera del `ul`. La oferta
Fundador depende de una sola bandera (`founder` en el plan Standard) y se lee solo a través de
`founderOffer()`. El verificador de contenido pasa de la spec 009 a la 013, y se agrega la primera
suite e2e de Planes. Detalle en [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 5 (strict); Node ≥ 22.18 para el verificador

**Primary Dependencies**: Next.js 16.4.5 (App Router), React 19.3, Tailwind CSS 4. No se agregan
dependencias.

**Storage**: N/A (contenido en módulos de `src/content/`)

**Testing**: Playwright 1.65 + @axe-core/playwright (suite e2e contra `next build && next start` en
el puerto 3100); verificador `planes-check.mjs` con Node

**Target Platform**: sitio estático en Vercel. Navegadores móviles y de escritorio, desde 360 px.

**Project Type**: sitio web (Next.js, un solo proyecto)

**Performance Goals**: Lighthouse móvil en `/planes`: Performance ≥ 90, Accessibility ≥ 95, SEO ≥ 95
(Principio VI)

**Constraints**:
- Sin JavaScript nuevo en el cliente: `PlanCard` sigue sin estado y `PlansGrid` sigue siendo el
  único componente de cliente.
- Sin desplazamiento horizontal a 360 px.
- Contraste AA en los dos temas.

**Scale/Scope**:
- Contenido: 1 página en 2 idiomas (`/planes`, `/en/plans`), 1 respuesta de la FAQ y 1
  descripción de página.
- Archivos: 3 de contenido, 2 componentes, 2 libs, 1 verificador y 2 archivos de test.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Constitución 6.0.0 (enmienda que exige la spec, ya aplicada sin commitear).

| Principio | Cómo lo cumple este plan | Estado |
|---|---|---|
| I. Veracidad | "Productos ilimitados" no está en la guía rápida: el owner lo confirmó contra la app publicada (Clarifications 2026-12-08). Los montos son los que el owner cobra hoy, con IVA incluido y dicho junto al precio (S-1). Fundador es un compromiso vigente y se apaga con una bandera (S-3, FR-011). "Varias empresas" sigue como Próximamente. "Recibe primero las novedades" es una política comercial, no una función de la app (S-4). La FAQ y la descripción de la página no muestran montos. El inglés no dice más que el español (verificador C12, SC-011) | ✅ |
| II. Una conversión por página | No cambian los botones, su jerarquía (Standard primario) ni su destino (FR-018) | ✅ |
| III. Contenido separado | Todos los textos nuevos van en `src/content/` (`planes.ts`, `preguntas.ts`, `site.ts`), en es y en, con el tipo `Localized` que hace fallar el build si falta uno. `PlanCard` no agrega strings | ✅ |
| IV. Simplicidad | Sin rutas, dependencias, variables de entorno ni medición nuevas. Se agrega una sola función (`founderOffer`), que pide FR-011/SC-004. No se crea un componente de insignia: se usa en un solo lugar | ✅ |
| V. Mobile-first y accesible | Las insignias van dentro del flujo para que a 360 px no tapen el nombre (R3). Texto naranja con `--accent-text`, que ya cumple AA en los dos temas. axe sobre `#planes` (SC-008). Sin JS: los precios mensuales y Fundador se renderizan en el servidor | ✅ |
| VI. Performance | Sin imágenes ni JS nuevos. Lighthouse se mide en la vista previa de la rama, antes del merge (quickstart §4, T039) | ✅ |
| VII. Idioma | Tuteo ("Recibe", "Puedes"); el inglés en segunda persona; sin jerga. El owner revisa el inglés (SC-011) | ✅ |
| Restricciones técnicas | La sintaxis `bg-accent/10` se verificó contra Tailwind v4 (Context7). La metadata por página se mantiene; solo cambia el texto de la descripción | ✅ |

**Post-diseño (después de la Fase 1)**: sin cambios. El diseño no agrega rutas, dependencias,
componentes de cliente ni tokens. ✅

## Project Structure

### Documentation (this feature)

```text
specs/013-planes-fundador/
├── spec.md
├── plan.md              # este archivo
├── research.md          # Fase 0
├── data-model.md        # Fase 1
├── quickstart.md        # Fase 1
├── contracts/
│   ├── content.md       # invariantes del contenido de Planes
│   └── verification.md  # SC → test
├── planes-check.mjs     # movido desde specs/009-planes-pricing/ y adaptado (R9)
├── checklists/
│   └── requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── content/
│   ├── planes.ts            # precios, price.tax, founder, ítems Free/Premium; sin referenceNote ni trial
│   ├── preguntas.ts         # respuesta de la FAQ Precio (es/en)
│   └── site.ts              # descripción de la página plans (es/en)
├── lib/
│   ├── pricing.ts           # + founderOffer(); comentarios "con IVA"
│   └── planes.ts            # buildIntentEmail: + línea "Oferta Fundador: sí" (FR-021, R12)
└── components/
    ├── pages/PlansPage.tsx  # sin aviso referencial ni bloque de 14 días
    └── sections/PlanCard.tsx  # fila de insignias en flujo, línea Fundador, encabezado "Todo lo de …"

tests/e2e/
├── planes.spec.ts           # nuevo: SC-001 a SC-010
└── traceability.spec.ts     # + "013" en SPEC_NUMBERS
```

`priceLabel`, `PlansGrid.tsx`, `PlanIntentDialog.tsx` y `/api/plan-intent` **no cambian**: el texto
de precio nuevo les llega desde `price.tax`, y la línea Fundador del correo la arma
`buildIntentEmail`, que la ruta ya llama.

**Structure Decision**: proyecto único de Next.js. Se mantiene la estructura existente; el único
archivo nuevo de código es `tests/e2e/planes.spec.ts`.

## Orden de implementación sugerido

1. Línea base de axe sobre `main` (quickstart §0).
2. Contenido (`planes.ts`, `preguntas.ts`, `site.ts`) y `founderOffer` en `pricing.ts`. El build
   marcará cada uso de `referenceNote` y `trial` que quede.
3. `PlansPage` y `PlanCard`.
4. Mover y adaptar el verificador; correrlo.
5. `planes.spec.ts`, marcas `*(auto)*` en SC-001 a SC-010 de la spec, y "013" en la trazabilidad.
6. Suite completa y revisión manual (quickstart §2–§3).
7. Push de la rama, Lighthouse y formulario real en la vista previa (quickstart §4); después, el merge.

Commits sugeridos (Conventional Commits): `docs:` (plan y artefactos), `content:` (textos y
precios), `feat:` (Fundador y presentación de la tarjeta), `test:` (verificador y e2e).

## Complexity Tracking

Sin violaciones de la constitución que justificar.
