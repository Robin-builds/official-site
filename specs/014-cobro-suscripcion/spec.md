# Feature Specification: Cobro de suscripción de los planes pagados

**Feature Branch**: `014-cobro-suscripcion`

**Created**: 2026-12-12

**Status**: Draft

**Input**: User description: "Cobro de los planes pagados (Standard y Premium, mensual y anual, precios con IVA incluido de la spec 013) desde la página /planes vía Fintoc, según la constitución 7.0.0 (Principios I, II, IV, VI y VIII). El CTA del plan con cobro activo inicia un Checkout Session de Fintoc creado en una ruta de servidor; al volver, una página de retorno muestra el estado. Un webhook con firma verificada registra el pago en Supabase (store de billing) con idempotencia por constraint de BD; el estado de la suscripción solo lo escribe el servidor y deriva de un cobro pagado. Sin cuentas de usuario ni login en el sitio. Los planes sin cobro activo o en "Próximamente" mantienen el formulario de intención como fallback. La oferta Fundador debe respetarse en el monto cobrado."

## Problema y usuario

**Problema.** La página Planes (specs 009 y 013) muestra precios finales, pero el botón de un plan
pagado solo manda un correo de intención al owner, que después cobra y activa el plan a mano. Cada
paso manual es una venta que se enfría, un cobro que se puede equivocar o un plan que se activa
tarde. Además, nada garantiza hoy que quien tiene un plan pagado lo haya pagado ni que siga
pagándolo.

**Usuarios.**

- **Cliente**: dueño o encargado de un negocio que ya usa Almaceo (o lo va a usar) y quiere
  Standard o Premium. Contrata desde el celular, sin crear una cuenta en el sitio.
- **Owner**: necesita saber quién pagó, qué suscripciones están vigentes y enterarse de los cobros
  fallidos, sin conciliar a mano.
- **App de Almaceo** (Android y panel web): necesita saber qué plan corresponde a cada cuenta para
  habilitarlo.

**El fallo que esta spec existe para hacer imposible:** un plan pagado habilitado sin un cobro
real, o un cobro sin el plan que se pagó (Principio VIII).

## Términos

- **Cobro activo**: marca, por plan y periodicidad, que habilita el pago en línea. Sin ella, el
  botón abre el formulario de intención de la spec 013.
- **Checkout**: página de pago hospedada por el proveedor (Fintoc). El sitio no ve ni guarda
  datos de tarjeta ni de cuenta bancaria.
- **Medio de pago recurrente**: tarjeta, o PAC (débito automático en cuenta bancaria, disponible
  en 7 bancos de Chile). Es lo que el proveedor admite para suscripciones; la transferencia única
  no lo es.
- **Aviso del proveedor**: notificación firmada que el proveedor envía al servidor del sitio
  cuando un cobro se paga o falla, o cuando la suscripción cambia.
- **Correo de la cuenta**: el correo con que el cliente entra a la app de Almaceo. Es la llave
  que une el pago con la cuenta, porque el sitio no tiene login.
- **Plan vigente**: el plan que la app debe habilitar a una cuenta según el registro de cobros.

## Clarifications

### Session 2026-12-12

- Q: ¿La renovación es un cargo automático o un pago nuevo por período? → A: **Cargo
  automático.** El checkout inscribe un medio de pago recurrente (tarjeta o PAC) y el proveedor
  cobra solo cada mes o cada año. No hay pago por transferencia para planes pagados.
- Q: ¿Cómo llega el plan a la cuenta de Almaceo? → A: **De forma automática desde la app.** La
  app consulta el plan vigente del correo de la cuenta y lo habilita sola, sin que el owner
  intervenga. Los cambios en la app (otro repositorio) son una dependencia de esta spec; esta
  spec fija qué información expone el registro y con qué reglas.
- Q: ¿Cómo se cierra el cupo Fundador de 100? → A: **A mano, como hoy.** El owner apaga la oferta
  con la bandera de `src/content/planes.ts` y redespliega. Para que lo haga a tiempo, cada correo
  de suscripción Fundador nueva trae el número correlativo ("Fundador 87 de 100").
- Q (derivada de la documentación del proveedor): la suscripción exige RUT, nombre y correo del
  cliente. → Se piden en el sitio antes del checkout y se envían al proveedor; el registro del
  sitio guarda solo el correo y la referencia del cliente en el proveedor (FR-017).

### Ajustes del plan (2026-12-12)

Hallazgos de `/speckit-plan` (ver [research.md](research.md)) que precisan la spec sin cambiar
las decisiones del owner:

- **Activación**: la base de la app ya tiene el modelo de planes, con "registrar pago" y la
  consulta del plan vigente. La activación automática se logra registrando el pago ahí: **la app
  no requiere cambios** (R1). La respuesta de arriba sobre "cambios en la app" queda sin efecto.
- **Reintentos**: el proveedor reintenta solo, hasta 5 veces. El plan se mantiene con un margen
  de cobro de 7 días y se cancela al agotarse los reintentos (FR-025, FR-026; R6, R7).
- **Fundador**: el registro ya impide superar el cupo de 100; la bandera del sitio solo muestra u
  oculta la oferta (FR-028; R11).
- **Correos al cliente**: requieren verificar `almaceo.cl` en el servicio de correo (R12).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Contratar Standard o Premium con cobro automático (Priority: P1)

El cliente elige plan y periodicidad, toca el botón, escribe su correo de cuenta, RUT y nombre,
revisa el resumen, inscribe su tarjeta o PAC en el checkout del proveedor y vuelve a una página
que le dice si el primer cobro se confirmó, está en proceso o no se hizo.

**Why this priority**: es el núcleo; sin esto no hay cobro en línea.

**Independent Test**: con el proveedor en modo de prueba, contratar cada una de las 4
combinaciones plan × periodicidad y verificar el monto cobrado, la periodicidad del cargo y el
estado mostrado en la página de retorno.

**Acceptance Scenarios**:

1. **Given** Standard mensual tiene cobro activo, **When** el cliente toca "Quiero el plan
   Standard", completa correo, RUT y nombre válidos y confirma, **Then** llega al checkout con
   un cargo de $11.990 cada mes.
2. **Given** Anual está seleccionado, **When** contrata Standard, **Then** el cargo es de
   $119.900 cada año (10 meses), no mensual.
3. **Given** el primer cobro se confirmó, **When** el cliente vuelve al sitio, **Then** ve "Pago
   confirmado" con plan, periodicidad, próxima fecha de cobro y el correo parcialmente oculto
   (sin monto, Principio I; el monto llega en el correo de confirmación).
4. **Given** el cliente volvió pero el cobro no se confirma aún (por ejemplo, PAC en
   inscripción), **When** ve la página, **Then** dice "Pago en proceso", nunca "confirmado", y
   cambia sola cuando llega la confirmación.
5. **Given** el cliente canceló o el medio fue rechazado, **When** vuelve, **Then** la página
   dice que no se cobró nada y ofrece reintentar o escribir al owner.

---

### User Story 2 - Registro de cobros íntegro (Priority: P1)

Ninguna suscripción figura vigente sin un cobro pagado, ningún aviso cuenta dos veces y nadie
fuera del servidor puede cambiar el registro.

**Why this priority**: Principio VIII, NON-NEGOTIABLE. Sin esto la historia 1 no se publica.

**Independent Test**: enviar al servidor una batería de avisos de prueba (válido, repetido,
desordenado, sin firma, con firma inválida, "checkout terminado" sin cobro) e intentar escribir
el registro con credenciales públicas; comparar el estado resultante con el esperado.

**Acceptance Scenarios**:

1. **Given** un aviso sin firma o con firma inválida, **When** llega, **Then** se rechaza como no
   autorizado y el registro no cambia.
2. **Given** un aviso ya procesado, **When** llega de nuevo, **Then** se responde con éxito y el
   registro no cambia.
3. **Given** llega solo el aviso de "checkout terminado", **When** se procesa, **Then** la
   suscripción queda pendiente, no activa.
4. **Given** llega el aviso de cobro pagado, **When** se procesa, **Then** la suscripción queda
   activa con su período pagado.
5. **Given** cualquier cliente o código del navegador, **When** intenta crear o modificar una
   suscripción o un cobro, **Then** el registro lo impide.

---

### User Story 3 - La app habilita el plan pagado sola (Priority: P1)

Tras el primer cobro confirmado, la cuenta de Almaceo con ese correo tiene el plan contratado sin
que el owner haga nada; si la suscripción se cancela, la app deja de habilitarlo.

**Why this priority**: elegida en la aclaración; cobrar sin entregar el plan viola el Principio
VIII.

**Independent Test**: pagar en modo de prueba con el correo de una cuenta de prueba y verificar
que la consulta de plan vigente para esa cuenta devuelve el plan correcto; cancelar y verificar
que vuelve a Free.

**Acceptance Scenarios**:

1. **Given** una suscripción pasa a activa, **When** la app consulta el plan vigente de esa
   cuenta, **Then** obtiene el plan otorgado (Premium si es Fundador) y la fecha hasta la que
   está pagado.
2. **Given** una suscripción con pago pendiente, **When** la app consulta, **Then** sigue
   obteniendo el plan pagado hasta que se cancele.
3. **Given** una suscripción cancelada o inexistente, **When** la app consulta, **Then** obtiene
   Free.
4. **Given** una cuenta con sesión en la app, **When** consulta, **Then** solo obtiene el plan de
   su propio correo; nunca el de otro.
5. **Given** se confirma un pago con un correo que no corresponde a ninguna cuenta de Almaceo,
   **When** se procesa, **Then** el owner recibe un aviso para resolverlo y la suscripción queda
   esperando a que exista esa cuenta (al crearla con ese correo, la app habilita el plan).

---

### User Story 4 - Renovación automática y cobros fallidos (Priority: P2)

Cada mes o año el proveedor cobra solo. Si un cobro falla, el cliente conserva el plan durante
los reintentos y recibe aviso; si se agotan, la suscripción se cancela.

**Why this priority**: sin esto el registro miente al primer vencimiento. Depende de la historia
2.

**Independent Test**: en modo de prueba, simular una renovación pagada y una fallida hasta
agotar los reintentos; verificar estados y correos.

**Acceptance Scenarios**:

1. **Given** una suscripción activa vence, **When** la renovación se paga, **Then** el período se
   extiende un mes o un año.
2. **Given** la renovación falla, **When** llega el aviso, **Then** la suscripción queda "con
   pago pendiente", el plan sigue habilitado y se avisa al cliente y al owner.
3. **Given** "con pago pendiente", **When** el proveedor agota sus reintentos sin cobro, **Then**
   la suscripción queda cancelada, la app vuelve a Free y se avisa a ambos.
4. **Given** "con pago pendiente", **When** un reintento se paga, **Then** vuelve a activa.

---

### User Story 5 - Oferta Fundador cobrada como se promete (Priority: P2)

Mientras la oferta está encendida, quien contrata Standard paga el precio de Standard, queda
marcado Fundador y recibe Premium para siempre mientras mantenga la suscripción activa.

**Why this priority**: la oferta ya está publicada (spec 013); cobrarla mal es una afirmación
falsa (Principio I).

**Independent Test**: con la bandera encendida y apagada, contratar Standard y verificar monto,
marca Fundador, plan otorgado y número correlativo en el correo al owner.

**Acceptance Scenarios**:

1. **Given** la bandera Fundador está encendida, **When** se confirma el primer cobro de una
   suscripción Standard, **Then** queda marcada Fundador, con el monto de Standard y plan
   otorgado Premium.
2. **Given** se confirma una suscripción Fundador, **When** se avisa al owner, **Then** el correo
   dice "Fundador N de 100", con N = cantidad de suscripciones Fundador confirmadas.
3. **Given** se otorgaron los 100 cupos, **When** alguien paga Standard (aunque la bandera siga
   encendida), **Then** no queda marcado Fundador y el plan otorgado es Standard; con la bandera
   apagada, además, la tarjeta no muestra la oferta.
4. **Given** un Fundador renueva, **When** se paga la renovación, **Then** conserva la marca y
   Premium.
5. **Given** un Fundador cuya suscripción se canceló, **When** vuelve a contratar, **Then** la
   nueva suscripción no es Fundador, aunque la bandera siga encendida.

---

### User Story 6 - Respaldo con el formulario de intención (Priority: P3)

Sin cobro activo, o si el checkout no puede crearse, el cliente puede dejar sus datos como hoy.

**Why this priority**: es el comportamiento actual y la red de seguridad.

**Independent Test**: desactivar el cobro de una combinación y simular la caída del proveedor;
verificar que en ambos casos se ofrece el formulario de intención y no se cobra nada.

**Acceptance Scenarios**:

1. **Given** Premium anual sin cobro activo, **When** el cliente toca su botón, **Then** se abre
   el formulario de intención actual.
2. **Given** el checkout no puede crearse, **When** el cliente confirma, **Then** ve un mensaje
   claro y la opción del formulario de intención.

### Edge Cases

- El cliente paga y cierra la pestaña: el cobro se registra igual por el aviso y recibe la
  confirmación por correo.
- Los avisos llegan en desorden (el de cobro pagado antes que el de checkout terminado): el estado
  final es el mismo que en orden.
- Inscripción PAC que tarda días: la página de retorno, pasado su tiempo de espera, dice que la
  confirmación llegará por correo; la app no habilita el plan hasta el cobro pagado.
- El mismo correo intenta contratar teniendo una suscripción activa o con pago pendiente: no se
  inicia otro checkout; se le dice cómo cambiar de plan (escribiendo al owner).
- Dos checkouts abiertos para el mismo correo: como máximo uno termina en suscripción vigente; el
  segundo pago confirmado no crea otra suscripción, queda registrado como duplicado y se avisa al
  owner para que lo devuelva y cancele en el panel del proveedor (FR-019, FR-032).
- El navegador envía otro monto, plan o marca Fundador: el servidor los ignora y calcula desde la
  fuente única de precios.
- El owner cambia un precio con un checkout abierto: se cobra el precio con que se creó ese
  checkout; las suscripciones existentes conservan su monto.
- La página de retorno se abre con un identificador inventado o ajeno: no muestra datos de otro
  cliente (como máximo el correo parcialmente oculto).
- RUT inválido (dígito verificador incorrecto): se rechaza en el sitio antes del checkout.
- Correo con mayúsculas o espacios: se normaliza (minúsculas, sin espacios) antes de guardarlo y
  antes de compararlo con la cuenta de la app.
- Versión en inglés: todo el flujo propio está en inglés; antes de entrar se avisa que el checkout
  del proveedor puede estar en español.
- JavaScript desactivado: el botón pago conserva el respaldo actual por WhatsApp; sin JavaScript
  no se inicia cobro.

## Requirements *(mandatory)*

### Functional Requirements

**Inicio del cobro**

- **FR-001**: Cada combinación plan pagado × periodicidad MUST tener una marca de cobro activo en
  un solo lugar del contenido. Con la marca, su botón inicia el cobro; sin ella, abre el
  formulario de intención actual.
- **FR-002**: Antes del checkout, el sitio MUST pedir correo de la cuenta, RUT y nombre;
  validarlos (formato de correo, dígito verificador del RUT, nombre no vacío) y mostrar un resumen
  con plan, periodicidad, monto con IVA incluido, frecuencia del cargo y, si aplica, la oferta
  Fundador.
- **FR-003**: El monto, el plan, la periodicidad y la marca Fundador MUST calcularse en el
  servidor desde `src/content/planes.ts`; los valores de ese tipo que envíe el navegador MUST
  ignorarse.
- **FR-004**: El cargo recurrente MUST ser exactamente el monto de la tarjeta: precio mensual cada
  mes, o 10 veces el precio mensual cada año.
- **FR-005**: El checkout MUST ofrecer solo medios de pago recurrentes (tarjeta y PAC).
- **FR-006**: MUST NOT iniciarse un cobro para el plan Free, para una combinación sin cobro activo
  ni para nada marcado "Próximamente".
- **FR-007**: MUST NOT iniciarse un checkout para un correo con una suscripción activa o con pago
  pendiente; el cliente MUST ver cómo cambiar de plan.
- **FR-008**: Si el checkout no puede crearse, el cliente MUST ver un mensaje en su idioma y la
  opción del formulario de intención, y MUST NOT quedar ningún cobro iniciado.

**Página de retorno**

- **FR-009**: La página de retorno MUST mostrar exactamente uno de: "Pago confirmado", "Pago en
  proceso" o "No se realizó el cobro", según el registro de cobros, nunca por la sola llegada del
  cliente a la página.
- **FR-010**: En "Pago en proceso" MUST actualizarse sola, consultando el estado durante un máximo
  de 2 minutos; después MUST decir que la confirmación llegará por correo.
- **FR-011**: En "Pago confirmado" MUST mostrar plan, periodicidad, próxima fecha de cobro (sin
  montos: el Principio I solo permite montos en la página Planes; el monto va en el correo),
  correo parcialmente oculto (p. ej. `ro***@gmail.com`) y que el plan se habilita en la app al
  entrar con ese correo.
- **FR-012**: La página de retorno MUST declarar que no se indexa y MUST NOT aparecer en el mapa
  del sitio ni en la navegación.

**Registro de cobros (Principio VIII)**

- **FR-013**: Todo aviso sin firma válida del proveedor MUST rechazarse como no autorizado sin
  cambiar el registro.
- **FR-014**: Cada aviso MUST procesarse como máximo una vez; un repetido MUST responder éxito sin
  cambiar el registro. La unicidad MUST garantizarla una restricción del propio registro, no la
  lógica de la aplicación.
- **FR-015**: Una suscripción MUST pasar a activa solo con un aviso de cobro pagado; "checkout
  terminado" por sí solo la deja pendiente.
- **FR-016**: Solo el servidor que procesa los avisos MUST poder crear o modificar suscripciones y
  cobros; ninguna credencial pública ni de cliente MUST poder escribirlos.
- **FR-017**: El registro MUST guardar por suscripción: correo normalizado, referencia del cliente
  y de la suscripción en el proveedor, plan contratado, periodicidad, monto, estado (pendiente, activa, con pago pendiente, cancelada) y período pagado
  (desde–hasta); el plan otorgado y la marca Fundador MUST poder consultarse en el mismo registro
  (los calcula el modelo de planes de la app); y por cobro: monto, fecha, resultado y referencia del proveedor. MUST NOT guardar
  RUT, nombre, datos de tarjeta o cuenta, ni datos de navegación.
- **FR-018**: El resultado final de procesar un conjunto de avisos MUST ser el mismo en cualquier
  orden de llegada.
- **FR-019**: Un correo MUST tener como máximo una suscripción activa o con pago pendiente a la
  vez, garantizado por el propio registro.

**Plan vigente para la app**

- **FR-020**: El registro MUST permitir consultar el plan vigente de un correo: plan otorgado y
  fecha hasta la que está pagado si la suscripción está activa o con pago pendiente; Free en
  cualquier otro caso.
- **FR-021**: Esa consulta MUST estar disponible solo para la app, y solo para el correo de la
  cuenta con sesión iniciada; MUST NOT permitir listar suscripciones ni consultar otro correo.
- **FR-022**: El sitio MUST NOT agregar rutas de servidor para esta consulta (Principio IV: solo
  checkout y aviso del proveedor); la app la hace contra el registro con las reglas de FR-021.
- **FR-023**: Un pago confirmado cuyo correo no corresponde a una cuenta existente MUST avisarse al
  owner; la suscripción MUST quedar vigente para ese correo, de modo que la app habilite el plan
  cuando se cree la cuenta con ese correo.

**Renovación y fallos**

- **FR-024**: Cada renovación pagada MUST extender el período pagado en un mes o un año según la
  periodicidad.
- **FR-025**: Un cobro de renovación fallido MUST dejar la suscripción con pago pendiente,
  mantener habilitado el plan y avisar al cliente (con el enlace para pagar) y al owner. El plan
  pagado MUST seguir habilitado hasta 7 días después del fin del período pagado (margen de
  cobro), para cubrir la demora del PAC y los reintentos.
- **FR-026**: Los reintentos son los automáticos del proveedor (hasta 5). Cuando se agotan sin
  cobro, la suscripción MUST quedar cancelada en el registro y en el proveedor (para que no
  genere más cobros), la cuenta MUST volver a Free y se MUST avisar a ambos. El calendario real de
  reintentos MUST medirse en modo de prueba y, si supera el margen, ajustarse el margen.
- **FR-027**: Un reintento pagado MUST volver la suscripción a activa.

**Fundador**

- **FR-028**: Una suscripción Standard MUST quedar marcada Fundador al confirmarse su primer
  cobro, con el monto de Standard y plan otorgado Premium, mientras queden cupos. El registro MUST
  impedir otorgar más de 100, aunque dos pagos se confirmen a la vez. La bandera del sitio solo
  controla si la oferta se muestra; al apagarla, el owner fija el cupo en lo ya otorgado.
- **FR-029**: La marca Fundador MUST conservarse en las renovaciones y MUST NOT trasladarse a una
  suscripción nueva del mismo correo tras una cancelación.
- **FR-030**: El correo al owner de cada suscripción Fundador MUST incluir "Fundador N de 100", con
  N contado desde el registro.

**Avisos por correo**

- **FR-031**: El cliente MUST recibir correo, en el idioma en que contrató, al confirmarse el
  primer cobro, al fallar un cobro y al cancelarse la suscripción.
- **FR-032**: El owner MUST recibir correo por cada suscripción nueva (con "Oferta Fundador: sí" y
  "Fundador N de 100" cuando aplique), cada cobro fallido, cada cancelación, cada pago de un correo
  sin cuenta y cada pago duplicado.
- **FR-033**: Los correos y la página de retorno MUST indicar que para cancelar, cambiar de plan o
  pedir una devolución se escribe al owner.

**Contenido, idioma y medición**

- **FR-034**: Todo texto nuevo (formulario, resumen, página de retorno, errores, correos) MUST
  existir en español e inglés en `src/content/`, con tuteo y sin jerga técnica.
- **FR-035**: La medición de clics de Planes MUST conservar su esquema (plan, periodicidad, tipo,
  idioma) y distinguir "cobro" de "intención" en el tipo; MUST NOT medir correo, RUT, nombre ni
  montos.

### Key Entities

- **Suscripción**: correo de una cuenta + plan + periodicidad, con estado, período pagado, plan
  otorgado y marca Fundador. Como máximo una vigente por correo.
- **Cobro**: cada cargo de una suscripción (primero o renovación) con monto, fecha y resultado.
- **Aviso del proveedor**: cada notificación recibida, identificada de forma única; evita procesar
  dos veces y sirve de auditoría.
- **Intento de checkout**: el checkout creado para un correo, plan, periodicidad y monto; la página
  de retorno lo usa para saber qué mostrar y caduca sin cobro si no se completa.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** *(manual, modo test de Fintoc)*: En modo de prueba del proveedor, las 4 combinaciones plan ×
  periodicidad, con bandera Fundador encendida y apagada (8 casos), cobran exactamente el monto de
  la tarjeta y con la frecuencia correcta: 8/8.
- **SC-002** *(auto)*: En la batería de avisos (válidos, repetidos, desordenados, sin firma,
  con firma inválida, checkout terminado sin cobro): 0 suscripciones activas sin cobro pagado, 0
  avisos procesados dos veces y el 100 % de los avisos sin firma válida rechazados sin cambio. La
  prueba corre en cada integración y bloquea la publicación si falla.
- **SC-003** *(auto, SQL en el repo de la app)*: Con credenciales públicas o de cliente, el 100 % de los intentos de
  escribir suscripciones o cobros falla.
- **SC-004** *(auto, SQL en el repo de la app)*: Con la sesión de una cuenta de prueba, la consulta de plan vigente
  devuelve el plan correcto en los 4 estados (pendiente, activa, con pago pendiente, cancelada) y
  el 100 % de los intentos de leer otro correo o listar suscripciones falla.
- **SC-005** *(auto)*: Ningún botón de Free, de una combinación sin cobro activo o de algo
  "Próximamente" puede iniciar un cobro (prueba sobre el contenido y sobre el servidor).
- **SC-006** *(auto)*: La página de retorno muestra "Pago confirmado" a más tardar 10
  segundos después de que el registro marca la suscripción activa.
- **SC-007** *(manual, Lighthouse móvil)*: `/planes` en ambos idiomas mantiene Performance ≥
  90, Accessibility ≥ 95 y SEO ≥ 95; la página de retorno alcanza Accessibility ≥ 95 y Performance
  ≥ 80 y declara no indexarse.
- **SC-008** *(auto)*: 360 px sin scroll horizontal en el formulario del plan y la página de
  retorno, en tema claro y oscuro, ambos idiomas.
- **SC-009** *(manual, pendiente de producción)*: El cliente completa la contratación, desde tocar
  el botón hasta "Pago confirmado" con tarjeta, en menos de 3 minutos. Sin medición automatizada:
  se verifica con una contratación real en producción.
- **SC-010** *(manual, pendiente de producción)*: Durante el primer mes, el owner no activa ningún
  plan a mano para las combinaciones con cobro activo. Se verifica revisando el registro contra
  los cobros del panel del proveedor.

### Trazabilidad requisito → criterio

| FR | Criterios | Verificación |
|---|---|---|
| FR-001 | SC-005 | contenido |
| FR-002 | SC-008 | checkout |
| FR-003 | SC-001 | checkout |
| FR-004 | SC-001 | checkout |
| FR-005 | SC-001 | checkout |
| FR-006 | SC-005 | contenido |
| FR-007 | — | SQL (repo app) |
| FR-008 | — | checkout |
| FR-009 | SC-006 | retorno |
| FR-010 | SC-006 | retorno |
| FR-011 | SC-006 | retorno |
| FR-012 | SC-007 | retorno |
| FR-013 | SC-002 | webhook |
| FR-014 | SC-002 | webhook + SQL |
| FR-015 | SC-002 | SQL (repo app) |
| FR-016 | SC-003 | SQL (repo app) |
| FR-017 | — | SQL (repo app) |
| FR-018 | SC-002 | SQL (repo app) |
| FR-019 | — | SQL (repo app) |
| FR-020 | SC-004 | SQL (repo app) |
| FR-021 | SC-004 | SQL (repo app) |
| FR-022 | — | rutas de API |
| FR-023 | SC-004 | SQL (repo app) |
| FR-024 | SC-002 | SQL (repo app) |
| FR-025 | SC-002 | SQL (repo app) |
| FR-026 | SC-002 | SQL (repo app) |
| FR-027 | SC-002 | SQL (repo app) |
| FR-028 | SC-001 | SQL (repo app) |
| FR-029 | SC-001 | SQL (repo app) |
| FR-030 | SC-001 | SQL + correo |
| FR-031 | — | correos |
| FR-032 | — | correos |
| FR-033 | SC-006 | retorno + correos |
| FR-034 | — | build + revisión de copy |
| FR-035 | — | medición |

Un requisito sin fila en esta tabla no está listo; la prueba de trazabilidad del plan MUST fallar
si alguno queda sin cobertura.

## Assumptions

- Las 4 combinaciones parten con cobro activo; el owner puede desactivar cualquiera (FR-001).
- Montos de la spec 013 sin cambios: Standard $11.990/mes o $119.900/año; Premium $21.990/mes o
  $219.900/año; IVA incluido.
- La app de Almaceo (Android y panel web) **no requiere cambios**: ya consulta el plan vigente de
  la cuenta con sesión iniciada y ya tiene la acción de "registrar pago" que hoy usa el owner. El
  cobro automático usa esa misma acción (ajuste del plan, research R1). FR-020 y FR-021 se
  verifican contra esa consulta existente.
- El registro de cobros vive en la base de la app; su migración se versiona en el repositorio de
  la app, que es dueño de esa base (research R2).
- La oferta Fundador se deja de mostrar a mano (aclaración); el tope de 100 lo garantiza el
  registro (FR-028), así que no se puede vender el cupo 101.
- Los correos al cliente requieren verificar el dominio `almaceo.cl` en el servicio de correo; los
  correos al owner funcionan sin eso (research R12).
- Cancelaciones, cambios de plan y devoluciones los gestiona el owner en el panel del proveedor;
  el registro se actualiza con el aviso correspondiente.
- Los correos usan el mismo servicio que Contacto y el formulario de intención.
- RUT y nombre se piden porque el proveedor los exige para suscripciones; viajan al proveedor y no
  se guardan en el registro del sitio.

## Out of Scope (no-objetivos)

- Login, cuentas de usuario o portal de autogestión en el sitio (cancelar, cambiar plan, cambiar
  medio de pago): todo por el owner (Principio IV).
- Pagos únicos o por transferencia para planes pagados.
- Ocultar la oferta Fundador automáticamente al completarse el cupo (se oculta a mano; el tope lo
  garantiza el registro).
- Boletas, facturas o integración con el SII (Principio I).
- Cupones o descuentos distintos de la oferta Fundador; prorrateo al cambiar de plan.
- Cambios de montos o del copy de las tarjetas, salvo lo que exija el flujo de cobro.
- Cobro dentro de la app Android (Google Play Billing).
- Cambios en la app Android o en el panel web: la app ya muestra y aplica el plan con su modelo
  actual.
