# Contrato de verificación — 012

Expresión de marca vieja: `/almacea|store ?flow|stock ?flow/i`. Excepciones y valores base: ver
[data-model.md](../data-model.md). Los tests son los de la 011, adaptados; no hay archivos nuevos.

| SC | Test | Qué mide |
|----|------|----------|
| SC-001 | `brand.spec.ts` | Para cada URL del sitemap y para una URL inexistente: `document.title` contiene "Almaceo" y no la marca vieja |
| SC-002 | `brand.spec.ts` | `og:site_name` === "Almaceo"; `og:title`, `twitter:title` y `og:image:alt` contienen "Almaceo"; esos tres y `meta[name=description]` no contienen la marca vieja |
| SC-003 | `brand.spec.ts` | `body.innerText`, todos los `[alt]` y todos los `[aria-label]` sin la marca vieja |
| SC-004 | `brand.spec.ts` | En `header` y `footer`, temas claro y oscuro: el wordmark une "ALMACEO"; "ALMA" tiene el color de la primera parte y "CEO" el naranja; el `.sr-only` del logo es "Almaceo" |
| SC-005 | `brand.spec.ts` | Cada `a[href*="wa.me"]` decodificado contiene "Almaceo" y no la marca vieja |
| SC-006 | `brand-scan.spec.ts` | Escaneo de `src/`, `public/`, `tests/`, `README.md`, `package.json` (contenido y nombres de archivo) sin coincidencias fuera de las excepciones |
| SC-007 | `brand.spec.ts` | `URLS.site` es el valor base; toda `<loc>` del sitemap, la línea `Sitemap:` de robots.txt y cada `link[rel=canonical]` empiezan por él |
| SC-008 | `brand.spec.ts` | `URLS.googlePlay` es el valor base; en cada página, todo `a[href*="play.google.com"]` tiene ese `href` exacto y un texto visible sin la marca vieja |
| SC-012 | `brand.spec.ts` | En cada página, cada `script[type="application/ld+json"]` parsea y, si declara `name`, es "Almaceo" (hoy no hay ninguno) |

Los títulos de test empiezan con el ID del SC (`test("SC-001 …")`). `traceability.spec.ts` valida las
specs 010, 011 y 012, que encuentra por prefijo en `specs/` (research R4).

Manuales: SC-009 (escanear QR), SC-010 (validador OG tras el deploy), SC-011 (correo de prueba tras el
deploy), SC-013 (Lighthouse SEO).
