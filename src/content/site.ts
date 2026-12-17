/**
 * CONTENIDO COMÚN DEL SITIO: URLs, idiomas, registro de páginas y textos de marca, menú,
 * pie, accesibilidad y 404. Lo leen todas las páginas en ambos idiomas.
 *
 * Reglas de la constitución que aplican a este archivo:
 * - Principio I (veracidad): solo funcionalidades que existen hoy en la app publicada.
 * - Principio II: todas las URLs de destino viven en URLS; ningún componente tiene URLs.
 * - Principio III: cada texto existe en español e inglés (`Localized<T>`).
 * - Principio VII: español de Chile con tuteo; inglés claro en segunda persona; sin jerga.
 */
import type { Cta, Locale, Localized, Page } from "./types";
import { readyGuides } from "./guias";

/* ------------------------------------------------------------------ */
/* URLs: cambiar aquí actualiza todos los botones y enlaces            */
/* ------------------------------------------------------------------ */

// Número de WhatsApp de Almaceo (+56 9 5759 6588), formato internacional sin "+" ni espacios.
// Si cambia, hay que regenerar los QR de public/contact/ (comandos en src/content/contacto.ts).
const WHATSAPP_NUMBER = "56957596588";

// wa.me abre WhatsApp (app o web) con el mensaje ya escrito; el texto debe ir codificado.
// Exportada para que el formulario de Contacto arme su enlace con el mismo número (spec 006 R2).
export const whatsappLink =(message: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

/**
 * Nombre de la marca (spec 011): fuente única para metadata, imagen para compartir, 404, logo y
 * remitente de los correos. El copy de cada página lo escribe literal.
 */
export const BRAND_NAME = "Almaceo";

/**
 * Dirección canónica del sitio cuando `NEXT_PUBLIC_SITE_URL` no está definida (spec 015, FR-004).
 * Única aparición del dominio en el código del sitio.
 */
const SITE_URL_FALLBACK = "https://almaceo.cl";

/**
 * Dirección del sitio a partir de la variable de build (spec 015, research R3): sin valor usa el
 * respaldo; con valor exige un origen https sin ruta, query ni fragmento, y lo devuelve normalizado
 * (sin barra final, host en minúsculas). Un valor inválido lanza un error y hace fallar el build.
 */
export function resolveSiteUrl(raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) return SITE_URL_FALLBACK;
  const invalid = () => new Error(`NEXT_PUBLIC_SITE_URL inválida: "${value}". Debe ser un origen https, p. ej. ${SITE_URL_FALLBACK} (spec 015, FR-004)`);
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw invalid();
  }
  const isOrigin = url.pathname === "/" && !url.search && !url.hash && !url.username && !url.password;
  if (url.protocol !== "https:" || !isOrigin) throw invalid();
  return url.origin;
}

// Se fija al construir: cambiar la variable en Vercel exige redeploy (spec 015, research R2).
// Constante aparte para derivar de ella el enlace al panel (spec 016, research R5).
const SITE = resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

export const URLS = {
  site: SITE,
  // Hoy apunta a la prueba cerrada; cambiar a la ficha de producción cuando esté publicada.
  googlePlay: "https://play.google.com/apps/testing/cl.storeflow.app",
  whatsappNumber: WHATSAPP_NUMBER,
  // Mensajes precargados en el idioma de la página (research R20, FR-030)
  whatsappGeneral: whatsappLink("Hola, quiero saber más de Almaceo"),
  whatsappGeneralEn: whatsappLink("Hi, I'd like to know more about Almaceo"),
  whatsappPartner: whatsappLink("Hola, quiero ser partner de Almaceo"),
  whatsappPartnerEn: whatsappLink("Hi, I'd like to become an Almaceo partner"),
  // Política externa: null mientras no exista una. Sin ella ni página propia, no se enlaza
  // privacidad en ningún lado (ver privacyHref en lib/i18n).
  privacyPolicy: null as string | null,
  // Inicio de sesión de la versión web (panel web) para usuarios existentes. Panel web en el dominio
  // del sitio (spec 016, FR-001); el sitio lo reenvía al dashboard (next.config.ts)
  webAppLogin: `${SITE}/dashboard`,
  // Origen de producción del panel web, al que next.config.ts reenvía /dashboard (spec 016, FR-005).
  // El literal aparece exactamente 1 vez en src/ (SC-004) y 0 veces en el HTML publicado (FR-004).
  // E2E_DASHBOARD_ORIGIN existe solo para las pruebas e2e, como FINTOC_API_BASE; en Vercel no se define.
  dashboardOrigin: process.env.E2E_DASHBOARD_ORIGIN || "https://storeflow-dashboard-bice.vercel.app",
  // Script de medición de clics, solo en Planes: sin cookies ni datos personales
  // (constitución 5.0.0, Principio IV; spec 009 research R1)
  umamiScript: "https://cloud.umami.is/script.js",
  // Cobro de suscripción (spec 014). API de Fintoc v2: solo la usa el servidor. FINTOC_API_BASE
  // existe solo para las pruebas e2e, que la apuntan a un servidor simulado (research R15).
  fintocApi: process.env.FINTOC_API_BASE || "https://api.fintoc.com/v2",
  // Página de retorno del checkout, por idioma; Fintoc vuelve aquí con ?i=<intento>
  paymentReturn: { es: "/planes/pago", en: "/en/plans/payment" },
} as const;

/** Qué enlace de WhatsApp usa cada idioma. */
export const whatsapp: Localized<{ general: string; partner: string }> = {
  es: { general: URLS.whatsappGeneral, partner: URLS.whatsappPartner },
  en: { general: URLS.whatsappGeneralEn, partner: URLS.whatsappPartnerEn },
};

/* ------------------------------------------------------------------ */
/* Idiomas                                                             */
/* ------------------------------------------------------------------ */

/**
 * Interruptor del inglés (research R18, FR-031). Con `en.published = false`:
 * sin selector ES/EN, sin hreflang ni sitemap en inglés, y el layout `(en)` responde
 * "no encontrada" en toda dirección `/en/...`. Solo pasa a `true` tras la revisión del owner.
 */
export const languages: Record<Locale, { published: boolean }> = {
  es: { published: true },
  en: { published: true },
};

/* ------------------------------------------------------------------ */
/* Registro de páginas: alimenta menú, pie, selector, sitemap y head   */
/* ------------------------------------------------------------------ */

export const pages: Page[] = [
  {
    key: "home",
    inNav: false, // se llega por la marca
    published: true,
    locales: {
      es: {
        href: "/",
        navLabel: "Inicio",
        title: "Control de inventario desde el celular para pymes",
        description:
          "Controla el stock de todas tus bodegas desde el celular, aunque no tengas internet. Cada entrada y salida queda registrada con su fecha. Pruébala gratis en Android.",
      },
      en: {
        href: "/en",
        navLabel: "Home",
        title: "Inventory control from your phone for small businesses",
        description:
          "Track stock across all your warehouses from your phone, even without internet. Every stock in and stock out is recorded with its date. Try it free on Android.",
      },
    },
  },
  {
    key: "features",
    inNav: true,
    published: true,
    locales: {
      es: {
        href: "/funcionalidades",
        navLabel: "Funcionalidades",
        title: "Funcionalidades",
        description:
          "Todo lo que hace Almaceo: escaneo, entradas y salidas, lotes y vencimientos, bodegas, alertas de stock, roles, historial, panel web y más.",
      },
      en: {
        href: "/en/features",
        navLabel: "Features",
        title: "Features",
        description:
          "Everything Almaceo does: scanning, stock in and out, batches and expiry dates, warehouses, stock alerts, roles, history, web panel and more.",
      },
    },
  },
  {
    key: "business",
    inNav: true,
    published: true,
    locales: {
      es: {
        href: "/para-tu-negocio",
        navLabel: "Para tu negocio",
        title: "Para tu negocio",
        description:
          "Cómo Almaceo ayuda a minimarkets, ferreterías, distribuidoras y bodegas a saber qué stock tienen y dónde.",
      },
      en: {
        href: "/en/for-your-business",
        navLabel: "For your business",
        title: "For your business",
        description:
          "How Almaceo helps convenience stores, hardware stores, distributors and warehouses know what stock they have and where.",
      },
    },
  },
  {
    // Planes (spec 009): entre "Para tu negocio" y "Preguntas frecuentes" (research R10)
    key: "plans",
    inNav: true,
    published: true,
    locales: {
      es: {
        href: "/planes",
        navLabel: "Planes",
        title: "Planes y precios",
        description:
          "Free, Standard y Premium: qué incluye cada plan de Almaceo y sus precios. Empieza gratis, para siempre.",
      },
      en: {
        href: "/en/plans",
        navLabel: "Plans",
        title: "Plans and pricing",
        description:
          "Free, Standard and Premium: what each Almaceo plan includes and its prices. Start free, forever.",
      },
    },
  },
  {
    key: "faq",
    // Ya no en el encabezado: solo en el pie (spec 010 FR-001/FR-002)
    inNav: false,
    published: true,
    locales: {
      es: {
        href: "/preguntas-frecuentes",
        navLabel: "Preguntas frecuentes",
        title: "Preguntas frecuentes",
        description:
          "Respuestas sobre Almaceo: uso sin internet, precio, dónde quedan tus datos, compatibilidad e idioma de la app.",
      },
      en: {
        href: "/en/faq",
        navLabel: "FAQ",
        title: "Frequently asked questions",
        description:
          "Answers about Almaceo: using it without internet, pricing, where your data is kept, compatibility and app language.",
      },
    },
  },
  {
    key: "help",
    // Ya no en el encabezado: solo en el pie (spec 010 FR-001/FR-002)
    inNav: false,
    // Ayuda existe solo si hay al menos una guía lista (FR-014)
    published: readyGuides().length > 0,
    locales: {
      es: {
        href: "/ayuda",
        navLabel: "Ayuda",
        title: "Ayuda",
        description: "Guías paso a paso para empezar con Almaceo y sacarle provecho en tu bodega.",
      },
      en: {
        href: "/en/help",
        navLabel: "Help",
        title: "Help",
        description: "Step-by-step guides to get started with Almaceo and make the most of it in your warehouse.",
      },
    },
  },
  {
    key: "contact",
    // Ya no en el encabezado: solo en el pie (spec 010 FR-001/FR-002)
    inNav: false,
    published: true,
    locales: {
      es: {
        href: "/contacto",
        navLabel: "Contacto",
        title: "Contacto",
        description: "Déjanos tus datos y te contactamos, o escríbenos directo por WhatsApp para conversar sobre Almaceo.",
      },
      en: {
        href: "/en/contact",
        navLabel: "Contact",
        title: "Contact",
        description: "Leave us your details and we'll contact you, or message us directly on WhatsApp to talk about Almaceo.",
      },
    },
  },
  {
    key: "download",
    inNav: false, // la CTA del encabezado va directo a Google Play (SC-001)
    published: true,
    locales: {
      es: {
        href: "/descargar",
        navLabel: "Descargar",
        title: "Descargar",
        description: "Descarga Almaceo gratis en Google Play. Solo necesitas un celular Android.",
      },
      en: {
        href: "/en/download",
        navLabel: "Download",
        title: "Download",
        description: "Download Almaceo for free on Google Play. All you need is an Android phone.",
      },
    },
  },
  {
    key: "partner",
    inNav: false, // solo en el pie (FR-010)
    published: true,
    locales: {
      es: {
        href: "/se-partner",
        navLabel: "Sé partner",
        title: "Sé partner",
        description:
          "¿Eres contador o asesoras pymes? Recomienda Almaceo a tus clientes y conversemos por WhatsApp.",
      },
      en: {
        href: "/en/partner",
        navLabel: "Become a partner",
        title: "Become a partner",
        description:
          "Are you an accountant or do you advise small businesses? Recommend Almaceo to your clients and let's talk on WhatsApp.",
      },
    },
  },
  {
    key: "privacy",
    inNav: false,
    // La publicación real depende del texto de cada idioma (privacidad.ts, research R11)
    published: true,
    locales: {
      es: {
        href: "/privacidad",
        navLabel: "Privacidad",
        title: "Política de privacidad",
        description: "Política de privacidad de Almaceo.",
      },
      en: {
        href: "/en/privacy",
        navLabel: "Privacy",
        title: "Privacy policy",
        description: "Almaceo privacy policy.",
      },
    },
  },
];

/* ------------------------------------------------------------------ */
/* Textos comunes por idioma                                           */
/* ------------------------------------------------------------------ */

// Wordmark en dos tonos: "ALMA" en cian y "CEO" en naranja (spec 012); igual en ambos idiomas.
const brand = { wordmark: { first: "ALMA", second: "CEO", accessibleName: BRAND_NAME } };

const ctaPrincipalEs: Cta = { label: "Pruébala gratis", href: URLS.googlePlay };
const ctaPrincipalEn: Cta = { label: "Try it free", href: URLS.googlePlay };

const uiEs = {
  brand,
  ctaPrincipal: ctaPrincipalEs,
  // Ancla del enlace "Saltar al contenido" (contracts/routes.md)
  contentId: "contenido",
  // Pie de la imagen para compartir de cada página
  ogNote: "Gratis para empezar · App para Android",
  // Textos de apoyo para accesibilidad (no visibles, pero también son copy)
  a11y: {
    newTab: "(se abre en una pestaña nueva)",
    step: "Paso",
    home: "Almaceo, ir al inicio",
    skip: "Saltar al contenido",
    themeToggle: "Modo oscuro",
    mainNav: "Navegación principal",
    menuOpen: "Abrir menú",
    menuClose: "Cerrar menú",
  },
  nav: {
    cta: ctaPrincipalEs,
    // Acceso utilitario para usuarios existentes: no es conversión (Principio II)
    login: { label: "Ingresar", href: URLS.webAppLogin } satisfies Cta,
  },
  footer: {
    navLabel: "Enlaces de Almaceo",
    tagline: "Control de inventario para pymes chilenas.",
    byline: "Almaceo · Hecho en Chile",
    pagesTitle: "Sitio",
    moreTitle: "Contacto y cuenta",
    privacyLabel: "Política de privacidad",
    loginLabel: "Ingresar a la versión web",
    themeLabel: "Tema",
  },
  notFound: {
    metaTitle: "Página no encontrada",
    title: "No encontramos esta página",
    body: "Puede que la dirección esté mal escrita o que la página ya no exista.",
    home: "Ir al inicio",
    download: "Descargar Almaceo",
  },
  languageSwitch: {
    label: "Idioma",
    es: { short: "ES", name: "Español" },
    en: { short: "EN", name: "English" },
  },
  // Etiquetas reutilizadas en varias páginas
  common: {
    seeGuide: "Ver la guía",
    seeFeature: "Ver la funcionalidad",
    adminOnly: "Solo Administrador",
    benefitLabel: "Para qué te sirve",
    onThisPage: "En esta página",
  },
};

export const ui: Localized<typeof uiEs> = {
  es: uiEs,
  en: {
    brand,
    ctaPrincipal: ctaPrincipalEn,
    contentId: "content",
    ogNote: "Free to start · Android app",
    a11y: {
      newTab: "(opens in a new tab)",
      step: "Step",
      home: "Almaceo, go to home page",
      skip: "Skip to content",
      themeToggle: "Dark mode",
      mainNav: "Main navigation",
      menuOpen: "Open menu",
      menuClose: "Close menu",
    },
    nav: {
      cta: ctaPrincipalEn,
      login: { label: "Log in", href: URLS.webAppLogin },
    },
    footer: {
      navLabel: "Almaceo links",
      tagline: "Inventory control for small businesses.",
      byline: "Almaceo · Made in Chile",
      pagesTitle: "Site",
      moreTitle: "Contact and account",
      privacyLabel: "Privacy policy",
      loginLabel: "Log in to the web version",
      themeLabel: "Theme",
    },
    notFound: {
      metaTitle: "Page not found",
      title: "We couldn't find this page",
      body: "The address may be mistyped, or the page may no longer exist.",
      home: "Go to home page",
      download: "Download Almaceo",
    },
    languageSwitch: {
      label: "Language",
      es: { short: "ES", name: "Español" },
      en: { short: "EN", name: "English" },
    },
    common: {
      seeGuide: "See the guide",
      seeFeature: "See the feature",
      adminOnly: "Administrator only",
      benefitLabel: "How it helps you",
      onThisPage: "On this page",
    },
  },
};
