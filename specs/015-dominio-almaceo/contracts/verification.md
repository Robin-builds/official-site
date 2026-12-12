# Contrato de verificación — 015

Valor esperado: `https://almaceo.cl` (literal en `domain.spec.ts`). Excepciones y reglas: ver
[data-model.md](../data-model.md). Los títulos de test empiezan con el ID del SC y llevan "(015)".

## Automáticos

| SC | Test | Qué mide |
|----|------|----------|
| SC-001 | `domain.spec.ts` | En `/`, `/planes` y cada URL del sitemap: `link[rel=canonical]` y `meta[property="og:url"]` empiezan por `https://almaceo.cl` |
| SC-002 | `domain.spec.ts` | En cada URL del sitemap, todo `link[rel=alternate][hreflang]` empieza por `https://almaceo.cl`; hay al menos `es-CL` y `x-default` |
| SC-003 | `domain.spec.ts` | Todo `<loc>` y todo `xhtml:link href` del `sitemap.xml` empiezan por `https://almaceo.cl`; `robots.txt` contiene la línea `Sitemap: https://almaceo.cl/sitemap.xml` |
| SC-004 | `domain.spec.ts` | Escaneo de `src/`, `public/`, `tests/`, `README.md`, `package.json`, `next.config.ts`, `vercel.json` con `/vercel\\*\.app/i`: exactamente 2 coincidencias, una en `vercel.json` y una en `src/content/site.ts`. En `src/` y `public/`, `almaceo.cl` aparece una sola vez (el respaldo) y el host viejo ninguna |
| SC-005 | `domain.spec.ts` | `resolveSiteUrl` con la tabla de data-model.md: respaldo sin variable, normalización y error (mensaje contiene `NEXT_PUBLIC_SITE_URL`) para valores inválidos |
| — (FR-005, FR-006) | `domain.spec.ts` | `vercel.json` tiene exactamente una regla con `has` host; su valor es una regex que coincide con el host viejo y NO con `almaceo.cl`, `www.almaceo.cl`, `storeflow-official-site-git-main-x.vercel.app`, `localhost`; destino `https://almaceo.cl/:path*`; `permanent: true`; origen `/:path*` |

Ajustes a tests existentes:

| Test | Cambio |
|------|--------|
| `brand.spec.ts` › `SC-007` (012) | Sin el literal `BASE_SITE`; comprueba solo que sitemap, robots y canonical usan `URLS.site` |
| `brand-scan.spec.ts` | Sale la excepción del host viejo |
| `traceability.spec.ts` | Suma la spec 015 |

## Manuales (tras el deploy a producción)

| SC | Comando | Esperado |
|----|---------|----------|
| SC-006 | `curl -sI "https://storeflow-official-site.vercel.app/planes?x=1"` | `308`, `location: https://almaceo.cl/planes?x=1` |
| SC-006 | `curl -sI "https://storeflow-official-site.vercel.app/"` | `308`, `location: https://almaceo.cl/` |
| SC-006 | `curl -sI "https://storeflow-official-site.vercel.app/en/pricing?x=1"` | `308`, `location: https://almaceo.cl/en/pricing?x=1` (la 404 la sirve almaceo.cl) |
| SC-007 | `curl -sI https://www.almaceo.cl` | `308`, `location: https://almaceo.cl/` |
| SC-008 | `curl -sI <url de vista previa de la rama>` | no es `308` a `almaceo.cl` (200, o 401 si hay protección) |
| SC-009 | `curl -sIL` sobre las direcciones anteriores | un solo salto y `200` final en `https://almaceo.cl` |
| SC-010 | Lighthouse móvil de `https://almaceo.cl/` y `/planes` | SEO ≥ última medición (013, T039) |
| SC-011 | Search Console | propiedad de dominio verificada (TXT en Vercel DNS) y sitemap enviado sin errores |
