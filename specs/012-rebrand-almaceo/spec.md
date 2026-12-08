# Feature Specification: Rebrand del sitio oficial a Almaceo

**Feature Branch**: `012-rebrand-almaceo`

**Created**: 2026-12-07

**Status**: Draft

**Input**: Handoff "Rebrand StoreFlow → Almaceo (sitio oficial público)". La marca del producto pasa a
**Almaceo**. El handoff parte de que el sitio dice "StoreFlow", pero la spec 011 (en producción desde
2026-11-30) ya lo renombró a **Almacea**. El owner confirmó (2026-12-07) que el cambio es real:
Almacea → Almaceo. Esta spec reemplaza "Almacea" y sigue prohibiendo "StoreFlow" y "StockFlow".

## Contexto

**Usuario**: dueño o dueña de una pyme chilena que llega al sitio desde Google, por recomendación o
desde un enlace compartido en redes o WhatsApp. También quien comparte el enlace, porque la vista
previa social es parte de lo que ve quien lo recibe.

**Problema**: el sitio oficial es la superficie pública con más exposición del nombre. Hoy cada
página, título de pestaña, vista previa social, mensaje de WhatsApp prellenado, código QR y correo
interno dice "Almacea", que ya no es la marca. Hay que dejar un solo nombre, "Almaceo", al menor costo
y sin acoplarlo al corte de dominio ni al rebrand de la app.

**Marcas prohibidas** (desde esta spec): "Almacea", "StoreFlow" y "StockFlow", sin distinguir
mayúsculas y con o sin espacio ("Store Flow", "stock flow"). En adelante, "marca vieja" se refiere a
cualquiera de las tres.

**Regla de verificación**: cada requisito funcional tiene al menos un criterio de éxito que lo
verifica. Los criterios que solo se pueden juzgar mirando van marcados **(manual)**.

## Clarifications

### Session 2026-12-07

- Q: El handoff dice que el sitio muestra "StoreFlow", pero la spec 011 ya lo renombró a "Almacea".
  ¿Es un cambio real a "Almaceo" o un error de tipeo? → A: Cambio real. Almacea → Almaceo.
- Q: ¿El corte al dominio `almaceo.cl` entra en esta spec? → A: No. Va en una spec aparte. La spec
  del dominio que estaba pensada para `almacea.cl` pasa a ser para `almaceo.cl`.
- Q: ¿Se espera a que la ficha de Google Play cambie de nombre antes de publicar? → A: No. Se acepta
  el desfase: el sitio puede decir "Almaceo" mientras la ficha todavía dice otro nombre. El enlace a
  Play no cambia.
- Q: ¿El sitio manda correos con la marca? → A: Sí. Contacto e intención de plan mandan un correo al
  owner con el remitente "Almacea sitio". Entran en el alcance (resuelve el supuesto S-6 del handoff).
- Q: ¿Qué identificadores con el nombre viejo no se pueden cambiar? → A: Los mismos tres de la spec
  011, todos ajenos a esta spec: el ID del paquete Android en la URL de Play (`cl.storeflow.app`), la
  dirección del panel web (`stockflow-web-eight.vercel.app`) y el dominio actual del sitio
  (`storeflow-official-site.vercel.app`). No se ven como texto en la página. No se agrega ninguna
  excepción para "Almacea".
- Q: ¿Se conserva la preferencia de tema guardada bajo la clave `almacea-theme`? → A: No (mismo
  criterio que la spec 011). La clave pasa a `almaceo-theme` sin migración. Quien eligió tema a mano
  vuelve una vez al tema del sistema.
- Q: ¿Cómo se reparte el wordmark bicolor (hoy "ALMA" cian + "CEA" naranja)? → A: "ALMA" en cian +
  "CEO" en naranja, mismo patrón que la spec 011. Se acepta que "CEO" pueda leerse como sigla.
- Q: ¿Qué pasa con los legales? → A: La ruta de Privacidad existe, pero su texto sigue vacío (el
  owner no lo ha entregado). Por eso responde "no encontrada", no entra al sitemap y el pie enlaza a
  la política de chileapps.cl. Lo que se renombra hoy es su título y descripción guardados. Cuando el
  owner entregue el texto, debe nombrar "Almaceo". No hay página de Términos; si se publica después,
  también debe nombrar "Almaceo". Ambos casos los cubre el escaneo de código (SC-006).
- Q: ¿Hay datos estructurados (JSON-LD)? → A: Hoy no hay. Si se agregan, deben usar "Almaceo" (lo
  cubre SC-006 en el código y SC-012 en la página).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - El visitante solo ve "Almaceo" (Priority: P1)

Como visitante, quiero que todo el sitio hable de un solo producto con un solo nombre, para confiar en
lo que voy a instalar.

**Why this priority**: es la razón del cambio. Cualquier nombre viejo visible mantiene la exposición
legal y confunde.

**Independent Test**: recorrer todas las páginas publicadas y buscar la marca vieja en el título, en
el texto visible y en los nombres accesibles.

**Acceptance Scenarios**:

1. **Given** cualquier página publicada (inicio, funcionalidades, planes, preguntas, ayuda, contacto,
   descarga, partner, privacidad), **When** carga, **Then** el título de la pestaña contiene "Almaceo"
   y no contiene la marca vieja.
2. **Given** cualquier página publicada, **When** se leen su texto visible, sus textos alternativos y
   sus nombres accesibles, **Then** no aparece la marca vieja.
3. **Given** el encabezado o el pie, **When** se ve el logo, **Then** el wordmark dice "ALMACEO" en dos
   colores (ver FR-004), el ícono es el mismo de hoy y el lector de pantalla anuncia "Almaceo".
4. **Given** una dirección inexistente, **When** se abre, **Then** la 404 dice "Almaceo" en el título.
5. **Given** el botón de descarga, **When** se lee y se toca, **Then** su texto no nombra la marca
   vieja y lleva a la misma ficha de Google Play de hoy.

---

### User Story 2 - Lo compartido dice "Almaceo" (Priority: P1)

Como alguien que comparte el sitio, quiero que la vista previa en WhatsApp o redes muestre "Almaceo",
para que quien la recibe vea el nombre correcto.

**Why this priority**: las vistas previas se copian y quedan en caché en terceros. Es exposición del
nombre fuera del sitio.

**Independent Test**: leer las etiquetas Open Graph y Twitter de cada página y revisar la imagen.

**Acceptance Scenarios**:

1. **Given** cualquier página, **When** se lee su metadata, **Then** `og:site_name` es "Almaceo" y
   `og:title`, `twitter:title` y el texto alternativo de la imagen contienen "Almaceo" y no la marca
   vieja.
2. **Given** la imagen para compartir de una página, **When** se ve, **Then** el wordmark dice
   "ALMACEO".

---

### User Story 3 - Los buscadores indexan "Almaceo" sin cambiar de dirección (Priority: P2)

Como buscador, quiero leer "Almaceo" en el título y la descripción de cada página, en la misma
dirección de hoy, para que la marca nueva aparezca en resultados sin perder lo ya indexado.

**Why this priority**: el SEO de marca importa, pero el cambio de dominio va aparte y hoy no hay
datos estructurados.

**Independent Test**: leer título, descripción y canonical de cada URL del `sitemap.xml` y comparar
las direcciones con las de hoy.

**Acceptance Scenarios**:

1. **Given** cualquier página, **When** se lee su descripción, **Then** no contiene la marca vieja; si
   nombra el producto, dice "Almaceo".
2. **Given** el `sitemap.xml`, el `robots.txt` y el canonical de cada página, **When** se comparan con
   los de antes del cambio, **Then** son las mismas direcciones.

---

### User Story 4 - Los contactos llegan con el nombre nuevo (Priority: P2)

Como visitante que escribe por WhatsApp o por el formulario, quiero que el mensaje prellenado y el
contacto usen "Almaceo", para no dudar de a quién le escribo.

**Why this priority**: es un punto de contacto directo, pero de menor alcance que el sitio entero.

**Independent Test**: revisar el texto de los enlaces a WhatsApp, escanear los códigos QR y enviar un
formulario.

**Acceptance Scenarios**:

1. **Given** un botón o enlace a WhatsApp, **When** se abre, **Then** el mensaje prellenado dice
   "Almaceo".
2. **Given** el código QR de Contacto (español o inglés), **When** se escanea, **Then** abre WhatsApp
   con el mensaje prellenado que dice "Almaceo".
3. **Given** un formulario de Contacto o de intención de plan enviado, **When** llega el correo,
   **Then** el remitente se muestra como "Almaceo sitio".

---

### User Story 5 - Los legales nombran "Almaceo" (Priority: P3)

Como lector de la política de privacidad, quiero que nombre el producto que uso, para que el texto
legal sea coherente con el resto del sitio.

**Why this priority**: hoy hay una sola página legal y su tráfico es bajo.

**Independent Test**: abrir Privacidad y buscar el nombre del producto.

**Acceptance Scenarios**:

1. **Given** la página de Privacidad, **When** se publique con texto, **Then** nombra "Almaceo" y no
   la marca vieja. Hasta entonces, su descripción guardada ya dice "Almaceo".

### Edge Cases

- **Prefijo compartido**: "Almaceo" y "Almacea" comparten "Almace". La búsqueda de la marca vieja debe
  apuntar a "almacea" completo, para no dar falsos positivos con "Almaceo" ni dejar pasar "Almacea".
- **Wordmark partido**: el logo se arma en dos partes ("ALMA" + "CEA" hoy). Buscar "Almacea" en el
  texto no lo detecta; hay que verificar el texto unido del logo.
- **Códigos QR**: son imágenes con el mensaje de WhatsApp dentro. El escaneo de texto no los lee;
  si el mensaje cambia, los QR deben regenerarse, o seguirán abriendo un chat que dice "Almacea".
- **URLs con nombre viejo**: la URL de Play, la del panel web y la del sitio conservan el nombre viejo
  en el identificador. No se muestran como texto.
- **Desfase con Play**: quien toca "Descargar" llega a una ficha con otro nombre (decisión aceptada).
- **Nombres de archivo**: el ícono público se llama hoy `almacea-icon.svg`; el escaneo revisa también
  nombres de archivo.
- **Preferencia de tema**: quien guardó tema claro u oscuro a mano vuelve una vez al tema del sistema
  al cambiar la clave.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El título de toda página publicada, incluida la 404, MUST contener "Almaceo" y MUST NOT
  contener la marca vieja (`almacea`, `store ?flow`, `stock ?flow`, sin distinguir mayúsculas).
- **FR-002**: La descripción de toda página publicada MUST NOT contener la marca vieja; cuando nombra
  el producto, MUST decir "Almaceo".
- **FR-003**: La metadata social de toda página publicada MUST tener `og:site_name` = "Almaceo", y su
  `og:title`, `twitter:title` y el texto alternativo de la imagen MUST contener "Almaceo" y MUST NOT
  contener la marca vieja. La imagen para compartir MUST mostrar el wordmark "ALMACEO".
- **FR-004**: El wordmark del logo (encabezado, pie e imagen para compartir) MUST mostrar "ALMACEO" en
  dos partes, la primera en el color actual de la primera parte y la segunda en el naranja de marca,
  con el mismo peso y tamaño de hoy. El reparto de letras es "ALMA" + "CEO". El ícono MUST quedar igual. El nombre
  accesible del logo MUST ser "Almaceo".
- **FR-005**: El texto visible, los textos alternativos y los nombres accesibles (aria-label) de toda
  página publicada, incluida Privacidad, MUST NOT contener la marca vieja.
- **FR-006**: El botón o enlace de descarga MUST conservar exactamente la misma dirección de Google
  Play de hoy, y su texto visible MUST NOT contener la marca vieja.
- **FR-007**: Todo enlace a WhatsApp con mensaje prellenado MUST nombrar "Almaceo" en el mensaje, y los
  códigos QR de Contacto MUST abrir ese mismo mensaje.
- **FR-008**: Los correos que el sitio envía (Contacto e intención de plan) MUST mostrar el remitente
  "Almaceo sitio".
- **FR-009**: El código fuente, los recursos públicos, los tests, el README y el `package.json` MUST NOT
  contener la marca vieja, en contenido ni en nombres de archivo, salvo los tres identificadores
  externos de la lista de excepciones (Aclaraciones). Esto incluye comentarios, claves internas y
  datos estructurados si se agregan.
- **FR-010** *(invariante)*: La dirección del sitio, las direcciones canónicas, el `sitemap.xml` y el
  `robots.txt` MUST quedar iguales a las de antes del cambio. Esta spec no cambia de dominio.

### Key Entities

- **Marca**: nombre ("Almaceo") y wordmark en dos partes. Sigue teniendo una sola fuente en el
  contenido del sitio; el logo, la imagen para compartir, la metadata y los mensajes la leen de ahí.
- **Marca vieja**: la lista de nombres prohibidos ("Almacea", "StoreFlow", "StockFlow"). Vive junto al
  escaneo de código y a los tests de página.
- **Lista de excepciones**: los tres identificadores externos que conservan el nombre viejo. Agregar
  una entrada exige justificarla en una spec.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En cada URL del `sitemap.xml` y en la 404, el título de la pestaña contiene "Almaceo" y no
  contiene la marca vieja. *(auto)*
- **SC-002**: En cada URL del `sitemap.xml`, `og:site_name` es "Almaceo"; `og:title`, `twitter:title` y
  el texto alternativo de la imagen contienen "Almaceo"; y ninguno de ellos ni la descripción contiene
  la marca vieja. *(auto)*
- **SC-003**: En cada URL del `sitemap.xml`, el texto visible, los textos alternativos y los nombres
  accesibles no contienen la marca vieja. *(auto)*
- **SC-004**: En encabezado y pie, el texto unido del wordmark es "ALMACEO", cada parte usa su color y
  el nombre accesible del logo es "Almaceo". *(auto)*
- **SC-005**: Todo enlace a `wa.me` del sitio, decodificado, contiene "Almaceo" y no la marca vieja.
  *(auto)*
- **SC-006**: Un escaneo de `src/`, `public/`, `tests/`, `README.md` y `package.json` encuentra 0
  apariciones de la marca vieja, en contenido y nombres de archivo, fuera de la lista de excepciones.
  *(auto)*
- **SC-007**: Todas las URL del `sitemap.xml`, el `Sitemap:` de `robots.txt` y el canonical de cada
  página son idénticos a los de antes del cambio (empiezan por `https://storeflow-official-site.vercel.app`).
  *(auto)*
- **SC-008**: Todo botón o enlace de descarga a Google Play apunta exactamente a la dirección de hoy
  (`https://play.google.com/apps/testing/cl.storeflow.app`) y su texto visible no contiene la marca
  vieja. *(auto)*
- **SC-009**: Al escanear los dos códigos QR de Contacto (es/en), WhatsApp abre con un mensaje que dice
  "Almaceo". *(manual)*
- **SC-010**: La vista previa de la página de inicio en un validador de Open Graph (p. ej.
  opengraph.xyz) muestra "Almaceo" en el título y el wordmark "ALMACEO" en la imagen. *(manual, tras el
  deploy)*
- **SC-011**: Un correo de prueba de Contacto llega con el remitente "Almaceo sitio". *(manual, tras el
  deploy)*
- **SC-012**: Si alguna página publica datos estructurados, el nombre del producto que declaran es
  "Almaceo". Hoy no hay ninguno, así que pasa sin elementos; el test queda para cuando se agreguen.
  *(auto)*
- **SC-013**: El puntaje SEO de Lighthouse de Inicio y Planes no baja respecto de la última medición
  registrada (spec 011, o 010 si la 011 sigue pendiente). *(manual)*

### Trazabilidad requisito → criterio

| FR | SC | Tipo |
|----|----|------|
| FR-001 | SC-001 | auto |
| FR-002 | SC-002, SC-013 | auto + manual |
| FR-003 | SC-002, SC-010 | auto + manual |
| FR-004 | SC-004, SC-010 | auto + manual |
| FR-005 | SC-003 | auto |
| FR-006 | SC-008 | auto |
| FR-007 | SC-005, SC-009 | auto + manual |
| FR-008 | SC-006, SC-011 | auto + manual |
| FR-009 | SC-006, SC-012 | auto |
| FR-010 | SC-007, SC-013 | auto + manual |

### Equivalencia con el handoff

| Handoff | Esta spec | Cambio |
|---------|-----------|--------|
| FR-001, FR-006 | FR-005, FR-009 | la marca vieja incluye "Almacea" |
| FR-002 | FR-001, FR-002 | igual |
| FR-003 | FR-003 | igual |
| FR-004 | FR-003, FR-004 | igual |
| FR-005 | FR-009, SC-012 | hoy no hay JSON-LD |
| FR-007 | FR-004 | wordmark "ALMA" + "CEO" |
| FR-008 | FR-006, SC-008 | la URL de Play real no usa `id=`; se compara entera |
| FR-009 | FR-010 | igual |
| S-6 | FR-007, FR-008 | sí hay correos y mensajes de WhatsApp: entran |

## Assumptions

- "Almaceo" se escribe así, con mayúscula inicial y sin tilde, en español y en inglés. El wordmark va en
  mayúsculas.
- El slogan y el resto del copy se mantienen. Solo cambia el nombre.
- La URL de Play sigue siendo válida tras renombrar la ficha, porque el ID del paquete no cambia.
- El inglés sigue sin publicar; su copy se renombra igual (lo cubre SC-006) y los tests de página
  recorren lo que publica el `sitemap.xml`.
- Las specs 001–011 son registro histórico y no se reescriben. La constitución, el README y la memoria
  del proyecto sí se actualizan, porque son documentos vivos.
- Los tests de marca de la spec 011 se adaptan al nombre nuevo en vez de duplicarse.

## Out of Scope (no-objetivos)

- Cambio de dominio a `almaceo.cl`, redirecciones 301, Search Console y la dirección del sitio en la
  configuración: van en una spec aparte.
- Rediseñar el ícono, la paleta o la identidad visual. Solo cambia el texto del wordmark.
- Cambiar la dirección del botón de descarga o esperar al rebrand de la ficha de Play.
- El panel web (`stockflow-web`) y la app Android.
- Cambiar precios, contenido de producto, funcionalidad o el slogan.
- Renombrar el repositorio de GitHub, el proyecto de Vercel o la carpeta local.
- Migrar la preferencia de tema guardada bajo la clave anterior.
- Reescribir las specs históricas 001–011.
