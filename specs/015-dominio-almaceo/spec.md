# Feature Specification: Corte de dominio a almaceo.cl

**Feature Branch**: `015-dominio-almaceo`

**Created**: 2026-12-11

**Status**: Draft

**Input**: User description: "Corte de dominio del sitio oficial a https://almaceo.cl (canónico, sin www). almaceo.cl ya está conectado en Vercel; www.almaceo.cl redirige 308 a almaceo.cl desde el dashboard. Falta el corte en código: la dirección del sitio sale de una variable de entorno de build, metadata/sitemap/robots derivan de ella, la dirección vieja `*.vercel.app` redirige 308 a almaceo.cl conservando ruta y query, y se reemplaza el invariante FR-010 / SC-007 de la spec 012."

> Número: la constitución 7.0.0 (sin commitear) ya reserva `014-cobro-suscripcion`, así que esta spec
> toma el 015.

## Contexto

Hasta hoy el sitio vive en la dirección que Vercel asignó al proyecto (`storeflow-official-site.vercel.app`),
escrita literal en el contenido del sitio. La spec 012 la congeló como invariante: **FR-010** ("la dirección
del sitio, las canónicas, el sitemap y el robots MUST quedar iguales") y **SC-007** ("empiezan por
`https://storeflow-official-site.vercel.app`"), con un test que compara contra ese literal.

El dominio propio `almaceo.cl` ya responde en Vercel y `www.almaceo.cl` ya redirige a él desde el
dashboard. Esta spec hace el corte en el repositorio y deja `https://almaceo.cl` como el nuevo valor base.

## Aclaraciones

### Sesión 2026-12-11

Decisiones tomadas al redactar, con la entrada del usuario como fuente. Revisables en `/speckit-clarify`.

- P: ¿Qué cuenta como "URL absoluta hardcodeada" del sitio? → R: cualquier literal con el host del sitio
  (viejo o nuevo) en `src/`, `public/`, `tests/` (salvo los literales de verificación que fijan el valor
  esperado, ver FR-010), `README.md`, `package.json` y `next.config.*`. La dirección del sitio se lee de la
  variable de entorno; la única excepción es el valor de respaldo de FR-004, escrito una sola vez junto a
  la lectura de la variable.
- P: El enlace "Iniciar sesión" del panel web apunta a `stockflow-web-eight.vercel.app`, que también
  contiene `vercel.app`. ¿Se cambia? → R: No. El panel está fuera de alcance; ese enlace queda como
  **excepción documentada** del escaneo de `vercel.app`, igual que ya lo es en el escaneo de marca de la
  011/012. El criterio "grep de vercel.app = 0" se cumple salvo la regla del redirect y esta excepción.
  *(Confirmado por el usuario en `/speckit-clarify`: opción A, el escaneo acepta exactamente 2
  coincidencias.)*
- P: ¿Qué debe pasar si se construye el sitio sin la variable, o con un valor que no es una dirección
  `https://` válida? → R: opción B (elegida por el usuario en `/speckit-clarify`). Sin la variable, la
  dirección cae a `https://almaceo.cl`, escrito una sola vez en el código como respaldo; vale en todos los
  entornos, también en local y en las pruebas. Un valor presente pero inválido sí hace fallar el build.
- P: ¿Qué dirección usan las vistas previas (preview) de Vercel? → R: `https://almaceo.cl`, para que una
  vista previa nunca declare como canónica su propia dirección temporal. Con el respaldo de FR-004 basta con
  no definir la variable en Preview. Las vistas previas no se redirigen (FR-006).
- P: ¿Qué reemplaza a FR-010 / SC-007 de la 012? → R: FR-009 y SC-001…SC-003 de esta spec. El test de la
  012 que compara contra el literal viejo se actualiza al nuevo baseline en vez de duplicarse. La spec 012
  queda como registro histórico y no se reescribe.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Los buscadores indexan almaceo.cl (Priority: P1)

Un buscador (o quien comparte un enlace) lee la metadata de cualquier página del sitio y encuentra que la
dirección canónica, la dirección para compartir, las alternativas de idioma, el mapa del sitio y el
`robots.txt` apuntan a `https://almaceo.cl`.

**Why this priority**: es el corte en sí. Sin esto, Google sigue consolidando la autoridad en la dirección
`vercel.app` aunque el dominio responda.

**Independent Test**: construir el sitio con la dirección `https://almaceo.cl`, levantarlo y leer el
`<head>` de Inicio, Planes y Privacidad, más `/sitemap.xml` y `/robots.txt`.

**Acceptance Scenarios**:

1. **Given** el sitio construido con la dirección `https://almaceo.cl`, **When** se abre Inicio, Planes o
   cualquier otra página publicada, **Then** el `canonical` y el `og:url` empiezan por `https://almaceo.cl`.
   (Privacidad hoy no está publicada; la cubre el mismo recorrido del sitemap cuando se publique.)
2. **Given** lo mismo, **When** se leen los enlaces `hreflang` de cualquier página publicada, **Then** todos
   (es-CL, x-default y en cuando el inglés está publicado) empiezan por `https://almaceo.cl`.
3. **Given** lo mismo, **When** se abre `/sitemap.xml`, **Then** cada `<loc>` y cada alternativa de idioma
   empieza por `https://almaceo.cl`.
4. **Given** lo mismo, **When** se abre `/robots.txt`, **Then** la línea `Sitemap:` es
   `https://almaceo.cl/sitemap.xml`.

---

### User Story 2 - La dirección vieja lleva a la nueva sin perder el destino (Priority: P1)

Una persona abre un enlace viejo guardado o compartido (`https://storeflow-official-site.vercel.app/planes?utm_source=x`)
y llega a la misma página y con la misma query en `https://almaceo.cl`, con una redirección permanente
que los buscadores reconocen como mudanza.

**Why this priority**: sin la redirección, los enlaces y el índice existentes quedan como contenido
duplicado en dos dominios.

**Independent Test**: tras el deploy a producción, `curl -I` sobre la dirección vieja con una ruta y una
query.

**Acceptance Scenarios**:

1. **Given** el deploy en producción, **When** se pide `https://storeflow-official-site.vercel.app/<ruta>?x=1`,
   **Then** la respuesta es 308 con `Location: https://almaceo.cl/<ruta>?x=1`.
2. **Given** lo mismo, **When** se pide `https://storeflow-official-site.vercel.app/`, **Then** la respuesta
   es 308 a `https://almaceo.cl/`.
3. **Given** lo mismo, **When** se pide `https://www.almaceo.cl`, **Then** la respuesta es 308 a
   `https://almaceo.cl` (lo resuelve el dashboard; aquí solo se verifica).
4. **Given** lo mismo, **When** se sigue la cadena desde cualquiera de esas direcciones, **Then** termina en
   una respuesta 200 en `https://almaceo.cl` con a lo más un salto de redirección.

---

### User Story 3 - Las vistas previas siguen funcionando (Priority: P2)

Quien revisa una rama abre su vista previa en Vercel (`storeflow-official-site-git-<rama>-….vercel.app` o
la dirección única del deploy) y ve el sitio, no una redirección a producción.

**Why this priority**: las vistas previas son el paso de revisión manual de cada spec (Lighthouse, M1–M5).

**Independent Test**: `curl -I` a la dirección de vista previa de la rama de esta spec.

**Acceptance Scenarios**:

1. **Given** una vista previa de cualquier rama, **When** se abre su dirección, **Then** responde con la
   página (o con la protección de Vercel si está activa), nunca con una redirección a `almaceo.cl`.

---

### Edge Cases

- **Ruta inexistente en la dirección vieja**: también redirige; la 404 se sirve ya en `almaceo.cl`.
- **Rutas de API** (`/api/contact`, intención de plan) pedidas a la dirección vieja: redirigen igual con
  308, que conserva método y cuerpo. El formulario del sitio llama con ruta relativa, así que desde
  `almaceo.cl` no hay salto.
- **Query con varios parámetros o caracteres codificados**: se conservan tal cual, en el mismo orden.
- **Ruta en inglés** (`/en/...`) en la dirección vieja: redirige a la misma ruta en `almaceo.cl`.
- **Bucle**: la regla solo aplica al host viejo exacto; `almaceo.cl` nunca coincide, así que no hay bucle.
- **Build sin la variable**: se usa el respaldo `https://almaceo.cl`; el sitio publicado queda correcto.
- **Variable con barra final**: se normaliza sin barra final. Un valor que no es un origen `https://`
  válido (sin esquema, `http://`, con ruta) falla el build.
- **Cachés**: el navegador y los buscadores cachean el 308 de forma permanente; por eso la regla apunta solo
  al host viejo y nunca a uno que se vaya a seguir usando.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: La dirección del sitio MUST tener una sola fuente: la variable de entorno de build
  `NEXT_PUBLIC_SITE_URL`. En Production su valor MUST ser `https://almaceo.cl`; en Preview queda sin definir y aplica el
  respaldo de FR-004.
- **FR-002**: La base de la metadata, las canónicas, el `og:url`, las alternativas de idioma (hreflang),
  el `sitemap.xml` y el `robots.txt` MUST derivar de esa única fuente.
- **FR-003**: Ningún archivo del sitio MUST escribir literal una dirección absoluta del propio sitio, ni la
  vieja ni la nueva, fuera de: (a) la regla de redirección de FR-005, (b) el único valor de respaldo de
  FR-004 y (c) los valores esperados que fijan los tests de FR-010.
- **FR-004**: Si la variable no está definida (o está vacía), la dirección del sitio MUST ser
  `https://almaceo.cl`, en cualquier entorno. Ese respaldo MUST escribirse una sola vez, junto a la lectura
  de la variable. Si la variable está definida pero no es un origen `https://` válido, el build MUST fallar
  con un mensaje que nombre la variable.
- **FR-005**: Toda petición al host exacto `storeflow-official-site.vercel.app` MUST responder con una
  redirección permanente 308 a `https://almaceo.cl`, con la misma ruta y la misma query. La regla vive
  en la configuración de despliegue versionada del repositorio, no solo en el dashboard.
- **FR-006**: La regla de FR-005 MUST NOT aplicar a ningún otro host: ni a `almaceo.cl`, ni a las
  direcciones de vista previa de Vercel, ni a localhost.
- **FR-007**: `https://www.almaceo.cl` MUST redirigir con 308 a `https://almaceo.cl` (configurado en el
  dashboard; esta spec solo lo verifica).
- **FR-008**: El escaneo de `vercel.app` en `src/`, `public/`, `tests/`, `README.md`, `package.json`,
  `next.config.*` y `vercel.json` MUST encontrar solo: la regla de FR-005 y el enlace de inicio de sesión
  del panel web (`stockflow-web-…vercel.app`, fuera de alcance). La entrada del dominio viejo MUST salir
  de la lista de excepciones del escaneo de marca de la 011/012.
- **FR-009** *(nuevo invariante; reemplaza a FR-010 de la 012)*: la dirección canónica del sitio es
  `https://almaceo.cl`, sin `www` y sin barra final. Toda canónica, `og:url`, hreflang, `<loc>` del sitemap
  y la línea `Sitemap:` del robots MUST empezar por ella.
- **FR-010**: Los tests MUST fijar `https://almaceo.cl` como literal esperado (si alguien cambia la
  variable o la fuente, el test falla), reemplazando el literal viejo del test de la 012 (SC-007).
- **FR-011**: El README y la memoria del proyecto MUST nombrar `https://almaceo.cl` como dirección del
  sitio y documentar la variable y que exige redeploy al cambiarla (se inyecta en el build).

### Key Entities

- **Dirección del sitio**: el origen canónico (`https://almaceo.cl`). Una sola fuente (la variable de
  build, con `https://almaceo.cl` como respaldo si falta); la leen metadata, sitemap, robots y tests.
- **Regla de redirección del host viejo**: host de origen exacto, destino, conserva ruta y query,
  permanente. Única excepción legítima al escaneo de `vercel.app` dentro del sitio.
- **Lista de excepciones de `vercel.app`**: la regla anterior y el enlace del panel web. Agregar una entrada
  exige justificarla en una spec.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** *(reemplaza a SC-007 de la 012)*: En Inicio y Planes, y en cada URL del `sitemap.xml`
  (Privacidad incluida cuando se publique), el `canonical` y el `og:url` empiezan por
  `https://almaceo.cl`. *(auto)*
- **SC-002**: Todo enlace `hreflang` de las páginas publicadas (es-CL, x-default y en si está publicado)
  empieza por `https://almaceo.cl`. *(auto)*
- **SC-003**: Todo `<loc>` y alternativa de idioma del `sitemap.xml` empieza por `https://almaceo.cl`, y
  `robots.txt` contiene `Sitemap: https://almaceo.cl/sitemap.xml`. *(auto)*
- **SC-004**: El escaneo de `vercel.app` (alcance de FR-008) encuentra exactamente 2 apariciones: la regla
  de redirección y el enlace del panel web. El escaneo de la dirección propia del sitio en código (FR-003)
  encuentra exactamente 1 aparición de `almaceo.cl` en el código del sitio (el respaldo) y ninguna del host
  viejo, fuera de los tests y de la regla de redirección. *(auto)*
- **SC-005**: Sin la variable, el sitio construido publica canónicas, sitemap y robots con
  `https://almaceo.cl`; con un valor inválido (p. ej. `almaceo.cl` sin esquema), el build falla. *(auto)*
- **SC-006**: `curl -I https://storeflow-official-site.vercel.app/planes?x=1` → `308` con
  `Location: https://almaceo.cl/planes?x=1`; lo mismo para `/` y para una ruta en `/en/`. *(manual, tras el
  deploy)*
- **SC-007**: `curl -I https://www.almaceo.cl` → `308` con `Location: https://almaceo.cl/`. *(manual)*
- **SC-008**: `curl -I` a la vista previa de la rama de esta spec no devuelve un 308 a `almaceo.cl`.
  *(manual, antes del merge)*
- **SC-009**: Siguiendo redirecciones desde la dirección vieja y desde `www`, se llega a un 200 en
  `https://almaceo.cl` en un solo salto. *(manual)*
- **SC-010**: El puntaje SEO de Lighthouse de Inicio y Planes en `https://almaceo.cl` no baja respecto de la
  última medición registrada (spec 013, T039). *(manual)*
- **SC-011**: Search Console muestra la propiedad de dominio `almaceo.cl` verificada y el sitemap
  `https://almaceo.cl/sitemap.xml` enviado sin errores. *(manual, fuera del repo)*

### Trazabilidad requisito → criterio

| FR | SC | Tipo |
|----|----|------|
| FR-001 | SC-001, SC-003 | auto |
| FR-002 | SC-001, SC-002, SC-003 | auto |
| FR-003 | SC-004 | auto |
| FR-004 | SC-005 | auto |
| FR-005 | SC-006, SC-009 | manual |
| FR-006 | SC-008 | manual |
| FR-007 | SC-007, SC-009 | manual |
| FR-008 | SC-004 | auto |
| FR-009 | SC-001, SC-002, SC-003, SC-010, SC-011 | auto + manual |
| FR-010 | SC-001 | auto |
| FR-011 | — | revisión del diff |

### Reemplazo del invariante de la 012

| Spec 012 | Esta spec | Cambio |
|----------|-----------|--------|
| FR-010 (dirección, canónicas, sitemap y robots iguales a antes) | FR-009 | el baseline pasa de `storeflow-official-site.vercel.app` a `almaceo.cl` |
| SC-007 (empiezan por `https://storeflow-official-site.vercel.app`) | SC-001, SC-002, SC-003 | mismo test, literal nuevo; se agregan `og:url` y hreflang |
| Excepción "dominio actual" del escaneo de marca | FR-008 | sale de la lista; queda solo en la regla de redirección |

## Assumptions

- `almaceo.cl` ya está asignado al proyecto de Vercel como dominio de producción, con certificado válido, y
  `www.almaceo.cl` ya redirige 308 desde el dashboard. Si no, SC-006/SC-007 fallan y es un paso de
  configuración, no de código.
- La variable se carga en Vercel (Production) antes del deploy, y el cambio exige un redeploy
  porque se inyecta en el build.
- Las rutas de las páginas no cambian; solo cambia el host.
- El inglés sigue sin publicar; los criterios de hreflang en inglés aplican cuando se publique.
- El remitente de los correos (Resend) no depende del dominio del sitio; verificar `almaceo.cl` en Resend
  es otra tarea.
- Si Umami filtra por dominio, su configuración se ajusta a mano (fuera del repo).
- Las specs 001–013 son registro histórico y no se reescriben, aunque nombren el dominio viejo.

## Out of Scope (no-objetivos)

- El panel web (`stockflow-web`) y su dominio; su enlace de inicio de sesión queda como está.
- La app Android.
- El `href` del botón de descarga a Google Play.
- La redirección `www` → apex (ya está en el dashboard; aquí solo se verifica).
- La verificación de Search Console y el envío del sitemap: pasos manuales fuera del repo (TXT en Vercel
  DNS), registrados como SC-011.
- Verificar `almaceo.cl` como dominio de envío en Resend.
