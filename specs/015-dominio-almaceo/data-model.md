# Data model — 015 Corte de dominio a almaceo.cl

Sin datos persistentes. Tres valores de configuración, cada uno con una sola fuente.

## Dirección del sitio

| Campo | Valor | Fuente |
|-------|-------|--------|
| Variable | `NEXT_PUBLIC_SITE_URL` | Vercel → Production; sin definir en Preview y en local |
| Respaldo | `https://almaceo.cl` | constante local en `src/content/site.ts`, escrita una vez |
| Resultado | `URLS.site` (origen, sin barra final) | `resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL)` |

Reglas de validación (R3):

| Entrada | Resultado |
|---------|-----------|
| sin definir, `""`, solo espacios | `https://almaceo.cl` |
| `https://almaceo.cl` | `https://almaceo.cl` |
| `https://almaceo.cl/` | `https://almaceo.cl` (normaliza) |
| `https://ALMACEO.cl` | `https://almaceo.cl` (normaliza) |
| `almaceo.cl` (sin esquema) | error que nombra la variable |
| `http://almaceo.cl` | error |
| `https://almaceo.cl/planes`, `https://almaceo.cl?x=1`, `https://almaceo.cl#a` | error |

Consumidores (sin cambio de código): `layoutMetadata` (`metadataBase`), `build` en `src/lib/metadata.ts`
(canonical, `og:url`, hreflang, relativos a `metadataBase`), `src/app/sitemap.ts`, `src/app/robots.ts`.

## Regla de redirección del host viejo

| Campo | Valor |
|-------|-------|
| Archivo | `vercel.json`, clave `redirects` |
| Origen | `/:path*` con `has: [{ type: "host", value: "^storeflow-official-site\\.vercel\\.app$" }]` |
| Destino | `https://almaceo.cl/:path*` (la query pasa sola) |
| Tipo | `permanent: true` → 308 |
| No coincide con | `almaceo.cl`, `www.almaceo.cl`, vistas previas `storeflow-official-site-*.vercel.app`, localhost |

El destino es el único `almaceo.cl` fuera de `src/content/site.ts` y de los tests (FR-003 a).

## Excepciones de `vercel.app` (FR-008)

| Archivo | Aparición | Motivo |
|---------|-----------|--------|
| `vercel.json` | host de la regla | FR-005 |
| `src/content/site.ts` | `webAppLogin` (`stockflow-web-eight.vercel.app/login`) | panel web, fuera de alcance |

Agregar una entrada exige justificarla en una spec.

## Cambios respecto de la 012

| 012 | 015 |
|-----|-----|
| Valor base `https://storeflow-official-site.vercel.app` (literal en `brand.spec.ts`) | `https://almaceo.cl` (literal en `domain.spec.ts`) |
| Excepción del escaneo de marca: host viejo | sale; el host viejo solo vive en `vercel.json`, fuera del escaneo de marca |
