/**
 * Correos del cobro (spec 014, FR-031, FR-032). SOLO SERVIDOR. El webhook los envía según las
 * acciones que devuelve billing_procesar_evento, después del commit en la base.
 *
 * Texto plano, como los demás correos del sitio: nada se interpreta como HTML. Remitente:
 * BILLING_FROM_EMAIL ("Almaceo <pagos@almaceo.cl>", exige el dominio verificado en Resend,
 * research R12); sin ella, el remitente de prueba de Resend, que solo entrega al dueño de la cuenta.
 */
import { BRAND_NAME } from "@/content/site";
import { cobro } from "@/content/cobro";
import type { CustomerTemplate, OwnerTemplate } from "@/content/cobro";
import { planes, plans } from "@/content/planes";
import type { Locale } from "@/content/types";
import { formatCLP } from "@/lib/pricing";

/**
 * Datos que la base pone en cada acción de correo (contracts/billing-db.md). Todos opcionales:
 * cada plantilla usa los suyos.
 */
export type EmailData = {
  email?: string;
  plan?: "STANDARD" | "PREMIUM";
  periodicidad?: "MENSUAL" | "ANUAL";
  monto?: number;
  locale?: Locale;
  proximo_cobro?: string | null;
  proximo_intento?: string | null;
  hosted_invoice_url?: string | null;
  fundador?: boolean;
  fundador_n?: number | null;
};

const planName = (code?: string) => plans.find((p) => p.id === code?.toLowerCase())?.name ?? code ?? "";
const periodName = (code: string | undefined, locale: Locale) =>
  code === "ANUAL" ? planes[locale].periods.annual : code === "MENSUAL" ? planes[locale].periods.monthly : "";
const dateText = (iso: string | null | undefined, locale: Locale) =>
  iso ? new Date(iso).toLocaleDateString(locale === "es" ? "es-CL" : "en-US", { timeZone: "America/Santiago", dateStyle: "long" }) : "";

function fill(text: string, d: EmailData, locale: Locale): string {
  return text
    .replaceAll("{plan}", planName(d.plan))
    .replaceAll("{period}", periodName(d.periodicidad, locale))
    .replaceAll("{price}", d.monto ? formatCLP(d.monto) : "")
    .replaceAll("{email}", d.email ?? "")
    .replaceAll("{date}", dateText(d.proximo_intento ?? d.proximo_cobro, locale))
    .replaceAll("{url}", d.hosted_invoice_url ?? "");
}

/** Asunto y cuerpo de un correo al cliente, en el idioma en que contrató. */
export function customerEmail(template: CustomerTemplate, d: EmailData): { subject: string; text: string } {
  const locale = d.locale ?? "es";
  const c = cobro[locale].email;
  const t = c.customer[template];
  return { subject: fill(t.subject, d, locale), text: `${fill(t.body, d, locale)}\n\n${c.signature}` };
}

/**
 * Correo al owner, siempre en español (lo lee el owner; el inglés existe por el Principio III).
 * Lleva las líneas "Rótulo: valor" con los datos que haya; "Fundador N de 100" cuando aplica (FR-030).
 */
export function ownerEmail(template: OwnerTemplate, d: EmailData): { subject: string; text: string } {
  const c = cobro.es.email;
  const l = c.labels;
  const t = c.owner[template];
  const lines: [string, string][] = [
    [l.plan, planName(d.plan)],
    [l.period, periodName(d.periodicidad, "es")],
    [l.price, d.monto ? `${formatCLP(d.monto)} IVA incluido` : ""],
    [l.founder, d.fundador ? `sí · Fundador ${d.fundador_n ?? "?"} de 100` : ""],
    [l.email, d.email ?? ""],
    [l.date, new Date().toLocaleString("es-CL", { timeZone: "America/Santiago" })],
  ];
  const body = lines
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
  return { subject: fill(t.subject, d, "es"), text: `${fill(t.body, d, "es")}\n\n${body}` };
}

/** Envía con Resend. Devuelve false si falla (el webhook lo registra y sigue: el estado ya se guardó). */
export async function sendEmail(to: string, mail: { subject: string; text: string }, replyTo?: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("[billing-email] Falta RESEND_API_KEY");
    return false;
  }
  const from = process.env.BILLING_FROM_EMAIL || `${BRAND_NAME} cobros <onboarding@resend.dev>`;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject: mail.subject, text: mail.text, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  if (!res.ok) {
    // Sin el destinatario en el log: solo el código de Resend
    console.error("[billing-email] Resend respondió", res.status);
    return false;
  }
  return true;
}
