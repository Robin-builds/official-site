<!--
Sync Impact Report
- Versión: 7.0.0 → 7.1.0 (MINOR: se amplía materialmente el Principio IV con el reenvío del
  panel web bajo el dominio del sitio. Spec 016-dashboard-almaceo, sesión 2026-12-16, aprobada
  por el owner)
- Principios modificados:
  - IV. Simplicidad: el sitio puede reenviar `/dashboard`, `/dashboard/*` y `/dashboard-static/*`
    al dashboard de Almaceo. El reenvío no es una ruta de servidor con lógica. Se MANTIENE la
    prohibición de cuentas de usuario: el sitio MUST NOT implementar login, leer la sesión,
    guardar datos del panel ni compartir código con él. Agregar otra ruta reenviada requiere una
    spec.
- Restricciones técnicas: la independencia del dashboard se mantiene en código y dependencias; se
  aclara que el sitio solo lo reenvía en las rutas del Principio IV.
- Plantillas: sin cambios (leen la constitución en tiempo de ejecución).
- Impacto en specs existentes: 016-dashboard-almaceo queda habilitada para implementar. 001–015 sin
  cambios.
- TODOs: ninguno

Sync Impact Report anterior
- Versión: 6.0.0 → 7.0.0 (MAJOR: se redefine el Principio IV —el sitio deja de ser
  estático puro— y se agrega el Principio VIII "Integridad del cobro"; el cobro de
  suscripción pasa a vivir en el sitio vía Fintoc. Spec 014-cobro-suscripcion, sesión
  2026-12-08)
- Principios modificados:
  - I. Veracidad del contenido: el cobro de los planes deja de gestionarse solo fuera de
    la app; el sitio ahora inicia y registra el cobro vía Fintoc. Lo que el checkout
    ofrece MUST ser verdadero y funcionar; un plan en "Próximamente" no inicia cobro.
  - II. Una conversión principal por página: en Planes, el CTA del plan recomendado pasa
    de abrir el formulario de intención a iniciar la suscripción (checkout de Fintoc). El
    formulario de intención queda como fallback para planes sin cobro activo.
  - IV. Simplicidad: el sitio deja de ser estático puro. Se permite Supabase como store de
    billing y rutas de servidor para iniciar el Checkout Session y recibir el webhook de
    Fintoc. Se MANTIENE la prohibición de cuentas de usuario (opción A): sin login ni auth
    de cliente en el sitio.
  - VI. Performance como requisito: las metas Lighthouse se declaran sobre las páginas
    públicas estáticas; la página de retorno post-checkout tiene su propio umbral.
- Principios añadidos:
  - VIII. Integridad del cobro (NON-NEGOTIABLE): el estado de suscripción deriva de un
    cobro pagado; idempotencia por constraint de BD; webhook con firma verificada; el
    estado lo escribe solo el servidor, nunca el cliente.
- Restricciones técnicas: + Supabase como store de billing; + FINTOC_SECRET_KEY y
  FINTOC_WEBHOOK_SECRET en env de Vercel (MUST NOT en código ni repo); + verificación de
  la API de Fintoc contra el SDK instalado.
- Plantillas: sin cambios (leen la constitución en tiempo de ejecución).
- Impacto en specs existentes: 013-planes-fundador se mantiene; nace 014-cobro-suscripcion
  (el botón de intención de 009/013 convive como fallback).
- TODOs: ninguno

Sync Impact Report anterior
- Versión: 5.0.2 → 6.0.0 (MAJOR: se redefine la excepción "Planes" del Principio I, spec
  013-planes-fundador, sesión 2026-12-07)
- Principios modificados:
  - I. Veracidad del contenido: la página Planes pasa de montos referenciales a precios finales con
    IVA incluido. Se elimina la exigencia del aviso "Precios referenciales, pueden cambiar" y la
    prohibición de decir que hoy se puede contratar un plan pago (el pago lo gestiona el owner fuera
    de la app). Las condiciones comerciales (p. ej. la oferta Fundador) MUST ser compromisos vigentes
    y retirarse cuando dejen de estarlo. Se mantienen "Próximamente" para funciones que no existen y
    la prohibición de montos fuera de Planes.
- Principios sin cambios: II (conversión de Planes = botón del plan recomendado que abre el
  formulario de intención) y IV (ruta del formulario de intención).
- Plantillas: sin cambios (leen la constitución en tiempo de ejecución).
- Impacto en specs existentes: 009-planes-pricing (aviso referencial, convención "+ IVA", bloque de
  prueba de 14 días y su verificador planes-check.mjs) queda reemplazada en esos puntos por
  013-planes-fundador. La FAQ "Precio" (src/content/preguntas.ts) debe dejar de decir que los planes
  pagados "vienen pronto".
- TODOs: ninguno

Sync Impact Report anterior
- Versión: 5.0.1 → 5.0.2 (PATCH: cambio de nombre del producto, spec 012-rebrand-almaceo, sesión
  2026-12-07)
- Cambios: el producto pasa de "Almacea" a "Almaceo" en el título y en el Principio II (Contacto).
  Ninguna regla cambia de sentido. Se conservan los mismos identificadores reales con el nombre
  original (repo, proyecto Vercel, plantilla y dashboard) que lista el informe anterior.
- Plantillas: sin cambios.
- TODOs: ninguno

Sync Impact Report anterior
- Versión: 5.0.0 → 5.0.1 (PATCH: cambio de nombre del producto, spec 011-rebrand-almacea, sesión
  2026-11-30)
- Cambios: el producto pasa de "StoreFlow" a "Almacea" en el título y en el Principio II (Contacto).
  Ninguna regla cambia de sentido. Se conservan los identificadores reales que aún llevan el nombre
  viejo: repo `Robin-builds/official-site`, proyecto Vercel `storeflow-official-site`, plantilla
  `Landing-pages-storeflow` y dashboard `stockflow-web`.
- Plantillas: sin cambios.
- TODOs: ninguno

Sync Impact Report anterior
- Versión: 4.0.0 → 5.0.0 (MAJOR: se redefinen los Principios I, II y IV para la página "Planes",
  spec 009-planes-pricing, sesión 2026-11-16)
- Principios modificados:
  - I. Veracidad del contenido: excepción para la página Planes, que puede mostrar montos
    referenciales con el aviso "Precios referenciales, pueden cambiar"; las funciones que hoy no
    existen en la app se muestran como "Próximamente". Fuera de Planes siguen prohibidos los montos.
  - II. Una conversión principal por página: nueva excepción "Planes" (conversión principal = botón
    del plan recomendado, que abre el formulario de intención). Se corrige el encabezado de
    excepciones, que aún decía "contacto por WhatsApp" aunque Contacto ya envía por correo.
  - IV. Simplicidad: segunda ruta de servidor permitida (formulario de intención de planes, envía
    correo y no guarda datos); se aprueba una herramienta de medición liviana, sin datos personales,
    solo para contar clics de los botones de planes.
- Restricciones técnicas: la ruta de planes reutiliza RESEND_API_KEY y CONTACT_TO_EMAIL.
- Secciones añadidas/eliminadas: ninguna
- Plantillas: no requieren cambios (leen la constitución en tiempo de ejecución).
- Impacto en specs existentes: 009-planes-pricing queda habilitada; 006-contacto sin cambios.
  La FAQ "Precio" (src/content/preguntas.ts) puede seguir sin montos y enlazar a Planes.
- TODOs: ninguno

Sync Impact Report anterior
- Versión: 3.1.0 → 4.0.0 (MAJOR: se redefine el Principio IV; el sitio deja de ser 100% estático
  para el formulario de Contacto, sesión 2026-11-15)
- Principios modificados:
  - IV. Simplicidad: excepción única para la ruta `/api/contact`, que envía el formulario de
    Contacto por correo al owner con Resend. Sigue prohibido guardar los datos.
  - II. Una conversión principal por página: en Contacto la CTA principal pasa a ser el envío del
    formulario por correo; el botón directo a WhatsApp y el QR siguen subordinados.
- Restricciones técnicas: + variables de entorno RESEND_API_KEY y CONTACT_TO_EMAIL.
- Impacto en specs existentes: 006-contacto (FR-004, FR-005, FR-010, SC-005) se actualiza.
- TODOs: ninguno

Sync Impact Report anterior
- Versión: 3.0.1 → 3.1.0 (MINOR: se amplía materialmente la excepción del Principio II con la
  página "Contacto", spec 006, sesión 2026-11-15)
- Principios modificados:
  - II. Una conversión principal por página: la excepción pasa de una página ("Sé partner") a
    dos ("Sé partner" y "Contacto"); en Contacto el objetivo primario es el envío del formulario
    que arma el mensaje de WhatsApp, y el botón directo y el QR quedan subordinados.
  - IV. Simplicidad: sin cambio de reglas; se aclara en su justificación que un formulario que
    solo arma un enlace en el navegador no envía datos.
- Secciones añadidas/eliminadas: ninguna
- Impacto en specs existentes: 005 FR-015 se lee con la nueva excepción; 006-contacto FR-010
  queda habilitado.
- TODOs: ninguno

Sync Impact Report anterior
- Versión: 3.0.0 → 3.0.1 (PATCH: la excepción del Principio II pasa de "Contadores" a "Sé partner",
  mismo significado; aclaración de la spec 005, sesión 2026-11-10)

Sync Impact Report anterior
- Versión: 2.0.0 → 3.0.0 (MAJOR: se redefine el Principio VII; el sitio pasa a ser bilingüe)
- Principios modificados:
  - VII. "Español de Chile, sin jerga" → "Español de Chile e inglés, sin jerga": español como
    idioma principal y fuente de verdad; inglés como traducción equivalente revisada por el owner
  - I. Veracidad: + la versión en inglés no puede afirmar nada que la española no afirme
  - III. Contenido separado: + cada texto existe en ambos idiomas en el mismo módulo
- Restricciones técnicas: + `lang` y hreflang por idioma; + `experimental.globalNotFound`
  permitido solo para la 404 global
- Impacto en specs existentes: 005-official-site se amplía con el sitio en inglés (US8, FR-025+).
- TODOs: ninguno

Sync Impact Report anterior
- Versión: 1.1.0 → 2.0.0 (MAJOR: se redefinen los Principios II y III, que pasan de "la página"
  a "cada página" de un sitio multipágina; cambia el alcance de toda la constitución)
- Título: "StoreFlow Landing Constitution" → "StoreFlow Sitio Oficial Constitution"
- Principios modificados:
  - I. Veracidad del contenido: + fuente de referencia (guía rápida del owner), + exclusiones
    explícitas ("quién hizo cada movimiento", escritura desde el panel web), + regla para guías
  - II. Una conversión principal → II. Una conversión principal por página (+ excepción Contadores)
  - III. Contenido separado de la presentación: contenido en varios archivos de `src/content/`;
    URLs siguen en una sola constante
  - IV. Simplicidad: "la página" → "el sitio"; sin CMS, buscador con backend ni cuentas
  - V. Mobile-first y accesible: + menú de navegación operable con teclado; aplica a cada página
  - VI. Performance como requisito: metas por página
  - VII. Español de Chile, sin jerga: + regla para términos que aparecen en pantalla en la app
- Secciones añadidas: ninguna (se amplían "Restricciones técnicas" y "Flujo de desarrollo")
- Secciones eliminadas: ninguna
- Impacto en specs existentes:
  - 001–004 (heredadas de la landing): siguen válidas como base; sus reglas "de la página" se leen
    como "de Inicio".
  - 005-official-site: FR-005 y Assumptions actualizados: el sitio vive en un proyecto propio
    (este clon), repo `Robin-builds/official-site`, Vercel `storeflow-official-site`.
- Plantillas: no requieren cambios (leen la constitución en tiempo de ejecución).
- TODOs: ninguno
-->

# Almaceo Sitio Oficial Constitution

## Core Principles

### I. Veracidad del contenido (NON-NEGOTIABLE)
- Todo lo que el sitio afirma MUST existir hoy en la app publicada en Google Play.
- La guía rápida del owner (`specs/005-official-site/fuentes/guia-rapida.md`) es fuente de
  referencia de funcionalidades. Una afirmación que no esté en la guía MUST verificarse contra la
  app publicada antes de publicarse. Si la guía y la app difieren, manda la app.
- MUST NOT incluir métricas de tracción, testimonios, logos de clientes, sellos de prensa ni precios
  que no sean reales y verificables.
- Excepción "Planes": solo la página Planes puede mostrar montos, y MUST ser los precios finales que
  el owner cobra hoy por cada plan, con el IVA incluido y dicho junto al precio. No requiere aviso de
  precios referenciales. Puede decir que los planes pagados se contratan hoy; el cobro lo inicia y registra el
  sitio vía Fintoc (ver Principio VIII). Lo que el checkout ofrezca MUST ser verdadero y
  funcionar; un plan marcado "Próximamente" MUST NOT iniciar cobro. Las condiciones comerciales que muestre (ofertas, cupos, beneficios) MUST ser compromisos
  vigentes del owner y MUST retirarse cuando dejen de estarlo. MUST marcar como "Próximamente" toda
  función de un plan que hoy no exista en la app publicada. Ninguna otra página MUST mostrar montos.
- La sección de testimonios MUST renderizarse solo si el array `testimonios` contiene datos reales.
- Funcionalidades fuera de alcance (órdenes de compra, facturación/boletas/DTE/SII, iPhone, alertas
  por WhatsApp, importación desde Excel, integraciones, precios con montos fuera de la página
  Planes) MUST NOT mencionarse ni
  insinuarse. Si una FAQ las toca, la respuesta MUST decir con honestidad que hoy no están disponibles.
- MUST NOT afirmarse que la app muestra quién hizo cada movimiento mientras la app no lo muestre.
- El panel web es de solo lectura: MUST NOT insinuarse que desde la web se registran movimientos,
  se crean productos o se gestionan usuarios o bodegas.
- Las guías de uso MUST describir pasos que existen hoy en la app, en el orden en que la app los pide.
- La versión en inglés MUST NOT afirmar nada que la versión en español no afirme. Si la app no
  está disponible en inglés, el sitio en inglés MUST decirlo.

**Justificación:** el canal de crecimiento son los contadores, cuya confianza es el activo principal.
Una afirmación falsa en el sitio invalida toda la estrategia de canal.

### II. Una conversión principal por página
- Cada página MUST tener un solo objetivo primario: instalar la app desde Google Play ("Pruébala gratis").
- Excepciones: estas páginas tienen otro objetivo primario:
  - "Sé partner" (antes Contadores): el contacto por WhatsApp.
  - "Contacto": su CTA principal es el envío del formulario, que manda los datos del visitante
    por correo a Almaceo. El botón directo a WhatsApp y el código QR MUST ser visualmente
    subordinados a ese envío.
  - "Planes": su CTA principal es el botón del plan recomendado (Standard), que inicia la
    suscripción (checkout hospedado de Fintoc). El formulario de intención queda como fallback
    para planes sin cobro activo. Los botones de los otros planes (incluido "Empezar gratis", que
    va a Google Play) MUST ser visualmente subordinados a ese botón.
- Las CTA secundarias (por ejemplo "Ver cómo funciona", "Ver la guía") MUST ser visualmente
  subordinadas a la principal de esa página.
- Los enlaces del menú de navegación y del pie no cuentan como CTA y MUST NOT competir visualmente
  con la CTA principal.
- Accesos utilitarios para usuarios existentes (Ingresar) no cuentan como conversión y MUST ser
  visualmente secundarios.
- Todas las URLs de destino externas MUST vivir en una sola constante en `src/content/`; ningún
  componente MUST tener URLs externas hardcodeadas.

**Justificación:** cada página puede ser la puerta de entrada (se comparten por separado); el destino
cambia (prueba cerrada → producción) y no debe requerir buscar enlaces en el código.

### III. Contenido separado de la presentación
- Todo el copy, listas, FAQs, guías y URLs MUST vivir en `src/content/`. Se permite un archivo por
  página o tema; lo compartido (marca, navegación, pie, URLs) MUST vivir en un solo archivo común.
- Cada texto MUST existir en español e inglés en el mismo módulo, con un tipo que haga fallar el
  build si falta una traducción.
- Los componentes MUST recibir contenido por import o props; MUST NOT contener strings de copy visibles.
- Los tokens de diseño (colores, tipografía, radios, sombras, espaciado de secciones) MUST definirse
  en un solo lugar y ser compartidos por todas las páginas.
- Los tokens de marca se derivan del tema de la app Android (`ui/theme/`). Un cambio de paleta en la
  app MUST reflejarse en el sitio.

**Justificación:** el sitio se itera visualmente y en texto; cambiar una frase o un color no debe
implicar tocar JSX, y repartir el contenido por página evita un archivo inmanejable.

### IV. Simplicidad
- El sitio NO tiene cuentas de usuario: MUST NOT haber login, auth de cliente ni portal de
  autogestión en el sitio. El checkout lo hospeda Fintoc y el cliente se suscribe sin crear
  cuenta. MUST NOT agregarse librería de auth ni sesión de usuario sin una nueva enmienda.
- El sitio MUST mantenerse estático salvo por las rutas de servidor y el store de billing que esta
  constitución autoriza: sin CMS, sin buscador con servidor y sin otros formularios que envíen o
  guarden datos.
- Rutas de servidor permitidas (solo estas):
  - `/api/contact` recibe el formulario de Contacto y lo envía por correo al owner con Resend.
  - La ruta del formulario de intención de la página Planes recibe plan, periodicidad, precio
    mostrado, correo, idioma y origen, y los envía por correo al owner con Resend. Estas dos MUST
    validar en el servidor y MUST NOT guardar, registrar ni medir los datos (fuera del correo mismo).
  - La ruta que crea el Checkout Session de Fintoc (cobro de suscripción) y la ruta que recibe el
    webhook de Fintoc. Ambas se rigen por el Principio VIII.
  - Cualquier otra ruta de servidor requiere una nueva enmienda.
- Reenvío del panel web: el sitio puede reenviar `/dashboard`, `/dashboard/*` y
  `/dashboard-static/*` al dashboard de Almaceo, sin cambiar la dirección visible. El reenvío no es
  una ruta de servidor con lógica. El sitio MUST NOT implementar login, leer la sesión, guardar
  datos del panel ni compartir código con él. MUST NOT reenviarse otra ruta sin una spec que la
  agregue.
- Store de billing: se permite Supabase SOLO para el estado de suscripción, los cobros y los eventos
  de webhook (Principio VIII). MUST NOT usarse para datos personales de visitantes ni para medir
  navegación.
- Medición: se permite una sola herramienta de medición liviana, sin cookies de seguimiento ni datos
  personales, y solo para contar los clics en los botones de la página Planes (plan, periodicidad,
  tipo e idioma). MUST NOT usarse para medir otras páginas o acciones sin una nueva enmienda.
- MUST NOT agregarse dependencias (UI kits, librerías de animación, iconos, analytics, MDX) sin
  aprobación explícita del owner, justificada en una línea. La herramienta de medición de Planes
  queda aprobada por esta constitución; cuál se usa se decide y justifica en el plan de la spec 009.
- Componentes base (Button, Section, Container) solo se crean si se reutilizan en 2+ lugares.
- MUST NOT crearse abstracciones, parámetros ni capas que ningún requisito pida.
- Una página sin contenido real MUST NOT publicarse ni aparecer en la navegación.

**Justificación:** es el sitio de un producto en etapa temprana; la complejidad no se paga sola.
Contacto y Planes son las excepciones porque el owner prefiere recibir esos datos por correo:
rutas sin base de datos que solo reenvían el mensaje. La medición de clics de Planes existe porque
es la señal de disposición a pagar que se quiere validar antes de construir el cobro.

### V. Mobile-first y accesible
- Cada página MUST partir de 360px y escalar a 768px y 1440px, sin scroll horizontal en ninguno.
- Textos y botones MUST cumplir contraste WCAG AA en tema claro y oscuro; el foco MUST ser visible;
  los elementos interactivos (FAQ, menú de navegación, menú móvil) MUST operar con teclado.
- La navegación MUST indicar la página actual y MUST funcionar sin JavaScript.
- Las animaciones MUST respetar `prefers-reduced-motion`.

**Justificación:** el público usa la app en el celular; el sitio lo ven en el mismo dispositivo.

### VI. Performance como requisito
- Cada página pública y estática MUST alcanzar en Lighthouse móvil Performance ≥ 90,
  Accessibility ≥ 95 y SEO ≥ 95.
- La página de retorno post-checkout (depende de estado que llega por webhook) MUST alcanzar
  Accessibility ≥ 95 y SEO ≥ 95; su umbral de Performance se fija en la spec del cobro.
- Las imágenes MUST servirse con `next/image` y las fuentes con `next/font`.
- `"use client"` MUST usarse solo en componentes con interacción real.
- `npm run build` sin errores es condición necesaria, NO suficiente, para dar algo por terminado.

**Justificación:** un sitio lento en 4G pierde la conversión antes de que se lea el titular.

### VII. Español de Chile e inglés, sin jerga
- El sitio existe en dos idiomas. El español de Chile es el idioma principal y la fuente de verdad:
  todo texto se escribe primero en español y el inglés es su traducción equivalente.
- El copy en español MUST usar tuteo; MUST NOT usar voseo ni modismos rioplatenses.
- El copy en inglés MUST ser inglés claro y directo, de segunda persona ("you"), sin regionalismos
  marcados. Ningún texto en inglés se publica sin revisión del owner.
- El copy visible MUST NOT usar jerga técnica ("offline-first", "sync", "SaaS", "cloud",
  "multi-tenant", "dashboard"); se traduce a beneficio ("funciona sin internet", "tus datos se
  guardan solos", "panel web").
- Excepción: en las guías, los nombres de botones, tarjetas y tipos que aparecen en pantalla en la
  app (por ejemplo ENTRADA, SALIDA, AJUSTE, "Configurar productos") MUST citarse tal como aparecen.
  En inglés se citan igual, tal como aparecen en la app, seguidos de su traducción la primera vez
  (por ejemplo: ENTRADA (stock in)).
- Se evitan clichés vacíos en ambos idiomas ("revoluciona", "siguiente nivel", "solución
  integral", "game-changer", "next level", "all-in-one solution").

**Justificación:** el lector es un dueño de minimarket o un contador, no un desarrollador; y una guía
que nombra distinto lo que ve en pantalla lo confunde.

### VIII. Integridad del cobro (NON-NEGOTIABLE)
- El estado `active` de una suscripción MUST derivar de un cobro efectivamente pagado, NO de que
  el cliente haya terminado el checkout.
- El sitio MUST NOT dar ni mantener acceso de pago sin un cobro correspondiente, ni cobrar sin una
  suscripción vigente.
- Ningún evento de Fintoc MUST procesarse dos veces (idempotencia).
- El endpoint del webhook MUST NOT aceptar un evento sin firma válida de Fintoc.
- El estado de suscripción lo escribe SOLO el flujo de servidor que procesa el webhook; el cliente
  MUST NOT poder mutarlo.

**Enforcement (cómo se hace cumplir, nivel mecánico):**
- Idempotencia: tabla `webhook_events` con `fintoc_event_id` UNIQUE; un duplicado falla por
  constraint de BD, no por recordarlo.
- Firma válida: verificación obligatoria en el endpoint + test en CI que un webhook con firma
  inválida responde 401 y no muta estado.
- Cliente no escribe estado: RLS en Supabase impide a los roles anon/cliente escribir en las tablas
  de billing; solo el service role del servidor lo hace + test que lo prueba.
- `active` ⇐ pago real: el estado se setea en el evento de invoice/charge pagado, no en
  `checkout_session.finished` por sí solo.
- Pagos fallidos: un cobro fallido MUST marcar `past_due` y disparar reintentos/aviso antes de
  cortar acceso; el corte a `canceled` ocurre solo al agotar los reintentos definidos en la spec.

**Justificación:** es el segundo activo del proyecto después de la confianza del canal. Un cobro
incorrecto o un acceso regalado no se recupera con una disculpa.

## Restricciones técnicas

- Stack: Next.js (App Router) + TypeScript (strict) + Tailwind CSS, deploy en Vercel.
- Proyecto propio, creado como clon de la landing (`Landing-pages-storeflow`, remoto `plantilla`).
  MUST NOT desplegarse sobre el proyecto de Vercel de la landing ni empujarse cambios al repo de la
  landing. Repo propio: GitHub `Robin-builds/official-site` (remoto `origin`); proyecto Vercel
  `storeflow-official-site`. Independiente también del dashboard `stockflow-web`; no comparten código ni dependencias.
  El sitio solo reenvía al dashboard las rutas que autoriza el Principio IV.
- Server Components por defecto; cada página se genera de forma estática.
- `/api/contact` y la ruta de intención de Planes leen `RESEND_API_KEY` y `CONTACT_TO_EMAIL` de las
  variables de entorno de Vercel; MUST NOT escribirse en el código ni en el repositorio.
- El cobro usa Fintoc. `FINTOC_SECRET_KEY` y `FINTOC_WEBHOOK_SECRET` se leen de las variables de
  entorno de Vercel; MUST NOT escribirse en el código ni en el repositorio.
- El estado de billing vive en Supabase; su URL y su service role se leen de env de Vercel y MUST
  NOT escribirse en el código ni el repositorio. El service role MUST NOT exponerse al cliente.
- Antes de usar una API de Fintoc o de su SDK, su firma y sintaxis MUST verificarse contra la
  versión instalada (Context7 o docs oficiales). MUST NOT inventarse firmas.
- Antes de usar una API de Next.js o Tailwind, su firma y sintaxis MUST verificarse contra la versión
  instalada (Context7 o docs oficiales). MUST NOT asumirse Tailwind v3 vs v4.
- Metadata obligatoria por página e idioma: title, description, Open Graph propios, `lang`
  correcto (`es-CL` o `en`) y enlaces hreflang a la versión en el otro idioma; el sitio MUST
  publicar mapa del sitio con ambos idiomas.
- Se permite el flag `experimental.globalNotFound` de Next.js solo para la página 404 global
  (requerido por tener un layout raíz por idioma). Cualquier otro flag experimental requiere
  aprobación del owner.
- Los screenshots del producto MUST ser capturas reales de la versión publicada, en `/public/screens/`.
  MUST NOT dibujarse UI ficticia de la app.
- Comentarios inline en todo bloque no obvio, explicando qué hace y por qué.

## Flujo de desarrollo

- Spec-Driven Development con speckit: `specify` → `plan` → `tasks` → `implement`. Ningún cambio de
  alcance entra sin pasar por un spec.
- Cada sesión de implementación tiene un alcance atómico (una página o una responsabilidad) con
  criterios de salida explícitos.
- El agente MUST pedir confirmación antes de ejecutar comandos que instalen o scaffoldeen
  (`create-next-app`, `npm install`, `npx ...`).
- Commits en Conventional Commits (`feat:`, `fix:`, `style:`, `content:`, `docs:`); una rama por
  spec, merge a `main` cuando cumple sus criterios de aceptación.
- Criterios de aceptación de cada spec: build limpio + Principios V y VI verificados en cada página
  afectada + revisión del copy contra el Principio I. Para specs que toquen cobro, además los
  verificadores del Principio VIII (idempotencia, firma, RLS, estado ⇐ pago) en verde.

## Gobernanza

- Esta constitución prevalece sobre cualquier spec, plan o instrucción de sesión. Un plan que la
  viole MUST declararlo en su Constitution Check y justificarlo, o rechazarse.
- Cuando se mergea una funcionalidad nueva en la app Android o cambia la guía del owner, la lista de
  funcionalidades permitidas/excluidas del Principio I MUST actualizarse antes de reflejarla en el copy.
- Las enmiendas requieren: cambio documentado, actualización del Sync Impact Report y bump de versión:
  - MAJOR: se elimina o redefine un principio.
  - MINOR: se agrega un principio o sección, o se amplía materialmente una regla.
  - PATCH: aclaraciones de redacción sin cambio de significado.

**Version**: 7.1.0 | **Ratified**: 2026-11-07 | **Last Amended**: 2026-12-16
