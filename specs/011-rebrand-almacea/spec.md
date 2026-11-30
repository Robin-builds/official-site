# Feature Specification: Rebrand del sitio oficial a Almacea

**Feature Branch**: `011-rebrand-almacea`

**Created**: 2026-11-30

**Status**: Draft

**Input**: Handoff "Rebrand a Almacea (sitio oficial público)". La marca cambia de StoreFlow a
**Almacea** (decisión final) por conflicto de marca: el nombre existe fuera de Chile y está registrado
dentro de Chile. Hay que cazar ambas grafías, "StoreFlow" y "StockFlow".

## Contexto

**Usuario**: dueño o dueña de una pyme chilena que llega al sitio desde Google, por recomendación o
desde una imagen compartida en redes y WhatsApp. También quien comparte el enlace: la vista previa
social es parte de lo que ve el visitante.

**Problema**: el sitio oficial es la superficie pública con más exposición del nombre viejo. Cada
página, título de pestaña, vista previa social, mensaje de WhatsApp prellenado y correo interno sigue
diciendo "StoreFlow", un nombre que no se puede seguir usando.

**Regla de verificación**: cada requisito funcional tiene al menos un criterio de éxito que lo
verifica. Los criterios que solo se pueden juzgar mirando van marcados **(manual)**.

## Clarifications

### Session 2026-11-30

- Q: ¿El corte al dominio `almacea.cl` (301, canonicals, Search Console) entra en esta spec? → A: No.
  Va en una spec aparte. Esta spec cambia el nombre y deja el dominio actual intacto. La dirección
  canónica ya vive en un solo lugar (`URLS.site`), así que la spec del dominio será chica.
- Q: ¿Se espera a que la ficha de Google Play diga Almacea antes de publicar? → A: No. Se publica ya
  y se acepta el desfase temporal: el visitante puede ver "Almacea" en el sitio y "StoreFlow" en Play
  hasta que la ficha se actualice.
- Q: ¿Cómo se reparte el wordmark bicolor (hoy "STORE" cian + "FLOW" naranja)? → A: "ALMA" en cian
  + "CEA" en naranja. Mismos colores y peso que hoy.
- Q: El handoff pide `og:title === "Almacea"`. ¿Aplica literal? → A: No. El `og:title` de cada página
  es "<Página> · Almacea" (Inicio: "Almacea · <titular>"). Lo exacto es `og:site_name === "Almacea"`.
  El `og:title` debe contener "Almacea" y ninguna grafía vieja.
- Q: ¿Qué identificadores con el nombre viejo NO se pueden cambiar? → A: Tres, ajenos al sitio:
  el ID del paquete Android en la URL de Play (`cl.storeflow.app`, inmutable en Play), la dirección
  del panel web (`stockflow-web-eight.vercel.app`, otro proyecto) y el dominio actual del sitio
  (`storeflow-official-site.vercel.app`, cambia en la spec del dominio). Son la única lista de
  excepciones permitida y no se ven como texto en la página.
- Q: ¿Se conserva la preferencia de tema guardada bajo la clave `storeflow-theme`? → A: No. La
  clave pasa a `almacea-theme` sin migración. Quien había elegido tema a mano vuelve una vez al tema
  del sistema. El costo es bajo y evita dejar el nombre viejo vivo en el código.
- Q: ¿Qué pasa con Privacidad y Términos? → A: Hoy no hay texto legal publicado (Privacidad responde
  404 hasta que el owner entregue el texto y no existe página de Términos). No hay nada que renombrar.
  Cuando el owner entregue el texto, debe nombrar "Almacea"; eso lo cubre el escaneo de código (SC-006).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - El visitante solo ve "Almacea" (Priority: P1)

Como visitante, quiero que todo el sitio hable de un solo producto con un solo nombre, para confiar en
lo que voy a instalar.

**Why this priority**: es la razón del cambio. Cualquier "StoreFlow" visible mantiene la exposición
legal y confunde al visitante.

**Independent Test**: recorrer todas las páginas publicadas y buscar la marca vieja en el título y en
el texto visible y accesible.

**Acceptance Scenarios**:

1. **Given** cualquier página publicada, **When** carga, **Then** el título de la pestaña contiene
   "Almacea" y no contiene "StoreFlow" ni "StockFlow".
2. **Given** cualquier página publicada, **When** se lee su texto visible, sus textos alternativos y sus
   nombres accesibles, **Then** no aparece ninguna grafía vieja.
3. **Given** el encabezado o el pie, **When** se ve el logo, **Then** el wordmark dice "ALMA" en cian y
   "CEA" en naranja, y el lector de pantalla anuncia "Almacea".
4. **Given** una dirección inexistente, **When** se abre, **Then** la 404 también dice "Almacea" en el
   título.

---

### User Story 2 - Lo compartido dice "Almacea" (Priority: P1)

Como alguien que comparte el sitio, quiero que la vista previa en WhatsApp o redes muestre "Almacea",
para que quien la recibe vea el nombre correcto.

**Why this priority**: las vistas previas se copian y quedan en caché en terceros. Es exposición
pública del nombre fuera del sitio.

**Independent Test**: leer las etiquetas Open Graph y Twitter de cada página y revisar la imagen.

**Acceptance Scenarios**:

1. **Given** cualquier página, **When** se lee su metadata, **Then** `og:site_name` es "Almacea" y
   `og:title`, `twitter:title` y el texto alternativo de la imagen contienen "Almacea".
2. **Given** la imagen para compartir de una página, **When** se ve, **Then** el wordmark dice
   ALMA·CEA.

---

### User Story 3 - Los contactos llegan con el nombre nuevo (Priority: P2)

Como visitante que escribe por WhatsApp o por el formulario, quiero que el mensaje prellenado y el
contacto usen "Almacea", para no dudar de a quién le escribo.

**Why this priority**: es un punto de contacto directo, pero de menor alcance que el sitio entero.

**Independent Test**: revisar el texto de los enlaces a WhatsApp, escanear los códigos QR y enviar un
formulario.

**Acceptance Scenarios**:

1. **Given** un botón o enlace a WhatsApp, **When** se abre, **Then** el mensaje prellenado dice
   "Almacea".
2. **Given** el código QR de Contacto, **When** se escanea, **Then** abre WhatsApp con el mensaje
   prellenado que dice "Almacea".
3. **Given** un formulario de Contacto o de intención de plan enviado, **When** llega el correo,
   **Then** el remitente se muestra como "Almacea sitio".

### Edge Cases

- La URL de descarga (Play) y la del panel web conservan el nombre viejo en el identificador. No se
  muestran como texto, así que el visitante no las ve.
- El visitante que toca "Descargar" llega a una ficha que todavía dice StoreFlow (decisión aceptada,
  ver Aclaraciones).
- Las mayúsculas y minúsculas no cuentan: "storeflow", "STOREFLOW", "Store Flow" y "stock flow" son
  todas la marca vieja.
- El wordmark viejo partido ("STORE" y "FLOW" en dos elementos) no se detecta buscando
  "StoreFlow". Hay que verificar el texto unido del logo.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El título de toda página publicada, incluida la 404, MUST contener "Almacea" y MUST NOT
  contener ninguna grafía vieja (`store ?flow`, `stock ?flow`, sin distinguir mayúsculas).
- **FR-002**: La metadata social de toda página publicada MUST tener `og:site_name` = "Almacea", y su
  `og:title`, `twitter:title` y el texto alternativo de la imagen MUST contener "Almacea" y ninguna
  grafía vieja.
- **FR-003**: El texto visible, los textos alternativos y los nombres accesibles (aria-label) de toda
  página publicada MUST NOT contener ninguna grafía vieja.
- **FR-004**: El wordmark del logo (encabezado, pie e imagen para compartir) MUST mostrar "ALMA" con el
  color de la primera parte y "CEA" con el naranja de marca. Su nombre accesible MUST ser "Almacea".
- **FR-005**: Todo enlace a WhatsApp con mensaje prellenado MUST nombrar "Almacea" en el mensaje, y los
  códigos QR de Contacto MUST abrir ese mismo mensaje.
- **FR-006**: El código fuente, los recursos públicos, los tests, el README y el `package.json` MUST NOT
  contener ninguna grafía vieja, salvo los tres identificadores externos de la lista de excepciones
  (Aclaraciones). Esto incluye remitentes de correo, comentarios, claves internas y nombres de archivo.
- **FR-007**: Las direcciones canónicas, el `sitemap.xml` y el `robots.txt` MUST seguir usando una sola
  dirección de sitio, la de `URLS.site`. No debe haber direcciones mezcladas entre dominios.

### Key Entities

- **Marca**: nombre ("Almacea") y wordmark en dos partes ("ALMA" / "CEA"). Fuente única en
  `src/content/site.ts`; el logo, la imagen para compartir y la metadata la leen de ahí.
- **Lista de excepciones**: los tres identificadores externos que conservan el nombre viejo. Vive junto
  al escaneo de código (SC-006); agregar una entrada exige justificarla en esta spec.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En cada URL del `sitemap.xml` y en la 404, `document.title` contiene "Almacea" y no
  cumple `/store ?flow|stock ?flow/i`. *(auto)*
- **SC-002**: En cada URL del `sitemap.xml`, `og:site_name` === "Almacea"; `og:title`, `twitter:title`
  y `og:image:alt` contienen "Almacea" y no cumplen la expresión vieja. *(auto)*
- **SC-003**: En cada URL del `sitemap.xml`, el texto del body (`innerText`), los atributos `alt` y los
  `aria-label` no cumplen la expresión vieja. *(auto)*
- **SC-004**: En encabezado y pie, el texto unido del wordmark es "ALMACEA": "ALMA" usa el color de la
  primera parte y "CEA" el naranja de marca, y el nombre accesible del logo es "Almacea". *(auto)*
- **SC-005**: Todo `href` a `wa.me` del sitio, decodificado, contiene "Almacea" y no la grafía vieja.
  *(auto)*
- **SC-006**: Un escaneo de `src/`, `public/`, `tests/`, `README.md` y `package.json` encuentra 0
  coincidencias de `/store ?flow|stock ?flow/i` (contenido y nombres de archivo), fuera de la lista de
  excepciones. *(auto)*
- **SC-007**: Todas las URL de `sitemap.xml`, el `Sitemap:` de `robots.txt` y el canonical de cada
  página empiezan por `URLS.site`. *(auto)*
- **SC-008**: Al escanear los dos códigos QR de Contacto (es/en), WhatsApp abre con un mensaje que dice
  "Almacea". *(manual)*
- **SC-009**: La vista previa de la página de inicio en un validador de OG (p. ej. opengraph.xyz)
  muestra "Almacea" en el título y el wordmark ALMA·CEA en la imagen. *(manual, tras el deploy)*
- **SC-010**: El puntaje SEO de Lighthouse de Inicio y Planes no baja respecto de la medición de la spec
  010. *(manual)*
- **SC-011**: Un correo de prueba de Contacto llega con el remitente "Almacea sitio". *(manual, tras el
  deploy)*

### Trazabilidad requisito → criterio

| FR | SC | Tipo |
|----|----|------|
| FR-001 | SC-001 | auto |
| FR-002 | SC-002, SC-009 | auto + manual |
| FR-003 | SC-003 | auto |
| FR-004 | SC-004, SC-009 | auto + manual |
| FR-005 | SC-005, SC-008 | auto + manual |
| FR-006 | SC-006, SC-011 | auto + manual |
| FR-007 | SC-007, SC-010 | auto + manual |

## Assumptions

- "Almacea" se escribe así, con mayúscula inicial y sin tilde, en ambos idiomas. El wordmark va en
  mayúsculas.
- El slogan y todo el resto del copy se mantienen. Solo cambia el nombre.
- La URL de Play sigue siendo válida tras el rebrand de la ficha, porque el ID del paquete no cambia.
- El inglés sigue sin publicar (`languages.en.published = false`). Su copy se renombra igual (lo cubre
  SC-006) y los tests e2e recorren lo que el `sitemap.xml` publica.
- Las specs 001–010 son registro histórico y no se reescriben. La constitución sí se actualiza, porque
  es documento vivo.

## Out of Scope (no-objetivos)

- Cambio de dominio a `almacea.cl`, redirecciones 301, Search Console y `NEXT_PUBLIC_SITE_URL`: van en
  una spec aparte.
- Rediseñar el ícono, la paleta o la identidad visual. Solo cambia el texto del wordmark.
- La ficha de Google Play, el panel web (`stockflow-web`) y la app Android.
- Cambiar precios, contenido de producto o el slogan.
- Renombrar el repositorio de GitHub, el proyecto de Vercel o la carpeta local.
- Migrar la preferencia de tema guardada bajo la clave vieja.
- Reescribir las specs históricas 001–010.
