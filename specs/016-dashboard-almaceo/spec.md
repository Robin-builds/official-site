# Feature Specification: Abrir el dashboard en almaceo.cl/dashboard

**Feature Branch**: `016-dashboard-almaceo`

**Created**: 2026-12-16

**Status**: Implementada (pendiente SC-007 en producción; el merge espera el paso 1 de la spec hermana, T002)

**Input**: User description: "Abrir el dashboard en almaceo.cl/dashboard. Repo `official-site`. Spec hermana:
`005-dominio-almaceo`, en el dashboard; su paso 1 se publica antes que esta. 'Ingresar' saca al usuario de
`almaceo.cl` y lo deja en `storeflow-dashboard-bice.vercel.app`; quien ya tiene cuenta debe llegar al panel
sin cambiar de dominio."

## Contexto

Todos los enlaces de ingreso del sitio (botón "Ingresar" del encabezado, enlace del pie y la línea "¿Ya usas
Almaceo?" de Inicio y Descargar, en español e inglés) llevan hoy al host del dashboard en Vercel
(`storeflow-dashboard-bice.vercel.app`). El usuario escribe su contraseña en un dominio distinto al de la
marca.

Esta spec hace que el panel se abra en `https://almaceo.cl/dashboard`: el sitio entrega en esa ruta lo que
responde el dashboard, sin que cambie la dirección visible. El dashboard sigue siendo otro proyecto; el sitio
no implementa login ni lee la sesión.

## Constitution Check (v7.0.0)

| Regla | Situación |
|---|---|
| IV: el sitio no tiene login, auth ni sesión | El sitio no los implementa, pero su dominio pasa a mostrarlos. La regla no contempla este caso. |
| IV: estático, salvo rutas autorizadas | Se agrega un reenvío, no una ruta con lógica. Tampoco está contemplado. |
| Restricciones: independiente del dashboard | Se mantiene en código y dependencias, pero el acceso al panel pasa a depender del sitio. |

**Puerta de entrada**: enmienda 7.1.0 (MINOR), **aprobada por el owner el 2026-12-16** y aplicada en
`.specify/memory/constitution.md`. Texto incorporado al Principio IV:

> Reenvío del panel web: el sitio puede reenviar `/dashboard`, `/dashboard/*` y `/dashboard-static/*` al
> dashboard de Almaceo, sin cambiar la dirección visible. El reenvío no es una ruta de servidor con lógica.
> El sitio MUST NOT implementar login, leer la sesión, guardar datos del panel ni compartir código con él.
> MUST NOT reenviarse otra ruta sin una spec que la agregue.

Con la enmienda aprobada, la spec puede seguir a `/speckit-plan` y `/speckit-implement`.

## Aclaraciones

### Sesión 2026-12-16

- **P: ¿Subdominio o ruta?** R: Ruta, `almaceo.cl/dashboard`. *(Owner)*
- **P: ¿Cambia el enlace en `/en`?** R: Sí, apunta al mismo panel, que está solo en español.
- **P: ¿Qué pasa si se cae el sitio?** R: Tampoco se podrá entrar al panel por `almaceo.cl`. Es un costo de
  usar ruta en vez de subdominio.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ingresar sin salir de almaceo.cl (Priority: P1)

Como usuario con cuenta, quiero que "Ingresar" abra el panel en `almaceo.cl/dashboard`, para confiar en la
página donde escribo mi contraseña.

**Why this priority**: es el objetivo de la spec. Sin esto, el login sigue en un dominio que el usuario no
reconoce como de Almaceo.

**Independent Test**: con un dashboard simulado detrás de `/dashboard`, recorrer las páginas del sitemap,
apretar cada enlace de ingreso y verificar destino y contenido entregado.

**Acceptance Scenarios**:

1. **Given** cualquier página publicada en español o inglés, **When** aprieto un enlace de ingreso, **Then**
   se abre `https://almaceo.cl/dashboard` en una pestaña nueva.
2. **Given** una dirección interna del panel (p. ej. `/dashboard/productos?q=x`), **When** la abro directo en
   `almaceo.cl`, **Then** veo esa pantalla, o el login si no tengo sesión, y la barra de direcciones sigue
   mostrando `almaceo.cl`.
3. **Given** que estoy en el panel bajo `almaceo.cl`, **When** inicio sesión, navego y cierro sesión, **Then**
   nunca cambio de dominio ni veo una página 404.

---

### User Story 2 - El sitio público sigue igual (Priority: P1)

Como visitante, quiero que el sitio funcione igual que antes, aunque el panel falle.

**Why this priority**: el sitio es el canal de adquisición. Un problema del panel no puede tumbar Inicio,
Planes ni el cobro.

**Independent Test**: apagar el dashboard simulado y recorrer todas las páginas del sitemap.

**Acceptance Scenarios**:

1. **Given** que el dashboard no responde, **When** abro una página pública, **Then** carga normal.
2. **Given** cualquier ruta del sitio que no sea del panel (`/planes`, `/api/contact`, `/en`, una ruta
   inexistente), **When** la pido, **Then** la responde el sitio y el dashboard no recibe ninguna petición.

---

### Edge Cases

- **Rutas que se parecen**: `/dashboardx`, `/dashboard-x` o `/mi/dashboard` no son del panel y no se
  reenvían (FR-003). Solo cuentan `/dashboard`, lo que cuelga de `/dashboard/` y lo que cuelga de
  `/dashboard-static/`. Next no distingue mayúsculas: `/Dashboard` sí se reenvía y responde el panel
  (plan, research R3).
- **`/dashboard-static` sin nada detrás**: no es una pantalla del panel ni un archivo; no se reenvía y
  responde el sitio (su 404). Solo se reenvía lo que cuelga de `/dashboard-static/` (FR-002).
- **Barra final** (`/dashboard/`): llega al panel igual que `/dashboard`. El sitio redirige primero a
  `/dashboard` en el mismo dominio (plan, research R4).
- **Dashboard caído o lento**: las páginas públicas no se ven afectadas (FR-007). Lo que se ve en `/dashboard`
  es el error que entregue la plataforma; el sitio no agrega una página propia para ese caso.
- **Sesión abierta en el host viejo**: no se traslada. Quien tenía sesión en `storeflow-dashboard-bice.vercel.app`
  inicia sesión una vez más en `almaceo.cl/dashboard`.
- **Formularios del panel** (login, cambios de datos): llegan con método y cuerpo intactos (FR-002), también
  los POST.
- **Enlaces de ingreso en páginas no publicadas** (inglés oculto, Privacidad sin texto): no se publican, así
  que no se miden; cuando se publiquen, entran en el recorrido del sitemap.
- **El host del dashboard en el HTML**: no aparece en ninguna página publicada; si el panel responde con
  redirecciones a su host propio, es un problema de la spec hermana, no del sitio.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Todos los enlaces de ingreso, en ambos idiomas, MUST apuntar a `/dashboard` en la dirección
  canónica del sitio.
- **FR-002**: El sitio MUST entregar el contenido del dashboard en `/dashboard`, `/dashboard/*` y
  `/dashboard-static/*`, conservando ruta, query, método, cuerpo y cookies, sin cambiar la dirección visible.
- **FR-003**: El sitio MUST NOT reenviar ninguna otra ruta al dashboard.
- **FR-004**: El HTML de las páginas publicadas MUST NOT contener el host del dashboard.
- **FR-005**: El host del dashboard MUST estar definido una sola vez, en la constante de URLs externas.
- **FR-006**: Los enlaces de ingreso MUST conservar texto, nombre accesible y apertura en pestaña nueva.
- **FR-007**: Las páginas públicas MUST NOT depender de que el dashboard responda.

### Key Entities

- **Enlace de ingreso**: todo enlace del sitio cuyo propósito es abrir el panel (encabezado, pie, línea
  "¿Ya usas Almaceo?"). Atributos: texto, nombre accesible, destino, apertura en pestaña nueva.
- **Host del dashboard**: dirección de producción del panel a la que el sitio reenvía. Una sola definición;
  nunca visible en el HTML publicado.
- **Rutas reenviadas**: `/dashboard`, `/dashboard/*`, `/dashboard-static/*`. Lista cerrada; agregar una exige
  una spec y cubre la enmienda 7.1.0.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En el 100 % de las páginas del sitemap, los enlaces de ingreso con un destino distinto de
  `https://almaceo.cl/dashboard` son 0, y cada portada tiene al menos 1. *(auto)*
- **SC-002**: Contra un dashboard simulado, GET y POST a `/dashboard`, `/dashboard/api/x?y=1` y
  `/dashboard-static/x.js` llegan con ruta, query, cuerpo y cookies intactos. *(auto)*
- **SC-003**: `/login`, `/acceso`, `/dashboardx` y `/api/contact` generan 0 peticiones al dashboard simulado.
  *(auto)*
- **SC-004**: El host del dashboard aparece 0 veces en el HTML de las páginas del sitemap y exactamente 1 vez
  en `src/`. *(auto)*
- **SC-005**: Los enlaces de ingreso conservan nombre accesible y pestaña nueva. *(auto)*
- **SC-006**: Con el dashboard simulado apagado, el 100 % de las páginas del sitemap responde 200. *(auto)*
- **SC-007**: En producción, login → panel → cerrar sesión ocurre con 0 cambios de dominio y 0 respuestas
  404. *(manual)*
- **SC-008**: El build y la suite e2e existente terminan con 0 fallas. *(manual: se corre la suite completa
  antes del merge)*

### Trazabilidad requisito → criterio

| Requisito | Criterios | Tipo |
|---|---|---|
| FR-001 | SC-001, SC-007 | auto y manual |
| FR-002 | SC-002, SC-007 | auto y manual |
| FR-003 | SC-003 | auto |
| FR-004 | SC-004 | auto |
| FR-005 | SC-004 | auto |
| FR-006 | SC-005 | auto |
| FR-007 | SC-006 | auto |

SC-008 no traza a un FR: es la red de regresión de las specs anteriores.

## Assumptions

- El dashboard ya sirve todo bajo `/dashboard` y `/dashboard-static` (paso 1 de la spec hermana
  `005-dominio-almaceo`), y se publica antes que esta.
- `almaceo.cl` sigue siendo la dirección canónica (spec 015).
- La configuración de login del panel (direcciones de retorno de Supabase Auth, cookies, indexación de sus
  pantallas) la ajusta la spec hermana; esta spec no la toca.
- La dirección vieja del dashboard sigue respondiendo; qué hacer con ella lo decide la spec hermana.
- Las specs 001–015 son registro histórico y no se reescriben, aunque nombren el host del dashboard.
- El host de producción del dashboard (`storeflow-dashboard-bice.vercel.app`) contiene la marca original y no
  se puede cambiar desde el sitio. Es la excepción del escaneo de marca (`brand-scan`) en lugar de
  `stockflow-web-eight.vercel.app`, que ya no se usa (commit 83a32ba).

## Out of Scope (no-objetivos)

- Modificar el dashboard, su login o sus permisos.
- El enlace a Google Play, que va en un cambio aparte.
- Cambiar diseño, textos o navegación.
- Agregar el panel al sitemap, traducirlo o medirlo.
- Cambiar el cobro de la spec 014.
- Una página propia del sitio para cuando el dashboard no responde.

## Insumos para /speckit-plan (no normativos)

- `next.config.ts` ya devuelve `rewrites()` con `beforeFiles` (rutas no publicadas → `/_no-publicado`):
  extenderlo sin romper esas reglas.
- Para ir de una app a la otra se usa `<a>`, no `<Link>`.
- `domain.spec.ts` limita dónde pueden aparecer el dominio y `vercel.app`: derivar el enlace de `URLS.site` y
  dejar el host del dashboard en `site.ts` respeta esos límites. El literal actual es
  `URLS.webAppLogin` (`src/content/site.ts:73`), usado en `site.ts` (encabezado es/en), `Footer.tsx`,
  `inicio.ts` y `descargar.ts`.
- `footer.spec.ts` usa `URLS.webAppLogin`.
- Agregar `016` a `SPEC_NUMBERS` en `traceability.spec.ts`. Ojo: ese test busca títulos `test("SC-0NN …")`
  en todos los archivos, sin distinguir spec; los SC-001…SC-006 de esta spec ya "existen" por las specs
  anteriores, así que el test pasaría aunque falten los tests nuevos. Conviene nombrarlos de forma que se
  distingan (p. ej. mencionando la spec en el título) o ajustar el test.
