# Tasks — 011 Rebrand a Almacea

## Fase 1: Verificadores (primero)

- [x] T001 [SC-001..005, SC-007] `tests/e2e/brand.spec.ts`: recorrido del sitemap + 404 + wordmark
- [x] T002 [SC-006] `tests/e2e/brand-scan.spec.ts`: escaneo de código con lista de excepciones
- [x] T003 `tests/e2e/traceability.spec.ts`: validar las specs 010 y 011; aceptar títulos con varios SC

## Fase 2: US1 + US2 — nombre, metadata y wordmark (P1)

- [x] T004 [FR-004] `src/content/site.ts`: `BRAND_NAME` y wordmark ALMA/CEA
- [x] T005 [FR-001, FR-002] `src/lib/metadata.ts`, `src/lib/og.tsx`, `src/app/global-not-found.tsx` leen `BRAND_NAME`
- [x] T006 [FR-003] Copy es/en en `src/content/*.ts` → "Almacea"
- [x] T007 [FR-006] Comentarios, `theme.ts` (`almacea-theme`), `public/brand/almacea-icon.svg`, `package.json`, `README.md`

## Fase 3: US3 — contactos (P2)

- [x] T008 [FR-005] Mensajes de WhatsApp en `site.ts` y `contacto.ts`; regenerar `public/contact/whatsapp-{es,en}.svg`
- [x] T009 [FR-006] `FROM` de `/api/contact` y `/api/plan-intent` ← `BRAND_NAME`

## Fase 4: Gobierno y validación

- [x] T010 Constitución 5.0.0 → 5.0.1 (PATCH, nombre del producto)
- [x] T011 `npm run lint`, `npm run build`, `npm run test:e2e` en verde
- [X] T012 Manuales: SC-008 (QR), SC-009 (OG tras el deploy), SC-010 (Lighthouse SEO), SC-011 (correo)
  - _Revisión 2026-12-12 (Claude):_ SC-008 QR: contenido verificado (idénticos al comando documentado). SC-009 OG: `og:image` 1200×630 con ALMACEO en `/` y `/planes`. SC-010: SEO 100 en todas las páginas. Falta SC-011 (correo real) y escanear los QR con un celular.
  - _Cierre 2026-12-12 (Claude):_ SC-008: QR leído por software (jsQR) desde la página real `almaceo.cl/contacto` a 1440 y 768 px, en claro y oscuro: los 4 abren `wa.me/56957596588?text=Hola%2C%20quiero%20saber%20m%C3%A1s%20de%20Almaceo`; en celular el QR se oculta y queda el botón directo. SC-011: remitente "Almaceo sitio" <onboarding@resend.dev> en los correos reales del 2026-12-12 (20:53 y 20:57), revisado en la casilla de destino.
