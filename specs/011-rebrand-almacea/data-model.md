# Data model — 011 Rebrand a Almacea

Sin persistencia. Dos estructuras de configuración:

## Marca (`src/content/site.ts`)

| Campo | Valor | Regla |
|-------|-------|-------|
| `BRAND_NAME` | `"Almacea"` | Fuente única del nombre para metadata, OG, 404 y correo (FR-001, FR-002, FR-006) |
| `brand.wordmark.first` | `"ALMA"` | Color `wordmark-store` (cian) (FR-004) |
| `brand.wordmark.second` | `"CEA"` | Color `brand-orange` (FR-004) |
| `brand.wordmark.accessibleName` | `BRAND_NAME` | Nombre que anuncia el lector de pantalla (FR-004) |

Invariante: `first + second === BRAND_NAME.toUpperCase()`.

## Lista de excepciones (`tests/e2e/brand-scan.spec.ts`)

Cadenas exactas que pueden contener la marca vieja (FR-006):

| Cadena | Por qué |
|--------|---------|
| `cl.storeflow.app` | ID del paquete Android en la URL de Play; Play no permite cambiarlo |
| `stockflow-web-eight.vercel.app` | Dirección del panel web; otro proyecto, fuera de alcance |
| `storeflow-official-site.vercel.app` | Dominio actual del sitio; cambia en la spec del dominio |

Agregar una cadena exige justificarla en `spec.md` → Aclaraciones.
