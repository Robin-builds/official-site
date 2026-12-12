/**
 * "PLANES" (`/planes`, `/en/plans`; specs 009-planes-pricing y 013-planes-fundador).
 *
 * Única fuente de precios, límites, listas y textos de la página (FR-005). Cambiar un monto o un
 * límite se hace aquí y en ningún otro lugar.
 *
 * Reglas de la constitución (6.0.0) que aplican a este archivo:
 * - Principio I (veracidad, spec 013): precios FINALES con IVA incluido, dicho junto al monto
 *   (`price.tax`), sin aviso de precios provisorios. Las ofertas que se muestran (Fundador) son compromisos
 *   vigentes y se apagan con una sola bandera. Toda función que hoy no exista en la app publicada
 *   lleva `soon: true` ("Próximamente"). El plan Free no usa "prueba" ni "trial" (FR-008).
 * - Principio III: cada texto existe en español e inglés; el inglés no dice más que el español.
 * - Principio VII: español de Chile con tuteo; inglés en segunda persona; sin jerga.
 *
 * Solo usa `import type`: así `specs/013-planes-fundador/planes-check.mjs` lo importa con Node
 * sin compilar (research R9).
 *
 * Cobro en línea (spec 014): la marca `billing` de cada plan pagado decide, por periodicidad, si el
 * botón inicia el checkout de Fintoc o abre el formulario de intención. Apagar una combinación es
 * cambiar su `true` por `false` aquí; el resto del sitio lo lee con billingActive() de
 * src/lib/billing-plans.ts.
 *
 * Plantillas: "{plan}", "{n}", "{period}" y "{price}" se reemplazan al mostrar.
 */
import type { Locale, Localized } from "./types";

export type PlanId = "free" | "standard" | "premium";
export type Period = "monthly" | "annual";

/** Ítem de la lista de un plan; `soon` lo marca "Próximamente" (no existe hoy en la app). */
export type PlanItem = { text: string; soon?: true };

export type Plan = {
  id: PlanId;
  name: string; // igual en ambos idiomas
  monthlyPrice: number; // CLP con IVA incluido; free = 0
  warehouses: number | "unlimited"; // límite principal, en bodegas (FR-004)
  recommended: boolean; // exactamente uno: standard (FR-003)
  includesFrom: PlanId | null; // la lista abre con "Todo lo de <plan>" (FR-002b)
  // Oferta Fundador; solo standard (FR-011: una sola bandera). Con cobro en línea (spec 014) el
  // cupo lo cuida la app (registrar_pago). Para cerrar la oferta (research R11): poner false aquí,
  // desplegar y fijar el cupo de la ola 1 en lo ya otorgado (consulta en
  // specs/014-cobro-suscripcion/quickstart.md § 4).
  founder: boolean;
  // Cobro en línea por periodicidad (spec 014, FR-001): true = el botón inicia el checkout de
  // Fintoc; false = abre el formulario de intención. Free no la tiene: nunca inicia un cobro (FR-006)
  billing?: Record<Period, boolean>;
};

export type PlanText = { tagline: string; items: PlanItem[] };

export type PlansContent = {
  header: { title: string; subtitle: string };
  periods: { legend: string; monthly: string; annual: string; annualSaving: string };
  price: { perMonth: string; perYear: string; tax: string; freeForever: string };
  warehouses: { one: string; upTo: string; unlimited: string };
  includesFrom: string;
  recommended: string;
  soon: string;
  // Oferta Fundador (spec 013, FR-009/FR-010): se lee solo con founderOffer() de src/lib/pricing.ts
  founder: { badge: string; line: string };
  cta: { free: string; paid: string };
  plans: Record<PlanId, PlanText>;
  dialog: {
    title: string;
    summary: string;
    fields: { email: { label: string }; whatsapp: { label: string; hint: string } };
    errors: { email: { required: string; email: string }; whatsapp: { whatsapp: string } };
    // Anuncio en role="status"; "{n}" = cantidad de campos con error
    errorSummary: { one: string; other: string };
    submit: string;
    sending: string;
    close: string;
    sent: { title: string; body: string };
    failed: { text: string; link: string };
    privacyNote: { text: string; link: string };
  };
  // Mensaje de WhatsApp de los botones pagos sin JavaScript (research R5)
  noScriptWhatsapp: string;
  // Correo al owner: la ruta usa siempre el español (lo lee el owner); el inglés existe por el
  // Principio III.
  email: {
    subjectPrefix: string;
    labels: Record<
      "plan" | "period" | "price" | "founder" | "email" | "whatsapp" | "date" | "locale" | "origin",
      string
    >;
    yes: string; // valor de la línea "Oferta Fundador" (FR-021)
    localeNames: Record<Locale, string>;
  };
};

/** Los 3 planes, en el orden en que se muestran (FR-001). */
export const plans: Plan[] = [
  { id: "free", name: "Free", monthlyPrice: 0, warehouses: 1, recommended: false, includesFrom: null, founder: false },
  {
    id: "standard",
    name: "Standard",
    monthlyPrice: 11990,
    warehouses: 3,
    recommended: true,
    includesFrom: "free",
    // El owner la apaga a mano al completar los 100 (supuesto S-3): desaparecen juntas la
    // insignia, la línea de la tarjeta y la línea del correo
    // TEMPORAL (T046, spec 014): apagada solo para probar en la vista previa. Volver a true antes del merge.
    founder: false,
    billing: { monthly: true, annual: true },
  },
  {
    id: "premium",
    name: "Premium",
    monthlyPrice: 21990,
    warehouses: "unlimited",
    recommended: false,
    includesFrom: "standard",
    founder: false,
    billing: { monthly: true, annual: true },
  },
];

export const planes: Localized<PlansContent> = {
  es: {
    header: {
      title: "Planes y precios",
      subtitle: "Empieza gratis, para siempre. Cuando tu negocio crezca, elige el plan que te sirva.",
    },
    periods: { legend: "Periodicidad", monthly: "Mensual", annual: "Anual", annualSaving: "2 meses gratis" },
    price: { perMonth: "/mes", perYear: "/año", tax: "IVA incluido", freeForever: "Gratis para siempre" },
    warehouses: { one: "{n} bodega", upTo: "Hasta {n} bodegas", unlimited: "Bodegas ilimitadas" },
    includesFrom: "Todo lo de {plan}",
    recommended: "Recomendado",
    soon: "Próximamente",
    founder: {
      badge: "Fundador · primeros 100",
      line: "Los primeros 100 suscriptores obtienen Premium al precio de Standard, para siempre, mientras mantengan su suscripción activa.",
    },
    cta: { free: "Empezar gratis", paid: "Quiero el plan {plan}" },
    plans: {
      free: {
        tagline: "Para dejar el cuaderno y el Excel en una sola bodega.",
        items: [
          { text: "1 usuario" },
          { text: "Productos ilimitados" },
          { text: "Movimientos: entradas, salidas y ajustes" },
          { text: "Alertas de stock mínimo" },
          { text: "Funciona sin internet" },
          // Los 30 días de Standard son el período inicial de toda cuenta nueva, no una "prueba" (FR-007, FR-008)
          { text: "Los primeros 30 días con todo lo de Standard" },
        ],
      },
      standard: {
        tagline: "Para negocios con equipo y más de un local o bodega.",
        items: [
          { text: "Usuarios con roles (Administrador y Operador)" },
          { text: "Panel web" },
          { text: "Reportes y exportar a Excel" },
        ],
      },
      premium: {
        tagline: "Para negocios grandes: muchas bodegas, mucho inventario y un equipo que controlar.",
        items: [
          // Política comercial vigente, no una función de la app: no lleva "Próximamente" (S-4, FR-014)
          { text: "Recibe primero todas las novedades, antes que Standard" },
          { text: "Varias empresas en una cuenta", soon: true },
          { text: "Atención prioritaria" },
        ],
      },
    },
    dialog: {
      title: "Quiero el plan {plan}",
      summary: "{plan} · {period} · {price}",
      fields: {
        email: { label: "Correo" },
        whatsapp: { label: "WhatsApp (opcional)", hint: "Celular, por ejemplo +56 9 1234 5678" },
      },
      errors: {
        email: { required: "Escribe tu correo.", email: "Revisa el correo: debe verse como nombre@empresa.cl." },
        whatsapp: { whatsapp: "Revisa el WhatsApp: debe ser un celular chileno, por ejemplo +56 9 1234 5678." },
      },
      errorSummary: { one: "Revisa 1 campo.", other: "Revisa {n} campos." },
      submit: "Enviar",
      sending: "Enviando…",
      close: "Cerrar",
      sent: { title: "Recibimos tu interés en {plan}", body: "Te contactamos para contarte cómo empezar." },
      failed: { text: "No pudimos enviar tus datos. Inténtalo de nuevo o", link: "escríbenos desde Contacto" },
      privacyNote: {
        text: "Usamos tu correo y tu WhatsApp solo para contactarte sobre este plan.",
        link: "Política de privacidad",
      },
    },
    noScriptWhatsapp: "Hola, quiero el plan {plan} ({period})",
    email: {
      subjectPrefix: "Planes",
      labels: {
        plan: "Plan",
        period: "Periodicidad",
        price: "Precio mostrado",
        founder: "Oferta Fundador",
        email: "Correo",
        whatsapp: "WhatsApp",
        date: "Fecha y hora",
        locale: "Idioma de la página",
        origin: "Origen",
      },
      yes: "sí",
      localeNames: { es: "español", en: "inglés" },
    },
  },
  en: {
    header: {
      title: "Plans and pricing",
      subtitle: "Start free, forever. When your business grows, choose the plan that fits.",
    },
    periods: { legend: "Billing period", monthly: "Monthly", annual: "Yearly", annualSaving: "2 months free" },
    price: { perMonth: "/month", perYear: "/year", tax: "VAT included", freeForever: "Free forever" },
    warehouses: { one: "{n} warehouse", upTo: "Up to {n} warehouses", unlimited: "Unlimited warehouses" },
    includesFrom: "Everything in {plan}",
    recommended: "Recommended",
    soon: "Coming soon",
    founder: {
      badge: "Founder · first 100",
      line: "The first 100 subscribers get Premium at the Standard price, forever, as long as their subscription stays active.",
    },
    cta: { free: "Start free", paid: "I want the {plan} plan" },
    plans: {
      free: {
        tagline: "To leave the notebook and the spreadsheet behind in one warehouse.",
        items: [
          { text: "1 user" },
          { text: "Unlimited products" },
          { text: "Movements: stock in, stock out and adjustments" },
          { text: "Minimum stock alerts" },
          { text: "Works without internet" },
          { text: "Your first 30 days with everything in Standard" },
        ],
      },
      standard: {
        tagline: "For businesses with a team and more than one store or warehouse.",
        items: [
          { text: "Users with roles (Administrator and Operator)" },
          { text: "Web panel" },
          { text: "Reports and export to Excel" },
        ],
      },
      premium: {
        tagline: "For large businesses: many warehouses, lots of inventory and a team to manage.",
        items: [
          { text: "Get every new feature first, before Standard" },
          { text: "Several companies in one account", soon: true },
          { text: "Priority support" },
        ],
      },
    },
    dialog: {
      title: "I want the {plan} plan",
      summary: "{plan} · {period} · {price}",
      fields: {
        email: { label: "Email" },
        whatsapp: { label: "WhatsApp (optional)", hint: "Chilean mobile, for example +56 9 1234 5678" },
      },
      errors: {
        email: { required: "Enter your email.", email: "Check your email: it should look like name@company.com." },
        whatsapp: { whatsapp: "Check your WhatsApp: it must be a Chilean mobile, for example +56 9 1234 5678." },
      },
      errorSummary: { one: "Check 1 field.", other: "Check {n} fields." },
      submit: "Send",
      sending: "Sending…",
      close: "Close",
      sent: { title: "We got your interest in {plan}", body: "We'll contact you to tell you how to get started." },
      failed: { text: "We couldn't send your details. Try again or", link: "write to us from Contact" },
      privacyNote: {
        text: "We only use your email and WhatsApp to contact you about this plan.",
        link: "Privacy policy",
      },
    },
    noScriptWhatsapp: "Hi, I want the {plan} plan ({period})",
    email: {
      subjectPrefix: "Plans",
      labels: {
        plan: "Plan",
        period: "Billing period",
        price: "Price shown",
        founder: "Founder offer",
        email: "Email",
        whatsapp: "WhatsApp",
        date: "Date and time",
        locale: "Page language",
        origin: "Source",
      },
      yes: "yes",
      localeNames: { es: "Spanish", en: "English" },
    },
  },
};
