# Contrato de verificación — 013

Los títulos de test empiezan con el ID del SC (`test("SC-002 …")`). `traceability.spec.ts` suma la
spec 013 a las que valida (010, 011, 012), y en la spec se marcan con `*(auto)*` SC-001 a SC-010.

| SC | Test | Qué mide |
|----|------|----------|
| SC-001 | `planes.spec.ts` (`SC-001 SC-004 SC-010`) | `node specs/013-planes-fundador/planes-check.mjs` sale con código 0 (invariantes C1–C15 de [content.md](content.md)) |
| SC-002 | `planes.spec.ts` | `/planes` y `/en/plans`, mensual y anual: "$11.990/mes IVA incluido", "$21.990/mes IVA incluido", "$119.900/año IVA incluido", "$219.900/año IVA incluido" (y en inglés con "/month", "/year" y "VAT included"). En `body.innerText` y en `meta[name=description]` no aparecen "+ IVA", "+ VAT", "referenciales" ni "Reference prices". Con `javaScriptEnabled: false`, el HTML de `/planes` trae "$11.990/mes IVA incluido" y "$21.990/mes IVA incluido" |
| SC-003 | `planes.spec.ts` | En la tarjeta Standard (`article` con el `h3` "Standard"), en mensual y anual y en ambos idiomas: la insignia `founder.badge` y la línea `founder.line` están visibles. El `innerText` de esa tarjeta (no el de toda la página, porque "quedan" aparece en otros textos del sitio) no coincide con `/quedan\|restantes\|cupos\|spots left\|remaining/i` |
| SC-004 | `planes.spec.ts` (mismo test que SC-001) | Invariante C9 del verificador |
| SC-005 | `planes.spec.ts` | En `/planes` y `/en/plans`, `body.innerText` no contiene "14 días" ni "14 days" |
| SC-006 | `planes.spec.ts` | En Standard y Premium, el elemento con "Todo lo de …" / "Everything in …" no tiene un `li` como ancestro, y su `font-weight` calculado es mayor que el del primer `li` de la lista |
| SC-007 | `planes.spec.ts` (dos tests: `SC-007 resumen del diálogo…` y `SC-007 correo al owner`) | Navegador: anual, "Quiero el plan Standard", correo válido, `/api/plan-intent` simulado con `page.route`; el resumen del diálogo contiene "$119.900/año IVA incluido". Sin navegador: `buildIntentEmail` (importado de `@/lib/planes`) con standard/annual produce la línea "Precio mostrado: $119.900/año IVA incluido" y la línea "Oferta Fundador: sí"; con premium no aparece "Oferta Fundador"; con `founder = false` puesto en el Standard de `plans` dentro del test (y restaurado en `finally`) tampoco (FR-021, research R12) |
| SC-008 | `planes.spec.ts` | A 360 px: el rectángulo de la insignia Fundador no se cruza con el del `h3` de Standard. axe (`wcag2a`, `wcag2aa`) sobre `#planes`, temas claro y oscuro, sin violaciones (o sin violaciones nuevas respecto de la línea base de `main`, research R10). El desplazamiento horizontal ya lo mide `responsive.spec.ts` (SC-003 de la 010) |
| SC-009 | `planes.spec.ts` | `/preguntas-frecuentes` y `/en/faq`: el bloque de la pregunta de precio no contiene "vienen pronto", "coming soon", "referenciales" ni "reference", y contiene un enlace a `/planes` o `/en/plans` |
| SC-010 | `planes.spec.ts` (`SC-001 SC-004 SC-010` y `SC-010 se mantiene lo de FR-018…`) + suite completa | `webServer` corre `npm run build` (debe terminar limpio). `npm run test:e2e` pasa completo, incluidas las pruebas de las specs 010–012. En `/planes` y `/en/plans`: el enlace "Empezar gratis" tiene `href === URLS.googlePlay`; el botón de Premium abre el diálogo; la opción Anual contiene `annualSaving`; cada tarjeta muestra su límite de bodegas (1, hasta 3, ilimitadas) |

Manuales (van en [quickstart.md](../quickstart.md)): SC-011 (el owner aprueba el copy en es y en),
SC-012 (la línea Fundador se ve destacada y las insignias se leen bien en escritorio y celular) y
Lighthouse móvil de `/planes` en la vista previa de la rama, antes del merge (Principio VI).
