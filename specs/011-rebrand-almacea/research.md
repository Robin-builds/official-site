# Research — 011 Rebrand a Almacea

## R1. Fuente única del nombre

- **Decision**: `export const BRAND_NAME = "Almacea"` en `src/content/site.ts`. Lo usan
  `brand.wordmark.accessibleName`, `SITE_NAME` (metadata), el alt de la imagen OG, el título de la 404 y
  el `FROM` de las rutas de correo. El copy de cada página escribe "Almacea" literal.
- **Rationale**: el código que arma el nombre (metadata, OG, 404, correo) hoy repite la cadena en cinco
  lugares. El copy es prosa y se lee mejor literal. El escaneo SC-006 impide que vuelva la grafía vieja.
- **Alternatives**: interpolar `BRAND_NAME` en todo el copy. Se descarta porque ensucia ~100 cadenas de
  prosa y no agrega protección que el escaneo no dé.

## R2. Wordmark

- **Decision**: `{ first: "ALMA", second: "CEA", accessibleName: BRAND_NAME }`. Se mantienen las clases
  `text-wordmark-store` (primera parte) y `text-brand-orange` (segunda).
- **Rationale**: decisión del owner (Aclaraciones). Renombrar el token `wordmark-store` arrastraría
  cambios de CSS sin valor, pero contiene "store" sin "flow", así que no lo detecta la expresión de la
  marca vieja.
- **Alternatives**: renombrar el token a `wordmark-first`. Es cosmético y queda fuera de alcance.

## R3. Escaneo de código (SC-006)

- **Decision**: test Playwright sin navegador (`brand-scan.spec.ts`) que recorre `src/`, `public/`,
  `tests/`, `README.md` y `package.json`. Aplica `/store ?flow|stock ?flow/i` al contenido de los
  archivos de texto y al nombre de todos los archivos. Antes de evaluar, quita del contenido las tres
  cadenas de excepción exactas. Se excluyen `node_modules`, `.next`, `test-results` y
  `playwright-report`.
- **Rationale**: corre con `npm run test:e2e`, igual que el resto, sin tocar el CI. El handoff pedía un
  `grep`; el test es equivalente y es portable a Windows. Para no detectarse a sí mismo, el test arma su
  propia expresión con `new RegExp` a partir de piezas (p. ej. `"st" + "ore ?flow"`).
- **Alternatives**: un script de npm con `grep`. Se descarta porque no es portable a Windows/PowerShell.

## R4. Recorrido de páginas (SC-001..SC-003, SC-005, SC-007)

- **Decision**: el test lee `/sitemap.xml` del servidor de prueba, reemplaza `URLS.site` por la
  `baseURL` y visita cada URL. Agrega una URL inexistente para la 404.
- **Rationale**: cubre automáticamente toda página y guía publicada, y también las que se agreguen
  después. De paso verifica SC-007: si una URL del sitemap no empieza por `URLS.site`, el reemplazo
  falla y el test lo reporta.

## R5. Códigos QR

- **Decision**: regenerarlos con el comando documentado en `src/content/contacto.ts`, cambiando el texto
  a "Almacea". La verificación es manual (SC-008, escanear).
- **Rationale**: el SVG codifica el texto en módulos, así que ningún grep lo ve. Decodificar el QR en un
  test exigiría una dependencia nueva (prohibido por el Principio IV).

## R6. Clave de tema y recurso del ícono

- **Decision**: `THEME_STORAGE_KEY = "almacea-theme"`, sin migración (Aclaraciones).
  `public/brand/storeflow-icon.svg` → `almacea-icon.svg`. Nada del sitio lo referencia por URL; solo un
  comentario en `BrandIcon.tsx`.
- **Rationale**: el costo es perder una vez la preferencia de tema guardada. Mantener la clave vieja
  exigiría una excepción permanente al escaneo.
