# Feature Specification: Planes con precios finales, Fundador y 30 días de Standard

**Feature Branch**: `013-planes-fundador`

**Created**: 2026-12-07

**Status**: Draft

**Input**: Revisión de las tarjetas de `/planes` con el owner (sesión 2026-12-07), tarjeta por
tarjeta. Los planes pagados ya se pueden contratar (el pago lo gestiona el owner fuera de la app) y
los precios dejan de ser referenciales. Se suma la oferta "Fundador", Free incluye 30 días de
Standard y se quita el bloque de prueba de 14 días.

## Contexto

**Usuario**: dueño o dueña de una pyme chilena (o contador que lleva varias) que compara planes en
`/planes` antes de decidir si se queda en Free o pasa a un plan pagado.

**Problema**: la página dice cosas que ya no son ciertas o que no ayudan a decidir:

- Los precios se presentan como "referenciales" y "+ IVA", y la FAQ dice que los planes pagados
  "vienen pronto". Hoy los planes pagados se contratan y los precios son finales. Mostrarlos como
  provisorios resta confianza y obliga a calcular el IVA.
- Free no dice que los productos son ilimitados ni que los primeros 30 días incluyen Standard, dos
  argumentos reales para empezar.
- Hay una oferta "Fundador" para los primeros 100 suscriptores que la página no comunica.
- El bloque "Prueba los planes pagados por 14 días" (Próximamente) compite con los 30 días de
  Standard en Free y confunde.
- Premium no tiene un diferencial claro frente a Standard.

**Regla de verificación**: cada requisito funcional tiene al menos un criterio de éxito que lo
verifica. Los criterios que solo se pueden juzgar mirando van marcados **(manual)**.

## Clarifications

### Session 2026-12-07

- Q: ¿Los 30 días con todo lo de Standard en Free ya existen en la app? → A: Sí. Se muestran sin
  "Próximamente".
- Q: ¿Cómo se redacta sin usar "prueba" en Free (regla de la spec 009)? → A: "Los primeros 30 días
  con todo lo de Standard".
- Q: ¿Qué pasa con el bloque "Prueba los planes pagados por 14 días"? → A: Se quita.
- Q: ¿Fundador ya está comprometido? → A: Sí. La página no muestra cuántos cupos quedan.
- Q: ¿Fundador aplica a mensual y anual? → A: A ambos.
- Q: ¿Cómo se muestra Fundador? → A: Insignia "Fundador · primeros 100" junto a "Recomendado" y una
  línea destacada bajo el precio de Standard.
- Q: ¿Hoy se puede pagar un plan? → A: Sí, fuera de la app. El owner gestiona el pago después de
  recibir el formulario de interés. La pasarela de pago es otra spec.
- Q: ¿Qué hacen los botones de los planes pagados? → A: Lo mismo que hoy: abren el formulario de
  interés.
- Q: ¿Se mantiene el aviso "Precios referenciales, pueden cambiar"? → A: No. Los precios son
  finales.
- Q: Al quitar "+ IVA", ¿qué se muestra? → A: "IVA incluido". Los montos ya incluyen el IVA.
- Q: ¿El plazo en que las novedades de Premium llegan a Standard? → A: Por definir. La página no
  menciona plazos.
- Q: ¿El correo al owner indica si la persona vio la oferta Fundador? → A: Sí. Agrega la línea
  "Oferta Fundador: sí" cuando el plan es Standard y la oferta está activa; en otro caso, la línea
  no aparece.
- Q: ¿"Productos ilimitados" reemplaza al ítem "Productos" de Free o se agrega? → A: Lo reemplaza.

### Session 2026-12-08

- Q: ¿Free tiene hoy productos ilimitados en la app publicada? (la guía rápida no lo menciona, y el
  Principio I exige verificarlo) → A: Sí. El owner lo confirma contra la app publicada.

## Enmienda requerida a la constitución

Antes de `/speckit-plan`, la constitución MUST enmendarse (MAJOR, 5.0.2 → 6.0.0, porque se
redefine la excepción "Planes" del Principio I). **Estado: aplicada el 2026-12-07 (constitución
6.0.0).**

| Principio | Hoy | Cambio requerido |
|---|---|---|
| **I. Veracidad** | Planes muestra montos **referenciales** con el aviso "Precios referenciales, pueden cambiar" y MUST NOT insinuar que hoy se puede pagar o contratar un plan pago. | Planes muestra los **precios finales** de los planes, con IVA incluido, y puede decir que los planes pagados se contratan hoy. Las funciones que no existen en la app siguen marcadas "Próximamente". Las ofertas comerciales (Fundador) MUST ser compromisos vigentes del owner. Fuera de Planes siguen prohibidos los montos. |
| **I. Funcionalidades fuera de alcance** | Excluye "precios con montos fuera de la página Planes". | Sin cambio. |

Los Principios II (conversión de Planes = botón del plan recomendado que abre el formulario) y IV
(ruta de servidor del formulario) no cambian.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ver precios finales y claros (Priority: P1)

Como visitante, quiero ver cuánto voy a pagar de verdad, sin calcular impuestos ni dudar de si el
precio va a cambiar, para decidir si contrato.

**Why this priority**: el precio es el dato que más pesa en la decisión, y hoy se presenta como
provisorio.

**Independent Test**: abrir `/planes` en mensual y en anual, en español y en inglés, y leer los
precios, el texto que los acompaña y el texto bajo las tarjetas.

**Acceptance Scenarios**:

1. **Given** `/planes` en mensual, **When** se leen los precios, **Then** Standard dice "$11.990/mes
   IVA incluido" y Premium "$21.990/mes IVA incluido".
2. **Given** `/planes` en anual, **When** se leen los precios, **Then** Standard dice "$119.900/año
   IVA incluido" y Premium "$219.900/año IVA incluido".
3. **Given** cualquier periodicidad e idioma, **When** se lee la página, **Then** no aparecen "+ IVA",
   "+ VAT", "Precios referenciales" ni "Reference prices".

---

### User Story 2 - Entender qué trae Free (Priority: P1)

Como dueño de pyme que recién empieza, quiero saber que en Free no tengo límite de productos y que
parto con Standard completo, para animarme a instalar la app.

**Why this priority**: Free es la puerta de entrada y la conversión principal del sitio.

**Independent Test**: leer la tarjeta Free en ambos idiomas.

**Acceptance Scenarios**:

1. **Given** la tarjeta Free, **When** se lee la lista, **Then** el segundo ítem es "Productos
   ilimitados" y el último es "Los primeros 30 días con todo lo de Standard", sin "Próximamente".
2. **Given** la tarjeta Free, **When** se lee completa, **Then** no aparece "prueba" ni "trial".
3. **Given** `/planes`, **When** se recorre la página, **Then** no existe el bloque "Prueba los planes
   pagados por 14 días".

---

### User Story 3 - Saber que los primeros 100 son Fundadores (Priority: P1)

Como visitante que evalúa Standard, quiero saber que si contrato ahora quedo como Fundador con Premium
al precio de Standard, para decidir antes de que se acaben los cupos.

**Why this priority**: es la oferta de lanzamiento de los planes pagados; si no se ve, no existe.

**Independent Test**: ver la tarjeta Standard en mensual y en anual, en ambos idiomas.

**Acceptance Scenarios**:

1. **Given** la tarjeta Standard, **When** se ve en cualquier periodicidad, **Then** muestra la
   insignia "Recomendado" y, junto a ella, la insignia "Fundador · primeros 100".
2. **Given** la tarjeta Standard, **When** se lee bajo el precio, **Then** aparece destacada la línea
   "Los primeros 100 suscriptores obtienen Premium al precio de Standard, para siempre, mientras
   mantengan su suscripción activa."
3. **Given** la página, **When** se busca un número de cupos restantes, **Then** no hay ninguno.
4. **Given** que los cupos se agotan, **When** el owner apaga Fundador con un solo cambio de
   contenido, **Then** desaparecen juntas la insignia y la línea, en ambos idiomas.

---

### User Story 4 - Distinguir Premium de Standard (Priority: P2)

Como negocio grande, quiero ver para quién es Premium y qué gano frente a Standard, para saber si me
conviene pagar la diferencia.

**Why this priority**: Premium es el plan de mayor valor, pero hoy su diferencial es débil.

**Independent Test**: leer la tarjeta Premium en ambos idiomas.

**Acceptance Scenarios**:

1. **Given** la tarjeta Premium, **When** se lee la frase bajo el nombre, **Then** dice "Para negocios grandes:
   muchas bodegas, mucho inventario y un equipo que controlar."
2. **Given** la tarjeta Premium, **When** se lee la lista, **Then** después de "Todo lo de Standard"
   viene "Recibe primero todas las novedades, antes que Standard", sin "Próximamente" y sin plazos.

---

### User Story 5 - Leer de un vistazo qué hereda cada plan (Priority: P3)

Como visitante que compara, quiero ver destacado "Todo lo de Free" y "Todo lo de Standard", para
entender que cada plan suma sobre el anterior.

**Why this priority**: mejora la lectura, pero los planes se entienden sin ello.

**Independent Test**: inspeccionar las tarjetas Standard y Premium.

**Acceptance Scenarios**:

1. **Given** las tarjetas Standard y Premium, **When** se ven, **Then** "Todo lo de Free" y "Todo lo de
   Standard" aparecen como encabezado de la lista, separados de los ítems y con más peso visual que
   ellos.

---

### Edge Cases

- **360 px de ancho**: las dos insignias de Standard pueden pasar a dos líneas, pero no generan
  desplazamiento horizontal ni se superponen al nombre del plan.
- **Cambio de periodicidad**: la insignia y la línea Fundador se mantienen iguales en mensual y anual.
  Solo cambian el monto y la unidad.
- **Sin JavaScript**: la página muestra los precios mensuales con "IVA incluido". El enlace de
  WhatsApp de los botones pagados no cambia.
- **Formulario de interés**: el resumen del diálogo y el "Precio mostrado" del correo al owner usan el
  mismo texto de precio que la tarjeta (por ejemplo, "$119.900/año IVA incluido").
- **Fundador apagado**: la tarjeta Standard queda como hoy, solo con "Recomendado", y no queda espacio
  vacío donde estaban la insignia y la línea. Los correos de Standard dejan de traer "Oferta
  Fundador: sí".
- **"Todo lo de Free" en Standard**: ahora Free incluye "Los primeros 30 días con todo lo de Standard".
  Se acepta que "Todo lo de Free" se lea en sentido general. No se agrega aclaración.

## Requirements *(mandatory)*

### Functional Requirements

**Precios**

- **FR-001**: El precio mensual de Standard MUST ser $11.990 y el anual $119.900 (10 × mensual, regla
  vigente).
- **FR-002**: El precio mensual de Premium MUST ser $21.990 y el anual $219.900.
- **FR-003**: Todo precio pagado MUST mostrarse con "IVA incluido" (en inglés, "VAT included"): en las
  tarjetas, en el resumen del formulario de interés y en el "Precio mostrado" del correo al owner. Free
  sigue mostrando "$0" y "Gratis para siempre".
- **FR-004**: La página MUST NOT mostrar "+ IVA" ni "+ VAT".
- **FR-005**: La página MUST NOT mostrar el aviso "Precios referenciales, pueden cambiar" ni su
  versión en inglés.

**Free**

- **FR-006**: El segundo ítem de Free MUST ser "Productos ilimitados", que reemplaza al ítem
  "Productos". La lista de Free MUST NOT tener otro ítem "Productos".
- **FR-007**: Free MUST tener como último ítem "Los primeros 30 días con todo lo de Standard", sin
  marca "Próximamente".
- **FR-008**: El texto de Free MUST NOT contener "prueba" ni "trial" (regla de la spec 009, se
  mantiene).

**Standard y Fundador**

- **FR-009**: Standard MUST mostrar la insignia "Fundador · primeros 100" junto a "Recomendado", en
  mensual y en anual.
- **FR-010**: Standard MUST mostrar bajo el precio, destacada, la línea "Los primeros 100 suscriptores
  obtienen Premium al precio de Standard, para siempre, mientras mantengan su suscripción activa.",
  en mensual y en anual.
- **FR-011**: La insignia y la línea Fundador MUST mostrarse u ocultarse juntas con un solo cambio en
  el contenido.
- **FR-012**: La página MUST NOT mostrar cuántos cupos de Fundador quedan.

**Premium**

- **FR-013**: La frase de Premium (bajo el nombre del plan) MUST ser "Para negocios grandes: muchas bodegas, mucho
  inventario y un equipo que controlar."
- **FR-014**: Premium MUST tener, inmediatamente después de "Todo lo de Standard", el ítem "Recibe
  primero todas las novedades, antes que Standard", sin "Próximamente" y sin mencionar plazos.

**Lista y página**

- **FR-015**: "Todo lo de Free" (Standard) y "Todo lo de Standard" (Premium) MUST mostrarse como
  encabezado de la lista: fuera de los ítems con viñeta y con un peso de fuente mayor que el de los
  ítems.
- **FR-016**: La página MUST NOT mostrar el bloque "Prueba los planes pagados por 14 días" ni su
  versión en inglés.
- **FR-017**: La respuesta de la FAQ "Precio" MUST dejar de decir que los planes pagados "vienen
  pronto" y que sus precios son referenciales. Debe decir que se puede empezar gratis y que los
  planes pagados ya están disponibles en Planes, sin montos.

**Sin cambios (se verifican para que no se rompan)**

- **FR-018**: Se mantienen sin cambios: los 3 planes y su orden, Standard como único recomendado,
  los límites de bodegas, los ítems no mencionados en esta spec, "Varias empresas en una cuenta"
  como Próximamente solo en Premium, el selector Mensual/Anual con "2 meses gratis", los textos de
  los botones y su destino (Free → Google Play; pagados → formulario de interés).

**Idiomas**

- **FR-019**: Cada texto nuevo o cambiado MUST existir en español y en inglés, con los mismos ítems
  y las mismas marcas en ambos (Principio III). El inglés MUST NOT decir más que el español. Copy en
  inglés propuesto (lo revisa el owner):

  | Español | Inglés |
  |---|---|
  | Productos ilimitados | Unlimited products |
  | Los primeros 30 días con todo lo de Standard | Your first 30 days with everything in Standard |
  | Fundador · primeros 100 | Founder · first 100 |
  | Los primeros 100 suscriptores obtienen Premium al precio de Standard, para siempre, mientras mantengan su suscripción activa. | The first 100 subscribers get Premium at the Standard price, forever, as long as their subscription stays active. |
  | Para negocios grandes: muchas bodegas, mucho inventario y un equipo que controlar. | For large businesses: many warehouses, lots of inventory and a team to manage. |
  | Recibe primero todas las novedades, antes que Standard | Get every new feature first, before Standard |
  | IVA incluido | VAT included |
  | Oferta Fundador: sí (correo al owner) | Founder offer: yes |
  | Puedes empezar gratis, para siempre. Los planes pagados ya están disponibles: mira sus precios en Planes. | You can start free, forever. Paid plans are available now: see their prices in Plans. |
  | Free, Standard y Premium: qué incluye cada plan de Almaceo y sus precios. Empieza gratis, para siempre. | Free, Standard and Premium: what each Almaceo plan includes and its prices. Start free, forever. |

**Agregados en la revisión del 2026-12-07**

- **FR-020**: La descripción de la página Planes (la que muestran los buscadores y las vistas previas
  al compartir el enlace) MUST NOT decir "precios referenciales" ni "reference prices". Pasa a "Free,
  Standard y Premium: qué incluye cada plan de Almaceo y sus precios. Empieza gratis, para siempre."
- **FR-021**: El correo al owner del formulario de interés MUST incluir la línea "Oferta Fundador: sí"
  cuando el plan es Standard y la oferta Fundador está activa. Para Premium, o con la oferta
  apagada, la línea MUST NOT aparecer. El visitante no ve ningún cambio en el formulario.

### Key Entities

- **Plan**: id, nombre, precio mensual (CLP con IVA), límite de bodegas, recomendado, plan del que
  hereda. Cambian los precios de Standard y Premium.
- **Oferta Fundador**: activa (sí/no), texto de la insignia y texto de la línea, en ambos idiomas. Se
  asocia solo a Standard. Cuando está activa, el correo al owner de Standard la indica.
- **Contenido de la página Planes**: pierde el aviso de precios referenciales y el bloque de prueba;
  la convención de impuesto pasa de "+ IVA" a "IVA incluido"; su descripción para buscadores deja de
  decir "referenciales".

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El verificador de contenido de Planes (`planes-check.mjs`, actualizado) pasa sin FAIL
  y comprueba: Standard 11990, Premium 21990, anual = 10 × mensual, convención "IVA incluido" /
  "VAT included", ausencia del aviso referencial y del bloque de prueba, ítems de FR-006, FR-007 y
  FR-014 en su posición, Free sin "prueba"/"trial", paridad es/en de ítems y marcas, y "Varias
  empresas" solo en Premium y Próximamente. *(auto)*
- **SC-002**: Una prueba e2e en `/planes` (es y en, mensual y anual) encuentra los cuatro textos de
  precio de los escenarios 1 y 2 de US-1 con "IVA incluido" / "VAT included", y no encuentra "+ IVA",
  "+ VAT", "referenciales" ni "Reference prices", tampoco en la descripción de la página (FR-020).
  Sin JavaScript, `/planes` muestra los precios mensuales con "IVA incluido". *(auto)*
- **SC-003**: Una prueba e2e encuentra en la tarjeta Standard la insignia y la línea Fundador en
  mensual y en anual, en ambos idiomas, y ninguna cifra de cupos restantes en esa tarjeta. *(auto)*
- **SC-004**: El verificador comprueba que una sola bandera controla la insignia y la línea: con la
  bandera apagada, la función que entrega la oferta Fundador no devuelve ni la insignia ni la línea,
  y la tarjeta no lee esos textos por otro camino. *(auto)*
- **SC-005**: Una prueba e2e confirma que en `/planes` y `/en/plans` no existe el bloque de prueba de
  14 días (ni "14 días" ni "14 days" en la página). *(auto)*
- **SC-006**: Una prueba e2e confirma que "Todo lo de Free" y "Todo lo de Standard" no son ítems de la
  lista (`li`) y que su `font-weight` calculado es mayor que el de los ítems. *(auto)*
- **SC-007**: Una prueba e2e envía el formulario de interés de Standard en anual (con la ruta de
  correo simulada) y verifica que el resumen del diálogo y el precio enviado dicen "$119.900/año IVA
  incluido". Además verifica que el correo de Standard trae "Oferta Fundador: sí" y que el de
  Premium, o el de Standard con la oferta apagada, no trae esa línea (FR-021). *(auto)*
- **SC-008**: A 360 px de ancho, `/planes` no tiene desplazamiento horizontal y la insignia Fundador no
  se superpone al nombre del plan (prueba responsive). axe no reporta violaciones nuevas en `/planes`. *(auto)*
- **SC-009**: Una prueba e2e confirma que la FAQ "Precio" (es y en) no contiene "vienen pronto" /
  "coming soon" ni "referenciales" / "reference", y enlaza a Planes. *(auto)*
- **SC-010**: El build termina limpio y la suite e2e completa pasa. Una prueba e2e comprueba que se
  mantiene lo de FR-018: "Empezar gratis" enlaza a Google Play, los botones pagados abren el
  formulario, la opción Anual muestra "2 meses gratis" y los límites de bodegas son "1 bodega",
  "Hasta 3 bodegas" y "Bodegas ilimitadas". *(auto)*
- **SC-011 (manual)**: El owner revisa y aprueba el copy en inglés de la tabla de FR-019 y el copy en
  español contra el Principio I enmendado.
- **Lighthouse (Principio VI)**: en la vista previa de la rama, antes del merge, `/planes` móvil
  alcanza Performance ≥ 90, Accessibility ≥ 95 y SEO ≥ 95 (manual, no tiene número de SC).
- **SC-012 (manual)**: En escritorio y en celular, la línea Fundador se percibe destacada respecto
  del resto de la tarjeta y las dos insignias se leen sin esfuerzo.

### Trazabilidad requisito → criterio

| FR | Criterios |
|---|---|
| FR-001 | SC-001, SC-002 |
| FR-002 | SC-001, SC-002 |
| FR-003 | SC-001, SC-002, SC-007 |
| FR-004 | SC-001, SC-002 |
| FR-005 | SC-001, SC-002 |
| FR-006 | SC-001 |
| FR-007 | SC-001 |
| FR-008 | SC-001 |
| FR-009 | SC-003, SC-012 |
| FR-010 | SC-003, SC-012 |
| FR-011 | SC-004 |
| FR-012 | SC-003 |
| FR-013 | SC-001 |
| FR-014 | SC-001 |
| FR-015 | SC-006 |
| FR-016 | SC-001, SC-005 |
| FR-017 | SC-009 |
| FR-018 | SC-001, SC-010 |
| FR-019 | SC-001, SC-011 |
| FR-020 | SC-002 |
| FR-021 | SC-007 |

## Assumptions

- **S-1**: Los montos ($11.990, $119.900, $21.990, $219.900) son los que el owner cobra hoy fuera de
  la app, IVA incluido.
- **S-2**: El plan anual también se contrata hoy fuera de la app, porque Fundador aplica a mensual y
  anual.
- **S-3**: El owner lleva a mano la cuenta de los 100 Fundadores y apaga la oferta cuando se agotan.
- **S-4**: "Recibe primero todas las novedades" es una política comercial vigente del owner. No
  describe una función de la app, por eso no lleva "Próximamente".
- **S-5**: La respuesta del formulario ("Te contactamos para contarte cómo empezar") sigue siendo
  correcta, porque el owner gestiona el pago después del contacto.
- **S-6**: Los 30 días de Standard aplican como hoy lo hace la app. El sitio no detalla qué pasa al
  terminar.

## Out of Scope (no-objetivos)

- Pasarela de pago o pago en línea desde el sitio o la app (spec futura).
- Contador de cupos de Fundador o cualquier dato dinámico.
- Cambiar los textos o el destino de los botones, el selector de periodicidad o los límites de
  bodegas.
- Cambiar los enlaces de Google Play (link de pruebas) o del panel web.
- Agregar preguntas frecuentes nuevas sobre Fundador, IVA o los 30 días.
- Mostrar montos en cualquier página distinta de Planes.
- Definir o publicar el plazo en que las novedades de Premium pasan a Standard.
