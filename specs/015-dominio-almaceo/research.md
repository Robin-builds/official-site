# Research — 015 Corte de dominio a almaceo.cl

Verificado contra lo instalado (constitución, Restricciones técnicas): Next.js 16.4.5
(`node_modules/next/dist/docs/01-app/02-guides/environment-variables.md`) y la documentación de Vercel
sobre redirects (`vercel.com/docs/routing/redirects`, `project-configuration/vercel-json`, vía Context7).

## R1. Dónde se lee la variable y dónde vive el respaldo

- **Decision**: `URLS.site` en `src/content/site.ts` pasa a ser el resultado de una función pura
  `resolveSiteUrl(raw)`, exportada desde el mismo archivo, aplicada a `process.env.NEXT_PUBLIC_SITE_URL`.
  El respaldo `"https://almaceo.cl"` es una constante local de ese archivo, escrita una sola vez.
- **Rationale**: la constitución (Principio II y III) exige que las URL vivan en una sola constante en
  `src/content/`. Metadata (`src/lib/metadata.ts`), `sitemap.ts` y `robots.ts` ya leen `URLS.site`, así que no
  cambian. `next.config.ts` importa `site.ts`, de modo que un valor inválido rompe también al cargar la
  configuración: el error aparece antes de compilar.
- **Alternatives considered**: un `src/lib/site-url.ts` aparte (separaría el respaldo de la constante de
  URLs, contra el Principio III); leer `VERCEL_PROJECT_PRODUCTION_URL` (da un host, no el canónico elegido, y
  en previews no aplica).

## R2. Inyección en build

- **Decision**: la variable lleva prefijo `NEXT_PUBLIC_`. Next la reemplaza por su valor al ejecutar
  `next build`, en servidor y cliente; cambiarla exige redeploy (lo documentan el README y la memoria).
- **Rationale**: docs de Next 16.4.5, "Bundling Environment Variables for the Browser": los valores quedan
  congelados en el build. `site.ts` se importa desde componentes cliente, así que el prefijo evita que en el
  navegador quede `undefined` y caiga al respaldo por error.
- **Alternatives considered**: variable sin prefijo (funcionaría solo en servidor; en el cliente siempre
  daría el respaldo, que hoy coincide, pero ocultaría un error de configuración).

## R3. Validación del valor

- **Decision**: `resolveSiteUrl`:
  - `undefined` o cadena vacía/espacios → `https://almaceo.cl`.
  - Si no, `new URL(valor)`; MUST tener protocolo `https:`, ruta `/` (o vacía), sin query, sin fragmento,
    sin usuario/clave. Devuelve `url.origin` (sin barra final).
  - Cualquier otra cosa → `throw new Error("NEXT_PUBLIC_SITE_URL inválida: …")`.
- **Rationale**: FR-004 tras `/speckit-clarify` (opción B). El `throw` al evaluar el módulo hace fallar
  `next build` (y `next dev`) con un mensaje que nombra la variable. `url.origin` normaliza la barra final y
  el host a minúsculas.
- **Alternatives considered**: aceptar `http://` en local (no hace falta: sin variable ya cae al respaldo).

## R4. Regla de redirección del host viejo

- **Decision**: en `vercel.json`:

  ```json
  "redirects": [
    {
      "source": "/:path*",
      "has": [{ "type": "host", "value": "^storeflow-official-site\\.vercel\\.app$" }],
      "destination": "https://almaceo.cl/:path*",
      "permanent": true
    }
  ]
  ```

- **Rationale**: es el patrón documentado por Vercel para redirigir el `*.vercel.app` del proyecto a un
  dominio propio. `permanent: true` da 308. La query pasa sola al destino ("The request's query string
  passes through to the destination"), así que no se escribe en la regla. `has` host es una expresión
  regular: con `^…$` y los puntos escapados solo coincide el host exacto; las vistas previas
  (`storeflow-official-site-git-<rama>-….vercel.app`, `storeflow-official-site-<hash>-….vercel.app`) y
  `almaceo.cl` no coinciden, por lo que no hay bucle (FR-006). `/:path*` también toma `/` (destino
  `https://almaceo.cl/`). Las reglas de `vercel.json` corren antes que Next, así que también cubren
  `/api/*` y la 404.
- **Alternatives considered**: redirección en el dashboard de dominios (no queda versionada; el usuario
  pidió `vercel.json`); `redirects()` en `next.config.ts` (posible, pero mezcla infraestructura con las
  reglas de publicación que ya viven ahí); `vercel.ts` (recomendado por Vercel para proyectos nuevos, pero
  el proyecto ya usa `vercel.json` y migrar no lo pide ningún requisito; Principio IV).

## R5. Escaneo de `vercel.app`

- **Decision**: test nuevo que recorre `src/`, `public/`, `tests/`, `README.md`, `package.json`,
  `next.config.ts` y `vercel.json` buscando `/vercel\\*\.app/i` (acepta la forma escapada
  `vercel\\.app` de la regla JSON). Resultado esperado: exactamente 2 coincidencias, una en `vercel.json`
  (la regla) y una en `src/content/site.ts` (`webAppLogin`). Los literales del host viejo que el propio test
  necesita se arman por partes, como ya hace `brand-scan.spec.ts`.
- **Rationale**: un `grep "vercel.app"` literal no encontraría la regla escrita con puntos escapados y daría
  un falso 1. Contar exactamente 2, con el archivo de cada una, detecta tanto una URL nueva como la
  desaparición de la regla.

## R6. Tests: reemplazo de SC-007 de la 012 y trazabilidad

- **Decision**:
  - `tests/e2e/domain.spec.ts` (nuevo) fija el literal `https://almaceo.cl` y cubre SC-001…SC-005 de la 015,
    más la forma de la regla de `vercel.json` (FR-005/FR-006 de forma estática).
  - En `brand.spec.ts`, el test `SC-007` de la 012 se conserva (la trazabilidad de la 012 lo exige) pero
    pierde el literal `BASE_SITE`: solo comprueba que sitemap, robots y canonical usan `URLS.site`. El
    valor esperado pasa a estar en `domain.spec.ts`.
  - `brand-scan.spec.ts`: sale la excepción del host viejo.
  - `traceability.spec.ts`: `SPEC_NUMBERS` suma `"015"`.
- **Rationale**: la trazabilidad busca títulos de test que empiecen con el ID del SC, y los IDs se repiten
  entre specs; por eso los títulos de `domain.spec.ts` llevan además "(015)" en el texto para leerlos sin
  ambigüedad.

## R7. "Un legal" del criterio de aceptación

- **Decision**: Privacidad no está publicada (`privacidad.es.text === null`, `next.config.ts` la manda a la
  404). SC-001 cubre Inicio y Planes por nombre y el resto de las páginas recorriendo el `sitemap.xml`;
  cuando Privacidad se publique entra sola en el recorrido. La spec se ajustó.
- **Rationale**: no se puede probar canonical en una página que devuelve 404, y publicar Privacidad está
  fuera de alcance (Principio I: el texto lo aporta el owner).

## R8. Servidor de pruebas

- **Decision**: la suite e2e sigue construyendo sin la variable; el sitio de prueba usa el respaldo
  `https://almaceo.cl`, que es justo lo que se verifica. Antes de correr, revisar que no haya un
  `next start` huérfano en :3100 construido con el código viejo (`reuseExistingServer`).
- **Rationale**: evita tocar `playwright.config.ts`. Si alguien define la variable en local con otro valor,
  `domain.spec.ts` falla a propósito (FR-010).
