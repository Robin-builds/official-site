# Research — 012 Rebrand a Almaceo

Parte de lo que dejó la spec 011 (ver `specs/011-rebrand-almacea/research.md`): el nombre ya está en
una constante única y hay tests de marca que recorren el `sitemap.xml`. Aquí solo se decide lo que
cambia.

## R1. Fuente única del nombre

- **Decision**: `BRAND_NAME = "Almaceo"` en `src/content/site.ts`. La metadata (`SITE_NAME`), el alt de
  la imagen para compartir, el título de la 404 y el remitente de correo (`FROM`) ya lo leen, así que
  no se tocan. El copy de cada página escribe "Almaceo" literal, igual que en la 011.
- **Rationale**: mantiene la decisión R1 de la 011. El escaneo (SC-006) atrapa cualquier "Almacea"
  que quede en la prosa.
- **Alternatives**: interpolar `BRAND_NAME` en todo el copy. Se descarta por la misma razón que en la
  011: ensucia ~100 cadenas de prosa y no agrega protección.

## R2. Wordmark

- **Decision**: `{ first: "ALMA", second: "CEO", accessibleName: BRAND_NAME }`. Se mantienen las
  clases `text-wordmark-store` y `text-brand-orange`.
- **Rationale**: decisión del owner (spec, Aclaraciones). El invariante `first + second ===
  BRAND_NAME.toUpperCase()` ya lo verifica SC-004.

## R3. Expresión de marca vieja

- **Decision**: `/almacea|store ?flow|stock ?flow/i`, armada por partes en cada test (como hoy) para
  que el escaneo no detecte el propio archivo de test.
- **Rationale**: "almacea" completo no coincide con "almaceo" (difieren en la última letra), así que
  no hay falsos positivos. Tampoco hace falta `\b`: ninguna palabra del sitio contiene "almacea".
- **Alternatives**: `almace[^o]`. Se descarta: es más difícil de leer y no detecta mejor.

## R4. Referencias a la spec 011 dentro de `tests/`

- **Decision**: `traceability.spec.ts` deja de escribir las rutas de spec literales y las resuelve
  por prefijo (`010-`, `011-`, `012-`) listando `specs/`. Los comentarios de los tests que nombran
  "Almacea" se reescriben para hablar de "la marca anterior".
- **Rationale**: el nombre de la carpeta `specs/011-rebrand-almacea` es registro histórico y no se
  renombra. Pero `tests/` está dentro del escaneo, y una ruta literal sería una coincidencia. Resolver
  por prefijo evita agregar una excepción.
- **Alternatives**: agregar `011-rebrand-almacea` a la lista de excepciones. Se descarta: la spec
  dice que no se agregan excepciones para "Almacea", y abriría la puerta a dejar la palabra viva.

## R5. Comprobaciones nuevas en `brand.spec.ts`

- **Decision**: se agregan tres comprobaciones que la 011 no tenía:
  - **SC-007**: además de que todo empiece por `URLS.site`, `URLS.site` es exactamente
    `https://storeflow-official-site.vercel.app` (el valor base). Así, un cambio de dominio hecho por
    error en esta spec hace fallar el test.
  - **SC-008**: `URLS.googlePlay` es exactamente el valor base, y en cada página todo
    `a[href*="play.google.com"]` apunta a `URLS.googlePlay`, con un texto visible sin la marca vieja.
  - **SC-012**: en cada página, todo `script[type="application/ld+json"]` se parsea, y si declara
    `name`, es "Almaceo". Hoy no hay ninguno, así que pasa sin elementos.
- **Rationale**: SC-002 suma la descripción (`meta[name=description]`) a los campos que no pueden
  tener la marca vieja. Todo entra en el mismo recorrido del sitemap, sin un archivo nuevo.

## R6. Códigos QR

- **Decision**: regenerarlos con el comando documentado en `src/content/contacto.ts`, cambiando el
  texto a "Almaceo" (también en el comentario). Verificación manual (SC-009).
- **Rationale**: igual que R5 de la 011: decodificar un QR en un test exige una dependencia nueva
  (Principio IV). El comando usa `npx` y requiere confirmación del owner antes de correrlo.

## R7. Clave de tema, ícono y documentos vivos

- **Decision**:
  - `THEME_STORAGE_KEY = "almaceo-theme"`, sin migración (Aclaraciones).
  - `public/brand/almacea-icon.svg` pasa a `almaceo-icon.svg`. Nada del sitio lo pide por URL; solo lo
    nombra un comentario en `BrandIcon.tsx`.
  - README, `package.json` (`"name": "almaceo-sitio-oficial"`) y la constitución (título, Principio II,
    Sync Impact Report, PATCH 5.0.2) se actualizan.
  - `package-lock.json` repite el `name`; se actualiza con el mismo cambio (no está en el escaneo, pero
    queda coherente).
- **Rationale**: el mismo criterio que la 011. Mantener la clave vieja exigiría una excepción
  permanente.
