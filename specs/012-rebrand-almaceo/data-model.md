# Data model — 012 Rebrand a Almaceo

Sin persistencia. Cuatro estructuras de configuración.

## Marca (`src/content/site.ts`)

| Campo | Valor | Regla |
|-------|-------|-------|
| `BRAND_NAME` | `"Almaceo"` | Fuente única del nombre para metadata, OG, 404 y correo (FR-001, FR-003, FR-008) |
| `brand.wordmark.first` | `"ALMA"` | Color `wordmark-store` (cian) (FR-004) |
| `brand.wordmark.second` | `"CEO"` | Color `brand-orange` (FR-004) |
| `brand.wordmark.accessibleName` | `BRAND_NAME` | Nombre que anuncia el lector de pantalla (FR-004) |

Invariante: `first + second === BRAND_NAME.toUpperCase()`.

## Marca vieja (en cada test de marca)

`/almacea|store ?flow|stock ?flow/i`, armada por partes para que el escaneo no detecte el propio test
(research R3).

## Lista de excepciones (`tests/e2e/brand-scan.spec.ts`)

Sin cambios respecto de la 011. Ninguna excepción para "Almacea".

| Cadena | Por qué |
|--------|---------|
| `cl.storeflow.app` | ID del paquete Android en la URL de Play; Play no permite cambiarlo |
| `stockflow-web-eight.vercel.app` | Dirección del panel web; otro proyecto, fuera de alcance |
| `storeflow-official-site.vercel.app` | Dominio actual del sitio; cambia en la spec del dominio |

Agregar una cadena exige justificarla en `spec.md` → Aclaraciones.

## Valores base (invariantes de FR-006 y FR-010)

| Constante | Valor que no cambia |
|-----------|---------------------|
| `URLS.site` | `https://storeflow-official-site.vercel.app` |
| `URLS.googlePlay` | `https://play.google.com/apps/testing/cl.storeflow.app` |

Los tests los comparan escritos literal, no contra la constante, para que un cambio de la constante
haga fallar el test (research R5).
