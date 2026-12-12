# Tasks: Cobro de suscripción de los planes pagados

**Input**: documentos de diseño en `specs/014-cobro-suscripcion/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/routes.md](contracts/routes.md),
[contracts/billing-db.md](contracts/billing-db.md), [quickstart.md](quickstart.md)

**Tests**: obligatorios. La constitución (Principio VIII y Flujo) exige los verificadores de
idempotencia, firma, RLS y estado ⇐ pago en verde, y la spec marca SC automatizados con
trazabilidad FR → test.

**Repos**: las tareas con prefijo `APP:` van en el **repo de la app** (clon de trabajo que confirma
el owner en T001; research R2). Todas las demás van en este repositorio.

**Reglas transversales** (aplican a todas las tareas):
- Antes de usar una API de Next.js, leer su guía en `node_modules/next/dist/docs/` (AGENTS.md).
- Antes de llamar a Fintoc, contrastar con su documentación (constitución, Restricciones técnicas).
- Comentarios inline en todo bloque no obvio.
- Ningún secreto en el código. Las variables de Supabase van sin `NEXT_PUBLIC_`.
- Los logs no incluyen correo, RUT ni nombre.
- Commits en Conventional Commits.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: paralelizable (otro archivo, sin depender de tareas incompletas)
- **[Story]**: US1…US6 de la spec

---

## Phase 1: Setup

**Purpose**: confirmar dónde va cada cosa y preparar entornos. Sin código del producto.

- [X] T001 Pedir al owner la ruta del **clon de trabajo** del repo de la app; la copia en `portafolio/stpckflow.v.0.1-copioa de seguridad-09-12-2026` no se toca (research R2). Anotar la ruta en `specs/014-cobro-suscripcion/quickstart.md` § Prerrequisitos 1. Bloquea todas las tareas `APP:`.
- [X] T002 [P] Pedir al owner las claves de **modo test** de Fintoc y la creación del endpoint de webhook de Preview (quickstart § Prerrequisitos 2). Cargar en Vercel, entorno **Preview**, `FINTOC_SECRET_KEY`, `FINTOC_WEBHOOK_SECRET`, `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` de **Almaceo-sandbox** (research R15). Verificar con `vercel env ls`; nunca escribirlas en archivos del repo.
- [X] T003 [P] Pedir al owner que verifique `almaceo.cl` en Resend (registros DNS) para el remitente `Almaceo <pagos@almaceo.cl>` (research R12). No bloquea el desarrollo; bloquea FR-031 en producción (T052).
- [X] T004 [P] Adaptar la tabla de trazabilidad de `specs/014-cobro-suscripcion/spec.md` al formato que lee `tests/e2e/traceability.spec.ts`: **una fila por FR** (`| FR-0NN | SC-0NN, … | tipo |`, de FR-001 a FR-035). Ese verificador solo busca tests en `tests/e2e/`, así que:
  - se marcan `*(auto)*` solo los SC con test Playwright: SC-002 (T016), SC-005 (T023), SC-006 y SC-008 (T024);
  - SC-003 y SC-004 se marcan `*(auto, SQL en el repo de la app)*` (los cubren T008 y T034);
  - SC-001 se marca `*(manual, modo test de Fintoc)*` (T046);
  - SC-007 se marca `*(manual, Lighthouse)*` (T049).

  Así ningún SC queda disfrazado de verificable (método de la skill de especificación).
- [X] T005 Agregar `"014"` a `SPEC_NUMBERS` en `tests/e2e/traceability.spec.ts` (depende de T004). Debe fallar hasta que existan los tests de SC de las fases siguientes: es el verificador de que nada quede sin test.

---

## Phase 2: Foundational (bloquea todas las historias)

**Purpose**: base de billing con permisos, contenido base, helpers de servidor.

**⚠️ CRITICAL**: ninguna historia empieza sin esta fase.

### Base (repo de la app)

- [X] T006 APP: crear `supabase/migrations/<timestamp>_billing_fintoc.sql` con el esquema `billing` y sus 4 tablas, exactamente como [data-model.md](data-model.md):
  - **`billing.intentos`**: `check (estado <> 'expirado' or email is null)` (Principio IV); `plan` "`STANDARD` | `PREMIUM`"; `periodicidad` "`MENSUAL` | `ANUAL`"; `monto` "> 0"; `locale` "`es` | `en`"; `fintoc_checkout_id` UNIQUE; `estado` "`creado` → `terminado` | `expirado`".
  - **`billing.suscripciones`**: `empresa_id` "null mientras el correo no tenga cuenta"; `fintoc_subscription_id` UNIQUE null; `unique (email) where estado in ('pendiente','activa','pago_pendiente')`; `check (estado <> 'activa' or periodo_fin is not null)`.
  - **`billing.cobros`**: `resultado` "`pagado` | `fallido` | `duplicado`"; índice único parcial `(fintoc_invoice_id) where resultado = 'pagado'`.
  - **`billing.webhook_events`**: `fintoc_event_id` **PK**; `resultado` "`aplicado` | `sin_efecto` | `pendiente_union`".
  - Permisos de [billing-db.md](contracts/billing-db.md) § Permisos: `revoke all` a `public`, `anon` y `authenticated`; RLS activado **sin políticas**. Sin columnas de RUT ni nombre (FR-017).
- [X] T007 APP: en la misma migración, `billing.margen_cobro()` → `interval '7 days'` (research R7) y las firmas de las RPC públicas de [billing-db.md](contracts/billing-db.md): `billing_crear_intento`, `billing_adjuntar_checkout`, `billing_descartar_intento`, `billing_procesar_evento`, `billing_estado_intento` y el trigger `billing.aplicar_pendientes`. Todas `security definer`, `set search_path = ''`, `revoke execute` a `public`/`anon`/`authenticated` y `grant execute to service_role`. Cuerpos completos en las fases de cada historia.
- [X] T008 APP: crear `supabase/tests/billing_fintoc.sql` (transacción + `ROLLBACK`, fixtures al estilo de `supabase/tests/planes_fundador.sql`, termina en `OK billing_fintoc`). Primer bloque: como `anon` y como `authenticated`, `select`/`insert`/`update` en cada tabla `billing.*` y `execute` de cada RPC **fallan**; `activa` sin `periodo_fin` viola el check (FR-016, SC-003, Principio VIII); `expirado` con correo viola el check (Principio IV); ninguna columna de `billing.*` guarda RUT, nombre ni datos de pago, según `information_schema.columns` (FR-017).
- [X] T009 APP: aplicar la migración a **Almaceo-sandbox** con el flujo del repo de la app y correr `supabase/tests/billing_fintoc.sql` contra Sandbox. Debe imprimir `OK billing_fintoc`. Commit en el repo de la app (su `pre-push` corre los tests SQL).

### Sitio

- [X] T010 [P] Crear `src/lib/rut.ts`: `normalizeRut()` y `isValidRut()` (dígito verificador módulo 11, acepta puntos, guion y K/k). Funciones puras, sin dependencias, usables en navegador y servidor.
- [X] T011 [P] Agregar en `src/content/planes.ts` la marca de cobro activo por plan × periodicidad (`billing: Record<"monthly"|"annual", boolean>` en `standard` y `premium`, todas `true`; supuesto de la spec) y documentarla en el comentario de cabecera (FR-001). Free no la tiene: FR-006 lo hace imposible por tipo.
- [X] T012 [P] Crear `src/content/cobro.ts` con el tipo `Localized<CobroContent>` y los textos es/en:
  - **Diálogo**: título, campos correo/RUT/nombre con sus errores, resumen ("se cobra cada mes/año"), aviso de que el pago lo procesa Fintoc y de que su página puede estar en español, enviar/enviando.
  - **Errores del servidor**: `ALREADY_SUBSCRIBED`, `MANUAL_PAYMENT_ACTIVE`, `UNAVAILABLE` (con enlace al formulario de intención).
  - **Página de retorno**: 3 estados, "te avisaremos por correo", reintentar, escribir al owner, cancelar/cambiar/devolver = escribir al owner (FR-033).
  - **Plantillas de correo**: cliente `CONFIRMADO`, `COBRO_FALLIDO`, `CANCELADA`; owner `NUEVA_SUSCRIPCION`, `COBRO_FALLIDO`, `CANCELADA`, `SIN_CUENTA`, `DUPLICADO`.

  Tuteo y sin jerga (Principio VII, FR-034). El inglés no dice más que el español.
- [X] T013 [P] Agregar a `URLS` de `src/content/site.ts` la base de la API de Fintoc (`https://api.fintoc.com/v2`) y las rutas de la página de retorno por idioma (`/planes/pago`, `/en/plans/payment`): ninguna URL externa queda en componentes ni en `lib` (Principio II).
- [X] T014 Crear `src/lib/billing.ts` (solo servidor; importa `server-only` **solo si ya está disponible en Next sin instalar nada**; si no, lo indica un comentario):
  - `billingConfigured()`: las 4 variables presentes.
  - `rpc<T>(fn, args)`: `fetch` a `${SUPABASE_URL}/rest/v1/rpc/${fn}` con `apikey` y `Authorization: Bearer` de la service role.
  - Errores tipados sin datos personales en los logs.
- [X] T054 Infraestructura de pruebas e2e en `playwright.config.ts` + `tests/e2e/support/billing-mocks.ts`:
  - un servidor simulado local de Fintoc (crear sesión, cancelar) y de PostgREST (las RPC de billing con respuestas fijas por `i` y por correo);
  - varios `webServer`/proyectos con entornos distintos: (a) **sin** variables de cobro (T023 503, T045); (b) con secretos de prueba, `SUPABASE_URL`/`FINTOC_API_BASE` al simulado (T023, T024); (c) con `SUPABASE_URL` a un host inexistente (T016);
  - cómo simular `billing: false` sin tocar `src/content/planes.ts`: una variable de solo pruebas leída en `PlansPage.tsx`, documentada en el comentario.

  Puertos distintos de 3100 para no chocar con el servidor e2e existente (memoria del proyecto). Bloquea T016, T023, T024 y T045.
- [X] T015 Crear `src/lib/fintoc.ts` (solo servidor) con las firmas de la API de Fintoc según research R4/R5/R6, cuerpos en las fases correspondientes: `createSubscriptionCheckout()`, `cancelSubscription(id)`, `verifySignature(raw, header, secret, now)`, `normalizeEvent(event)`.

**Checkpoint**: Sandbox con billing y permisos probados; helpers y contenido base listos.

---

## Phase 3: User Story 2 — Registro de cobros íntegro (Priority: P1) 🛡️

**Goal**: ningún aviso sin firma entra; cada aviso se procesa una vez; `activa` solo con cobro
pagado; el orden de llegada no cambia el resultado.

**Independent Test**: batería de avisos firmados a mano contra `/api/fintoc/webhook` (válido,
repetido, desordenado, sin firma, firma inválida, fuera de tolerancia, "checkout terminado" sin
cobro) y comparación del estado en Sandbox (spec US2).

> Va antes que US1 aunque las dos son P1: el checkout no puede salir sin el verificador que le
> confirma el pago (Principio VIII).

### Tests de US2

- [X] T016 [P] [US2] Crear `tests/e2e/billing-webhook.spec.ts` con `request` de Playwright, sin base:
  - `test("SC-002 …")`: sin cabecera `Fintoc-Signature`, con `v1` alterado y con `t` de hace 301 s → **401**.
  - Un cuerpo válido firmado con otro secreto → 401.
  - Sin `FINTOC_WEBHOOK_SECRET` → 500 sin procesar.

  El servidor de prueba usa un `FINTOC_WEBHOOK_SECRET` de prueba. Para que el 401 se compruebe sin
  base, las variables de Supabase apuntan a un host inexistente: si algo llegara a la base, el test
  vería 500 y fallaría.
- [X] T017 [P] [US2] APP: agregar a `supabase/tests/billing_fintoc.sql` los casos de [billing-db.md](contracts/billing-db.md) § Verificadores para:
  - el mismo `p_evento_id` dos veces;
  - solo `checkout_session.finished` → `pendiente` y `plan_efectivo` sin cambio;
  - `invoice.paid` antes que `finished` → mismo estado final;
  - `invoice.paid` → `activa`, `pagado_hasta = period_end + 7 días`, `plan_cambios.operador = 'fintoc'`.

  Deben fallar antes de T018.

### Implementación de US2

- [X] T018 [US2] APP: implementar `billing_procesar_evento(p_evento_id, p_tipo, p_datos)`. Primero inserta en `billing.webhook_events`; si la PK choca, devuelve `{duplicado:true}` sin cambios. Después aplica las transiciones de [data-model.md](data-model.md) para `checkout_session.finished`, `checkout_session.expired` (el intento pasa a `expirado` con `email = null`, Principio IV) e `invoice.paid`:
  - une por `fintoc_customer_id` / `fintoc_subscription_id`;
  - si aún no puede unir, deja el evento `pendiente_union` y lo reaplica al llegar el que permite unirlo (FR-018);
  - en `invoice.paid` con empresa, llama a `private.registrar_pago(empresa, plan, periodo_fin + billing.margen_cobro(), 'fintoc')` y registra el cobro `pagado`.

  Devuelve las acciones `{correos, cancelar_en_fintoc}`. Aplicar en Sandbox y dejar T017 en verde.
- [X] T019 [US2] Implementar en `src/lib/fintoc.ts`:
  - `verifySignature()`: separar `t=…,v1=…`; HMAC-SHA256 con `node:crypto` sobre `` `${t}.${raw}` ``; `timingSafeEqual` con largos iguales; tolerancia 300 s.
  - `normalizeEvent()`: lleva `checkout_session.*` e `invoice.*` al `p_datos` de [billing-db.md](contracts/billing-db.md): `checkout_id`, `subscription_id`, `customer_id`, `invoice_id`, `total`, `period_start`/`period_end` de `lines[0]`, `next_payment_attempt_at`, `attempt_count`, `hosted_invoice_url`.
- [X] T020 [US2] Crear `src/app/api/fintoc/webhook/route.ts` según [routes.md](contracts/routes.md):
  1. `await request.text()` antes de parsear;
  2. firma → 401;
  3. `billing_procesar_evento`;
  4. si la base falla → 500;
  5. acciones post-commit (correos y cancelación, T021/T034) con errores registrados y **200** igual.

  Cabecera de comentario como `src/app/api/plan-intent/route.ts`, citando el Principio VIII. Dejar T016 en verde.
- [X] T055 [US2] APP: cobro duplicado (FR-019, research R10 punto 3). En `billing_procesar_evento`, si un `invoice.paid` corresponde a otra suscripción de Fintoc de un correo que ya tiene una vigente, el índice único lo impide: registrar el cobro `duplicado` (sin `suscripcion_id`), no llamar a `registrar_pago` y devolver las acciones `DUPLICADO` (owner, para la devolución) y `cancelar_en_fintoc`. Caso en `supabase/tests/billing_fintoc.sql`. El webhook ejecuta la cancelación con `cancelSubscription` (T039).
- [X] T056 [US2] Crear `.github/workflows/billing-webhook.yml` (CI del Principio VIII: "test en CI que un webhook con firma inválida responde 401"): en cada push y pull request, `npm ci`, `npx playwright install --with-deps chromium` y `npx playwright test tests/e2e/billing-webhook.spec.ts` con el proyecto (c) de T054. Sin secretos reales: usa un `FINTOC_WEBHOOK_SECRET` de prueba definido en el propio workflow. No instala dependencias nuevas en el proyecto.
- [X] T021 [US2] Crear `src/lib/billing-email.ts`: arma asunto y texto plano por plantilla e idioma desde `src/content/cobro.ts` y envía con Resend (`fetch`, mismo patrón que `/api/plan-intent`). Remitente: `Almaceo <pagos@almaceo.cl>` si existe `BILLING_FROM_EMAIL`, y si no, `onboarding@resend.dev` (solo llega al owner, research R12). El webhook lo usa para las acciones `correos`.
- [X] T022 [US2] Prueba de punta a punta en la vista previa: firmar a mano con el secreto de Preview un `checkout_session.finished` y un `invoice.paid` de prueba (cuerpos tomados de la documentación de Fintoc), enviarlos con `vercel curl` en ambos órdenes y repetidos, y verificar en Sandbox el estado final idéntico y un solo cobro. Anotar el resultado en `quickstart.md` § 3.

**Checkpoint**: el webhook cumple el Principio VIII de punta a punta, sin checkout todavía.

---

## Phase 4: User Story 1 — Contratar con cobro automático (Priority: P1) 🎯 MVP

**Goal**: desde `/planes`, el cliente completa sus datos, paga en Fintoc y vuelve a una página que
le dice el estado real.

**Independent Test**: en modo test de Fintoc, las 4 combinaciones plan × periodicidad cobran el
monto exacto con la frecuencia correcta y la página de retorno muestra el estado correcto
(spec US1, quickstart § 2).

### Tests de US1

- [X] T023 [P] [US1] Crear `tests/e2e/billing-checkout.spec.ts`:
  - `POST /api/checkout` con RUT inválido, correo inválido, nombre vacío o de más de 100 caracteres → 400 con `errors` (FR-002).
  - `test("SC-005 …")`: `plan=free`, combinación con `billing` en `false` (fixture de contenido) → 400 (FR-006).
  - Un `amount`/`price`/`founder` enviado no cambia el monto que se pide a Fintoc: se verifica con un servidor de Fintoc simulado, sin red real, pasando `FINTOC_API_BASE` en el entorno de prueba (FR-003).
  - Sin variables → 503 `UNAVAILABLE` (FR-008).
- [X] T024 [P] [US1] Crear `tests/e2e/billing-return.spec.ts`:
  - `test("SC-006 …")` y los 3 estados de `/planes/pago?i=` y `/en/plans/payment?i=`, con la RPC simulada mediante `SUPABASE_URL` apuntando a un servidor de prueba local.
  - `?i=` inexistente → "No se realizó el cobro" sin datos.
  - Correo siempre oculto (`ro***@…`).
  - `meta robots` con `noindex`; la página no está en `/sitemap.xml` (FR-012).
  - `test("SC-008 …")`: a 360 px, sin scroll horizontal en la página de retorno y en el diálogo de contratación, en tema claro y oscuro y en ambos idiomas.
- [X] T025 [P] [US1] APP: agregar a `supabase/tests/billing_fintoc.sql` los casos de `billing_crear_intento`: `YA_SUSCRITO`, `PAGO_MANUAL_VIGENTE`, pendiente con intento expirado → se cancela y se crea el nuevo; y de `billing_estado_intento`: los 3 estados y el intento inexistente.

### Implementación de US1

- [X] T026 [US1] APP: implementar `billing_crear_intento`, `billing_adjuntar_checkout`, `billing_descartar_intento` y `billing_estado_intento` (sin `monto`, Principio I) (con `email_oculto` = 2 primeras letras + `***@dominio`) según [billing-db.md](contracts/billing-db.md). Aplicar en Sandbox y dejar T025 en verde.
- [X] T027 [US1] Implementar `createSubscriptionCheckout()` en `src/lib/fintoc.ts` según research R4:
  - `flow: "subscription"`, `payment_method_types: ["card","pac"]`, `customer_data` con RUT normalizado;
  - `line_items[0].price_data.recurring`: `{ interval: "month", interval_count: 1 }` para mensual; para anual, `{ interval: "year", interval_count: 1 }` **detrás de una constante** que T046 confirma o cambia a `month`×12;
  - `success_url`/`cancel_url` con `?i=<intento>` desde `URLS`, `metadata.intento_id`.

  Devuelve `{ redirectUrl, checkoutId, customerId }`.
- [X] T028 [US1] Crear `src/app/api/checkout/route.ts` según [routes.md](contracts/routes.md):
  - solo lee `plan, period, email, rut, name, locale, website` (el campo trampa responde ok sin hacer nada);
  - valida con `isValidRut` y las reglas de `src/lib/planes.ts`;
  - calcula el monto con `priceFor()` y `fundador_mostrado` con `founderOffer()` (FR-003, FR-004);
  - orden `billing_crear_intento` → Fintoc → `billing_adjuntar_checkout`; si Fintoc falla, `billing_descartar_intento` antes del 503;
  - 409 con `reason`, 503 si `!billingConfigured()` o si falla un servicio.

  Dejar T023 en verde.
- [X] T029 [US1] Crear `src/components/sections/PlanCheckoutDialog.tsx` (`"use client"`), con el mismo patrón de accesibilidad que `PlanIntentDialog.tsx`: foco atrapado, errores en `role="status"` y cierre con Esc.
  - Campos: correo, RUT y nombre, validados en el navegador con las mismas funciones.
  - Resumen de FR-002.
  - Al recibir 200, `window.location.assign(redirectUrl)`.
  - En 409, el mensaje de `cobro.ts`; en 503, un botón que abre el formulario de intención.
  - 360 px sin scroll horizontal (Principio V).
- [X] T030 [US1] Conectar el botón en `src/components/sections/PlansGrid.tsx` / `PlanCard.tsx`:
  - Si la combinación seleccionada tiene `billing` y el sitio se compiló con `billingConfigured()` (prop calculada en el Server Component `PlansPage.tsx`), abre `PlanCheckoutDialog`; si no, `PlanIntentDialog` como hoy.
  - El evento de Umami existente envía `tipo: "cobro"` o `"intencion"` (FR-035), sin correo, RUT, nombre ni monto.
  - El respaldo por WhatsApp sin JavaScript queda igual.
- [X] T031 [US1] Crear `src/components/sections/PaymentStatus.tsx` (Server Component): los 3 estados con plan, periodicidad, próxima fecha de cobro (**sin montos**: el Principio I solo los permite en Planes), correo oculto, "el plan se habilita en la app al entrar con ese correo" y cómo cancelar o cambiar (FR-009, FR-011, FR-033). Crear también `src/components/sections/PaymentStatusRefresher.tsx` (`"use client"`): `router.refresh()` cada 3 s mientras el estado sea `EN_PROCESO`, máximo 2 min, y después el texto "te avisaremos por correo"; con `prefers-reduced-motion`, sin animaciones (FR-010). Sin JavaScript queda un enlace "Actualizar".
- [X] T032 [US1] Crear `src/app/(es)/planes/pago/page.tsx` y `src/app/(en)/en/plans/payment/page.tsx`:
  - dinámicas, leen `searchParams.i` y llaman a `billing_estado_intento` en el servidor;
  - `metadata` con `title`, `description`, Open Graph propio (`opengraph-image.tsx` como las demás páginas), `robots: { index: false, follow: false }`, `lang` correcto y hreflang entre ambas (Restricciones técnicas);
  - se excluyen de `src/app/sitemap.ts` y de la navegación (FR-012).

  Dejar T024 en verde.
- [X] T033 [US1] Correo `CONFIRMADO` al cliente y `NUEVA_SUSCRIPCION` al owner: acciones de `billing_procesar_evento` en `invoice.paid` (APP, ampliar T018) y su envío desde el webhook con `billing-email.ts`. El correo al owner incluye plan, periodicidad, monto, correo y fecha; Fundador queda para US5.

**Checkpoint**: MVP. Una contratación en modo test termina en "Pago confirmado" y en el plan
pagado de la cuenta de Sandbox.

---

## Phase 5: User Story 3 — La app habilita el plan sola (Priority: P1)

**Goal**: el plan llega a la cuenta sin intervención, también si la cuenta se crea después del pago.

**Independent Test**: `obtener_entitlement()` con la sesión de la cuenta de prueba devuelve el plan
pagado tras `invoice.paid`, y Free tras cancelarse (spec US3).

- [X] T034 [P] [US3] APP: agregar a `supabase/tests/billing_fintoc.sql`:
  - `test SC-004`: con un JWT `authenticated` de la empresa A, `obtener_entitlement()` refleja el pago de A en los 4 estados de billing (pendiente → sin cambio; activa y pago_pendiente → plan pagado; cancelada → FREE).
  - Correo sin cuenta: `sin_cuenta` + acción `SIN_CUENTA`; al insertar un usuario con ese correo, el plan queda pagado.
  - Correo con mayúsculas o espacios: se resuelve igual.
- [X] T035 [US3] APP: implementar la resolución correo → empresa (`lower(trim(usuarios.email))`) dentro de `billing_procesar_evento` y el trigger `after insert on public.usuarios` → `billing.aplicar_pendientes(new.email, new.empresa_id)`, que llama a `registrar_pago` solo si `periodo_fin + margen > now()` (research R8). Aplicar en Sandbox; T034 en verde.
- [X] T036 [US3] Correo `SIN_CUENTA` al owner desde el webhook (`billing-email.ts`), con el correo del cliente y qué hacer (FR-023).

---

## Phase 6: User Story 4 — Renovación automática y cobros fallidos (Priority: P2)

**Goal**: las renovaciones extienden el período; un fallo deja `pago_pendiente` con el plan
habilitado; agotados los reintentos se cancela en Fintoc y la cuenta vuelve a Free.

**Independent Test**: secuencias de eventos de renovación pagada, fallida con reintento, reintento
pagado y fallida sin reintento (spec US4).

- [X] T037 [P] [US4] APP: agregar a `supabase/tests/billing_fintoc.sql`:
  - renovación pagada → `pagado_hasta` = nuevo `period_end` + 7 días (FR-024);
  - `invoice.payment_failed` con `next_payment_attempt_at` → `pago_pendiente`, plan efectivo sin cambio (FR-025);
  - reintento pagado → `activa` (FR-027);
  - fallo con `next_payment_attempt_at = null` → `cancelada`, plan efectivo FREE, acción `cancelar_en_fintoc` con el `subscription_id` (FR-026).
- [X] T038 [US4] APP: implementar `invoice.payment_failed` en `billing_procesar_evento`:
  - registra el cobro `fallido` con `proximo_intento` y `hosted_invoice_url`;
  - si hay reintento → `pago_pendiente` + correos `COBRO_FALLIDO`;
  - si no hay → `private.registrar_baja(empresa, 'fintoc')`, `cancelada`, acción `cancelar_en_fintoc` y correos `CANCELADA`.

  Agregar también `subscription.canceled` (mismo efecto, sin acción de cancelar). Aplicar en Sandbox; T037 en verde.
- [X] T039 [US4] Implementar `cancelSubscription(id)` en `src/lib/fintoc.ts` (`POST /v2/subscriptions/{id}/cancel`; un 409 `subscription_not_editable` cuenta como éxito, porque ya estaba cancelada) y ejecutarla desde el webhook cuando la acción lo pide.
- [X] T040 [US4] Correos `COBRO_FALLIDO` (cliente con `hosted_invoice_url` y fecha del próximo intento; owner) y `CANCELADA` (ambos) en `src/lib/billing-email.ts`, es/en (FR-031, FR-032).

---

## Phase 7: User Story 5 — Oferta Fundador cobrada como se promete (Priority: P2)

**Goal**: Standard con cupo disponible → Fundador con Premium; nunca más de 100; el owner sabe en qué
número va.

**Independent Test**: primer pago Standard con cupo, con cupo lleno, renovación de un Fundador y
re-suscripción tras cancelación (spec US5).

- [X] T041 [P] [US5] APP: agregar a `supabase/tests/billing_fintoc.sql`:
  - primer `invoice.paid` Standard con cupo → otorgamiento y acción `NUEVA_SUSCRIPCION` con `fundador: true` y `fundador_n` = cantidad otorgada en la ola 1;
  - cupo lleno → sin otorgamiento, plan efectivo STANDARD;
  - renovación → sigue Fundador (FR-029);
  - re-suscripción tras `cancelada` → no Fundador (FR-029).
- [X] T042 [US5] APP: en `billing_procesar_evento`, leer el resultado de `registrar_pago` (`{fundador, motivo}`) y agregar `fundador` y `fundador_n` a la acción `NUEVA_SUSCRIPCION` (FR-030). Sin lógica de cupo propia: la pone la app (research R11). T041 en verde.
- [X] T043 [US5] En `src/lib/billing-email.ts`, la plantilla `NUEVA_SUSCRIPCION` agrega "Oferta Fundador: sí" y "Fundador N de 100" cuando `fundador` es verdadero (FR-032). En `PlanCheckoutDialog.tsx`, el resumen muestra la oferta solo si `founderOffer()` la devuelve (Principio I).
- [X] T044 [US5] Documentar en el comentario de `founder` de `src/content/planes.ts` la operación de cierre de research R11: al apagar la bandera, fijar el cupo de la ola 1 en lo ya otorgado (consulta en `quickstart.md` § 4).

---

## Phase 8: User Story 6 — Respaldo con el formulario de intención (Priority: P3)

**Goal**: sin cobro activo o con el servicio caído, el cliente deja sus datos como hoy.

**Independent Test**: combinación con `billing: false` y servidor sin variables (spec US6).

- [X] T045 [US6] Agregar a `tests/e2e/planes.spec.ts`:
  - con `billing.annual = false` en Premium (fixture), su botón abre el diálogo de intención y su `POST` va a `/api/plan-intent`;
  - con el build sin variables de Fintoc, todos los botones pagos abren el diálogo de intención;
  - el respaldo de WhatsApp sin JavaScript sigue presente;
  - nada "Próximamente" tiene botón de cobro (complementa SC-005).

---

## Phase 9: Polish & verificación en modo test de Fintoc

**Purpose**: confirmar lo que la documentación no dejó claro, cerrar la trazabilidad y preparar
producción.

- [X] T046 Modo test de Fintoc, en la vista previa de la rama (quickstart § 2): las **8 combinaciones** de SC-001. Anotar en `quickstart.md`:
  - si Fintoc acepta `interval: "year"`; si no, cambiar la constante de T027 a `month`×12;
  - el calendario real de los 5 reintentos; si supera 7 días, ajustar `billing.margen_cobro()` en una migración nueva del repo de la app y los textos que nombren el plazo;
  - si existe el evento `subscription.canceled`.
- [X] T047 Modo test: casos de borde de `quickstart.md` § 3 (PAC en proceso, cancelar en el checkout, correo ya suscrito, correo sin cuenta, cobro fallido, reintentos agotados, aviso reenviado desde el panel de Fintoc). Anotar resultados.
- [X] T048 [P] Revisión de copy de `src/content/cobro.ts` contra los Principios I y VII. El inglés lo revisa el owner antes de publicarse (Principio VII).
- [X] T049 [P] Lighthouse móvil en la vista previa: `/planes` y `/en/plans` ≥ 90/95/95; página de retorno Accessibility ≥ 95 y Performance ≥ 80 (SC-007). Anotar en `quickstart.md`.
- [X] T050 Suite completa: `npm run build`, `npm run lint` y `npx playwright test`, incluido `traceability.spec.ts` con la 014 y un test que liste `src/app/api/` y exija exactamente `contact`, `plan-intent`, `checkout` y `fintoc/webhook` (FR-022, Principio IV). Revisar antes que no quede un `next start` huérfano en :3100 (memoria del proyecto). En el repo de la app, `supabase/tests/billing_fintoc.sql` en verde. Criterio de salida de la constitución para specs de cobro.
- [X] T051 Actualizar el Sync Impact Report de `.specify/memory/constitution.md` solo si la implementación obligó a cambiar alguna regla. Si no, no se toca. Actualizar `README.md` con las variables nuevas, sin valores.

### Antes del merge y de producción (quickstart § 5)

- [X] T052 Con la 015 ya en `main`:
  1. ✔ (2026-12-12) APP: aplicar la migración de billing a **Almaceo** (producción) y correr su test SQL;
  2. ✔ (2026-12-12) variables de **Production** con claves live y la base de producción;
  3. ✔ (2026-12-12) webhook live → `https://almaceo.cl/api/fintoc/webhook` (7 eventos, como el de prueba); `FINTOC_WEBHOOK_SECRET` separado: live solo en Production, prueba solo en Preview;
  4. ✔ (2026-12-12) `almaceo.cl` verificado en Resend y `BILLING_FROM_EMAIL` cargada (solo Production).

  Cada paso, con confirmación explícita del owner.
- [X] T053 Merge de `014-cobro-suscripcion` a `main` y, en producción, una contratación real con tarjeta, su cancelación y la devolución desde el panel de Fintoc (SC-009). Verificar los correos y `plan_cambios.operador = 'fintoc'`.
  Resultado 2026-12-12: merge c39c221 en producción (`almaceo.cl`); suite 155/155, build y lint sin errores.
  Comprobado sin cobrar: webhook sin firma → 401, `/api/checkout` vacío → 400, `/planes` y `/planes/pago`
  → 200 (`noindex`). La compra real con tarjeta, su cancelación y devolución **no se hicieron**: el owner
  la dio por superada (SC-009 sin medir en live). La primera venta real hará de prueba: revisar ahí
  correos y `plan_cambios.operador = 'fintoc'`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (1)**: T001 bloquea todas las tareas `APP:`. T002 bloquea las pruebas en la vista previa (T022, T046, T047). T004 → T005.
- **Foundational (2)**: depende de T001. T006 → T007 → T008 → T009. T010–T015 en paralelo con la base.
- **US2 (3)**: depende de la Foundational. Va antes que US1 (Principio VIII).
- **US1 (4)**: depende de US2: el retorno solo muestra "confirmado" si el webhook activa.
- **US3 (5)**: depende de T018 (US2). Puede ir en paralelo con US1.
- **US4 (6)** y **US5 (7)**: dependen de US2. Son independientes entre sí.
- **US6 (8)**: depende de T030 (US1).
- **Polish (9)**: depende de todas las historias. **T046 bloquea T052**: sin el calendario real de reintentos medido y el margen ajustado, se podría cortar el acceso antes de agotar los reintentos (Principio VIII). T052 → T053.
- **T054** (infraestructura de pruebas) bloquea T016, T023, T024 y T045. **T055** depende de T018 y T039. **T056** depende de T016 y T054.
- Los IDs T054–T056 se agregaron después de `/speckit-analyze` y están en su fase, no al final.

### Dentro de cada historia

Test que falla → función SQL (repo de la app) → `lib` → ruta/página/componente → correo.

### Parallel Opportunities

- T002, T003 y T004 en paralelo con T001.
- Foundational: T010, T011, T012 y T013 en paralelo (archivos distintos) mientras se escribe la migración.
- En cada historia, el test SQL (APP) y el test Playwright del sitio, en paralelo.
- Tras US2: US3, US4 y US5 en paralelo (bloques distintos de `billing_procesar_evento`; coordinar la edición del mismo archivo SQL).

## Parallel Example: User Story 1

```text
T023 tests/e2e/billing-checkout.spec.ts
T024 tests/e2e/billing-return.spec.ts
T025 APP supabase/tests/billing_fintoc.sql (intentos y estado)
→ después: T026 (SQL), T027 (fintoc.ts), y en paralelo T029 (diálogo) y T031 (estado de la página)
```

## Implementation Strategy

### MVP

1. Setup + Foundational (base y permisos probados).
2. US2: el webhook confiable.
3. US1: contratación + retorno.
4. **Parar y validar** en modo test una contratación Standard mensual de punta a punta (quickstart § 2, un caso). Con eso ya no hace falta registrar pagos a mano para nuevos clientes.

### Entrega incremental

- MVP → US3 (cuentas creadas después del pago) → US4 (renovaciones y fallos; **obligatoria antes de
  producción**, porque la primera renovación llega al mes) → US5 (Fundador, **obligatoria antes de
  producción**: la oferta ya se muestra) → US6 → Polish.
- Producción solo con US1–US5 completas y T046–T050 en verde.

## Notes

- Las tareas `APP:` se commitean en el repo de la app; las demás, en esta rama.
- No instalar dependencias (research R3). Si alguna tarea parece necesitarla, parar y pedir aprobación al owner (Principio IV).
- El margen (7 días) y el intervalo anual son los únicos valores que el modo test puede cambiar; cada uno vive en un solo lugar.
