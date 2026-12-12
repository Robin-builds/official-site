/**
 * COBRO DE SUSCRIPCIÓN (spec 014): diálogo de contratación, página de retorno del pago y correos.
 *
 * Reglas de la constitución (7.0.0) que aplican a este archivo:
 * - Principio I: la página de retorno NO muestra montos (solo Planes puede); los correos sí.
 *   Nada aquí promete boletas ni facturas.
 * - Principio III: cada texto en español e inglés; el inglés no dice más que el español.
 * - Principio VII: tuteo, sin jerga ("se cobra solo cada mes", no "suscripción recurrente").
 *
 * Plantillas: "{plan}", "{period}", "{price}", "{date}", "{email}", "{n}", "{url}" se reemplazan al usar.
 */
import type { Localized } from "./types";

/** Campos del diálogo de contratación (FR-002). */
export type CheckoutField = "email" | "rut" | "name";

/** Motivos con que /api/checkout rechaza (contracts/routes.md). */
export type CheckoutReason = "ALREADY_SUBSCRIBED" | "MANUAL_PAYMENT_ACTIVE" | "UNAVAILABLE";

/** Estados de la página de retorno (FR-009). */
export type PaymentState = "CONFIRMADO" | "EN_PROCESO" | "SIN_COBRO";

/** Correos que el webhook envía (contracts/billing-db.md, acciones de billing_procesar_evento). */
export type CustomerTemplate = "CONFIRMADO" | "COBRO_FALLIDO" | "CANCELADA";
export type OwnerTemplate = "NUEVA_SUSCRIPCION" | "COBRO_FALLIDO" | "CANCELADA" | "SIN_CUENTA" | "DUPLICADO";

export type CobroContent = {
  dialog: {
    title: string;
    intro: string;
    fields: Record<CheckoutField, { label: string; hint?: string }>;
    errors: {
      email: { required: string; email: string };
      rut: { required: string; rut: string };
      name: { required: string; long: string };
    };
    errorSummary: { one: string; other: string };
    summary: { charge: Record<"monthly" | "annual", string>; founder: string };
    provider: string;
    submit: string;
    sending: string;
    close: string;
    reasons: Record<CheckoutReason, string>;
    // Respaldo cuando el cobro en línea no está disponible (FR-008)
    fallback: string;
  };
  payment: {
    metaTitle: string;
    metaDescription: string;
    states: Record<PaymentState, { title: string; body: string }>;
    labels: { plan: string; period: string; nextCharge: string; email: string };
    // Tras 2 minutos en proceso (FR-010)
    later: string;
    refresh: string;
    retry: string;
    // Cancelar, cambiar o devolver: escribiendo al owner (FR-033, Principio IV)
    help: string;
    contact: string;
  };
  email: {
    customer: Record<CustomerTemplate, { subject: string; body: string }>;
    owner: Record<OwnerTemplate, { subject: string; body: string }>;
    labels: { plan: string; period: string; price: string; founder: string; email: string; date: string };
    signature: string;
  };
};

export const cobro: Localized<CobroContent> = {
  es: {
    dialog: {
      title: "Contratar {plan}",
      intro: "Usa el correo con que entras a la app: así tu plan se activa solo en tu cuenta.",
      fields: {
        email: { label: "Correo de tu cuenta de Almaceo" },
        rut: { label: "RUT", hint: "De la persona o empresa que paga, por ejemplo 12.345.678-5" },
        name: { label: "Nombre o razón social" },
      },
      errors: {
        email: { required: "Escribe tu correo.", email: "Revisa el correo: debe verse como nombre@empresa.cl." },
        rut: { required: "Escribe tu RUT.", rut: "Revisa el RUT: el dígito verificador no coincide." },
        name: { required: "Escribe tu nombre o razón social.", long: "El nombre puede tener hasta 100 caracteres." },
      },
      errorSummary: { one: "Revisa 1 campo.", other: "Revisa {n} campos." },
      summary: {
        charge: { monthly: "Se cobra solo cada mes. Puedes cancelar cuando quieras.", annual: "Se cobra solo cada año. Puedes cancelar cuando quieras." },
        founder: "Eres de los primeros 100: recibes Premium al precio de Standard mientras mantengas tu suscripción.",
      },
      provider: "El pago lo procesa Fintoc con tarjeta o con cargo automático en tu cuenta bancaria.",
      submit: "Ir a pagar",
      sending: "Preparando el pago…",
      close: "Cerrar",
      reasons: {
        ALREADY_SUBSCRIBED: "Ese correo ya tiene una suscripción. Si quieres cambiar de plan, escríbenos desde Contacto.",
        MANUAL_PAYMENT_ACTIVE: "Esa cuenta ya tiene un plan pagado. Para cambiarlo, escríbenos desde Contacto.",
        UNAVAILABLE: "Ahora no pudimos preparar el pago. No se te cobró nada.",
      },
      fallback: "Déjanos tus datos y te contactamos",
    },
    payment: {
      metaTitle: "Estado de tu pago",
      metaDescription: "Revisa si tu pago del plan de Almaceo se confirmó.",
      states: {
        CONFIRMADO: { title: "Pago confirmado", body: "Tu plan ya está activo. Entra a la app con este correo y lo verás habilitado. Si aún no tienes cuenta, créala con este mismo correo." },
        EN_PROCESO: { title: "Pago en proceso", body: "Estamos esperando la confirmación de tu banco. Esta página se actualiza sola." },
        SIN_COBRO: { title: "No se realizó el cobro", body: "No se te cobró nada. Puedes intentarlo de nuevo cuando quieras." },
      },
      labels: { plan: "Plan", period: "Periodicidad", nextCharge: "Próximo cobro", email: "Cuenta" },
      later: "La confirmación está tardando. Te avisaremos por correo apenas llegue.",
      refresh: "Actualizar",
      retry: "Volver a los planes",
      help: "Para cancelar, cambiar de plan o pedir una devolución, escríbenos.",
      contact: "Ir a Contacto",
    },
    email: {
      customer: {
        CONFIRMADO: {
          subject: "Tu plan {plan} de Almaceo está activo",
          body: "Recibimos tu pago. Tu plan {plan} ({period}) ya está activo para el correo {email}.\nEntra a la app con ese correo y lo verás habilitado. Si aún no tienes cuenta, créala con ese mismo correo.\n\nMonto: {price}\nPróximo cobro: {date}\n\nPara cancelar, cambiar de plan o pedir una devolución, responde este correo.",
        },
        COBRO_FALLIDO: {
          subject: "No pudimos cobrar tu plan {plan} de Almaceo",
          body: "El cobro de tu plan {plan} no se pudo completar. Tu plan sigue activo mientras lo intentamos de nuevo.\n\nPróximo intento: {date}\nSi prefieres pagar ahora o cambiar tu medio de pago: {url}\n\nSi tienes dudas, responde este correo.",
        },
        CANCELADA: {
          subject: "Tu plan {plan} de Almaceo se canceló",
          body: "Tu suscripción al plan {plan} se canceló y tu cuenta {email} volvió al plan Free. Tus datos siguen ahí.\n\nPuedes volver a contratar cuando quieras desde la página de planes. Si crees que es un error, responde este correo.",
        },
      },
      owner: {
        NUEVA_SUSCRIPCION: { subject: "Cobro · nueva suscripción · {plan} · {period}", body: "Nueva suscripción pagada." },
        COBRO_FALLIDO: { subject: "Cobro · falló un cobro · {plan}", body: "Falló el cobro de una suscripción. Fintoc lo reintentará; el cliente recibió el enlace para pagar.\nPróximo intento: {date}" },
        CANCELADA: { subject: "Cobro · suscripción cancelada · {plan}", body: "Una suscripción quedó cancelada y la cuenta volvió a Free." },
        SIN_CUENTA: { subject: "Cobro · pago de un correo sin cuenta", body: "Llegó un pago de un correo que no tiene cuenta en la app. El plan se activará solo cuando se cree una cuenta con ese correo. Conviene escribirle al cliente." },
        DUPLICADO: { subject: "Cobro · pago duplicado: devolver", body: "Llegó un segundo pago de un correo que ya tenía una suscripción vigente. Se canceló esa segunda suscripción en Fintoc; falta devolver el pago desde el panel de Fintoc." },
      },
      labels: { plan: "Plan", period: "Periodicidad", price: "Monto", founder: "Oferta Fundador", email: "Correo", date: "Fecha" },
      signature: "Almaceo",
    },
  },
  en: {
    dialog: {
      title: "Get {plan}",
      intro: "Use the email you sign in to the app with: that way your plan turns on in your account by itself.",
      fields: {
        email: { label: "Email of your Almaceo account" },
        rut: { label: "RUT (Chilean tax ID)", hint: "Of the person or company paying, for example 12.345.678-5" },
        name: { label: "Name or company name" },
      },
      errors: {
        email: { required: "Enter your email.", email: "Check your email: it should look like name@company.com." },
        rut: { required: "Enter your RUT.", rut: "Check your RUT: the check digit doesn't match." },
        name: { required: "Enter your name or company name.", long: "The name can be up to 100 characters." },
      },
      errorSummary: { one: "Check 1 field.", other: "Check {n} fields." },
      summary: {
        charge: { monthly: "Charged automatically every month. You can cancel anytime.", annual: "Charged automatically every year. You can cancel anytime." },
        founder: "You're among the first 100: you get Premium at the Standard price as long as you keep your subscription.",
      },
      provider: "Fintoc processes the payment by card or by automatic debit from your bank account. Its page may be in Spanish.",
      submit: "Go to payment",
      sending: "Preparing the payment…",
      close: "Close",
      reasons: {
        ALREADY_SUBSCRIBED: "That email already has a subscription. To change plans, write to us from Contact.",
        MANUAL_PAYMENT_ACTIVE: "That account already has a paid plan. To change it, write to us from Contact.",
        UNAVAILABLE: "We couldn't prepare the payment right now. You were not charged.",
      },
      fallback: "Leave your details and we'll contact you",
    },
    payment: {
      metaTitle: "Your payment status",
      metaDescription: "Check whether your Almaceo plan payment was confirmed.",
      states: {
        CONFIRMADO: { title: "Payment confirmed", body: "Your plan is now active. Sign in to the app with this email and you'll see it turned on. If you don't have an account yet, create it with this same email." },
        EN_PROCESO: { title: "Payment in progress", body: "We're waiting for your bank's confirmation. This page updates by itself." },
        SIN_COBRO: { title: "No charge was made", body: "You were not charged. You can try again whenever you want." },
      },
      labels: { plan: "Plan", period: "Billing period", nextCharge: "Next charge", email: "Account" },
      later: "The confirmation is taking a while. We'll email you as soon as it arrives.",
      refresh: "Refresh",
      retry: "Back to plans",
      help: "To cancel, change plans or ask for a refund, write to us.",
      contact: "Go to Contact",
    },
    email: {
      customer: {
        CONFIRMADO: {
          subject: "Your Almaceo {plan} plan is active",
          body: "We received your payment. Your {plan} plan ({period}) is now active for the email {email}.\nSign in to the app with that email and you'll see it turned on. If you don't have an account yet, create it with that same email.\n\nAmount: {price}\nNext charge: {date}\n\nTo cancel, change plans or ask for a refund, reply to this email.",
        },
        COBRO_FALLIDO: {
          subject: "We couldn't charge your Almaceo {plan} plan",
          body: "The charge for your {plan} plan didn't go through. Your plan stays active while we try again.\n\nNext attempt: {date}\nIf you'd rather pay now or change your payment method: {url}\n\nIf you have questions, reply to this email.",
        },
        CANCELADA: {
          subject: "Your Almaceo {plan} plan was canceled",
          body: "Your {plan} subscription was canceled and your account {email} went back to the Free plan. Your data is still there.\n\nYou can subscribe again anytime from the plans page. If you think this is a mistake, reply to this email.",
        },
      },
      owner: {
        NUEVA_SUSCRIPCION: { subject: "Billing · new subscription · {plan} · {period}", body: "New paid subscription." },
        COBRO_FALLIDO: { subject: "Billing · a charge failed · {plan}", body: "A subscription charge failed. Fintoc will retry; the customer got the payment link.\nNext attempt: {date}" },
        CANCELADA: { subject: "Billing · subscription canceled · {plan}", body: "A subscription was canceled and the account went back to Free." },
        SIN_CUENTA: { subject: "Billing · payment from an email without an account", body: "A payment arrived from an email that has no account in the app. The plan will turn on by itself once an account is created with that email. It's worth writing to the customer." },
        DUPLICADO: { subject: "Billing · duplicate payment: refund", body: "A second payment arrived from an email that already had an active subscription. That second subscription was canceled in Fintoc; the payment still needs to be refunded from the Fintoc dashboard." },
      },
      labels: { plan: "Plan", period: "Billing period", price: "Amount", founder: "Founder offer", email: "Email", date: "Date" },
      signature: "Almaceo",
    },
  },
};
