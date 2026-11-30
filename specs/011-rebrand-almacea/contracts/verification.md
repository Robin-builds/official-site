# Contrato de verificación — 011

Expresión de marca vieja: `/store ?flow|stock ?flow/i`. Excepciones: ver [data-model.md](../data-model.md).

| SC | Test | Qué mide |
|----|------|----------|
| SC-001 | `brand.spec.ts` | Para cada URL del sitemap y para una URL inexistente: `document.title` contiene "Almacea" y no la expresión vieja |
| SC-002 | `brand.spec.ts` | `meta[property=og:site_name]` === "Almacea"; `og:title`, `twitter:title` y `og:image:alt` contienen "Almacea" y no la expresión vieja |
| SC-003 | `brand.spec.ts` | `body.innerText`, todos los `[alt]` y todos los `[aria-label]` no cumplen la expresión vieja |
| SC-004 | `brand.spec.ts` | En `header` y `footer`: el wordmark (`[aria-hidden] > span`) une "ALMACEA"; "ALMA" tiene el color computado de la primera parte y "CEA" el naranja; el texto `.sr-only` del logo es "Almacea" |
| SC-005 | `brand.spec.ts` | Cada `a[href*="wa.me"]` decodificado contiene "Almacea" y no la expresión vieja |
| SC-006 | `brand-scan.spec.ts` | Escaneo de archivos (contenido y nombres) sin coincidencias fuera de las excepciones |
| SC-007 | `brand.spec.ts` | Toda `<loc>` del sitemap, la línea `Sitemap:` de robots.txt y cada `link[rel=canonical]` empiezan por `URLS.site` |

Los títulos de test empiezan con el ID del SC (`test("SC-001 …")`). `traceability.spec.ts` valida las
specs 010 y 011: cada FR tiene fila y cada SC `(auto)` tiene su test.

Manuales: SC-008 (escanear QR), SC-009 (validador OG tras el deploy), SC-010 (Lighthouse SEO),
SC-011 (correo de prueba tras el deploy).
