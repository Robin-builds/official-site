/**
 * Integración con Fintoc (spec 014). SOLO SERVIDOR: usa FINTOC_SECRET_KEY y FINTOC_WEBHOOK_SECRET.
 *
 * Firmas verificadas contra la documentación oficial de Fintoc (Context7 /websites/fintoc,
 * 2026-12-12), sin SDK (research R3):
 * - Checkout Session en modo suscripción: POST /v2/checkout_sessions con flow "subscription"
 *   (research R4).
 * - Cancelar suscripción: POST /v2/subscriptions/{id}/cancel (409 = ya estaba cancelada).
 * - Firma del webhook: cabecera Fintoc-Signature "t=<unix>,v1=<hex>", HMAC-SHA256 de "t.cuerpo"
 *   con el secreto del endpoint; tolerancia recomendada 5 minutos (research R5).
 * - Autenticación: cabecera Authorization con la clave secreta, sin "Bearer".
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { URLS } from "@/content/site";
import type { Period } from "@/content/planes";
import type { PaidPlanId } from "@/lib/planes";

/** Tolerancia contra repeticiones de un aviso firmado (documentación de Fintoc: 5 minutos). */
export const SIGNATURE_TOLERANCE_S = 300;

/**
 * Intervalo del plan anual. Por confirmar en modo test (tarea T046, research R4): si Fintoc no
 * acepta "year", se cambia a { interval: "month", interval_count: 12 } aquí y en ningún otro lugar.
 */
export const ANNUAL_INTERVAL = { interval: "year", interval_count: 1 } as const;
const MONTHLY_INTERVAL = { interval: "month", interval_count: 1 } as const;

export class FintocError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "FintocError";
  }
}

async function fintoc<T>(path: string, body?: unknown, method: "GET" | "POST" = "POST"): Promise<T> {
  const key = process.env.FINTOC_SECRET_KEY;
  if (!key) throw new FintocError("[fintoc] Falta FINTOC_SECRET_KEY");
  let res: Response;
  try {
    res = await fetch(`${URLS.fintocApi}${path}`, {
      method,
      headers: { Authorization: key, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new FintocError(`[fintoc] Sin conexión (${path})`);
  }
  if (!res.ok) {
    // Solo el código y el tipo de error de Fintoc: su mensaje puede repetir datos del cliente
    let code = "";
    try {
      code = ((await res.json()) as { error?: { code?: string } }).error?.code ?? "";
    } catch {}
    throw new FintocError(`[fintoc] ${path} respondió ${res.status} ${code}`.trim(), res.status);
  }
  return (await res.json()) as T;
}

/**
 * Origen al que vuelve el cliente tras pagar. En una vista previa de Vercel (modo test de Fintoc)
 * vuelve a esa misma vista previa, que tiene este código; en producción, al dominio del sitio.
 * VERCEL_BRANCH_URL es una variable de sistema de Vercel (host sin protocolo).
 */
function returnOrigin(): string {
  const branch = process.env.VERCEL_ENV === "preview" ? process.env.VERCEL_BRANCH_URL : undefined;
  return branch ? `https://${branch}` : URLS.site;
}

/**
 * Crea la Checkout Session que inscribe tarjeta o PAC y cobra solo cada período (FR-004, FR-005).
 * El monto llega ya calculado por chargeFor(): aquí no se decide ningún precio.
 */
export async function createSubscriptionCheckout(p: {
  intentoId: string;
  plan: PaidPlanId;
  planName: string;
  period: Period;
  amount: number;
  locale: "es" | "en";
  customer: { email: string; rut: string; name: string };
}): Promise<{ redirectUrl: string; checkoutId: string; customerId: string }> {
  const back = `${returnOrigin()}${URLS.paymentReturn[p.locale]}?i=${p.intentoId}`;
  const recurring = p.period === "annual" ? ANNUAL_INTERVAL : MONTHLY_INTERVAL;
  const productName = `Almaceo ${p.planName} (${p.period === "annual" ? "anual" : "mensual"})`;

  type Session = { id: string; redirect_url: string; customer: string | { id: string } };
  const create = (customer: Record<string, unknown>) =>
    fintoc<Session>("/checkout_sessions", {
      flow: "subscription",
      // CLP no tiene unidad menor: 11990 = $11.990
      amount: p.amount,
      currency: "CLP",
      success_url: back,
      cancel_url: back,
      payment_method_types: ["card", "pac"],
      ...customer,
      line_items: [
        {
          price_data: { currency: "CLP", unit_amount: p.amount, product_data: { name: productName }, recurring },
          quantity: 1,
        },
      ],
      metadata: { intento_id: p.intentoId, plan: p.plan, period: p.period },
    });

  let session: Session;
  try {
    session = await create({
      customer_data: {
        tax_id: { type: "cl_rut", value: p.customer.rut },
        name: p.customer.name,
        email: p.customer.email,
      },
    });
  } catch (e) {
    // 409: ya existe un cliente de Fintoc con ese RUT (por ejemplo, alguien que vuelve a contratar).
    // Fintoc pide reutilizarlo con `customer` en vez de `customer_data`.
    if (!(e instanceof FintocError && e.status === 409)) throw e;
    const existing = await customerByRut(p.customer.rut);
    if (!existing) throw e;
    session = await create({ customer: existing });
  }

  const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id;
  if (!session.redirect_url || !session.id || !customerId) throw new FintocError("[fintoc] Respuesta de checkout incompleta");
  return { redirectUrl: session.redirect_url, checkoutId: session.id, customerId };
}

/** Id del cliente de Fintoc con ese RUT, o null. Fintoc acepta el RUT con o sin puntos y guion. */
async function customerByRut(rut: string): Promise<string | null> {
  const q = new URLSearchParams({ tax_id: rut, tax_id_type: "cl_rut", limit: "1" });
  const list = await fintoc<{ id?: string }[] | { data?: { id?: string }[] }>(`/customers?${q}`, undefined, "GET");
  const first = Array.isArray(list) ? list[0] : list.data?.[0];
  return typeof first?.id === "string" ? first.id : null;
}

/** Cancela una suscripción en Fintoc. "Ya estaba cancelada" (409) cuenta como éxito. */
export async function cancelSubscription(id: string): Promise<void> {
  try {
    await fintoc(`/subscriptions/${encodeURIComponent(id)}/cancel`);
  } catch (e) {
    if (e instanceof FintocError && e.status === 409) return;
    throw e;
  }
}

/**
 * ¿El aviso lo firmó Fintoc? (FR-013, Principio VIII). `raw` es el cuerpo SIN parsear: otro JSON
 * con los mismos datos daría otra firma. Compara en tiempo constante.
 */
export function verifySignature(raw: string, header: string | null, secret: string, nowS: number): boolean {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(
    header.split(",").map((kv) => {
      const i = kv.indexOf("=");
      return [kv.slice(0, i).trim(), kv.slice(i + 1).trim()];
    }),
  );
  const t = Number(parts.t);
  const v1 = parts.v1;
  if (!Number.isInteger(t) || !v1 || !/^[0-9a-f]+$/i.test(v1)) return false;
  // Aviso viejo o del futuro: posible repetición (documentación de Fintoc)
  if (Math.abs(nowS - t) > SIGNATURE_TOLERANCE_S) return false;

  const expected = createHmac("sha256", secret).update(`${t}.${raw}`).digest();
  const given = Buffer.from(v1, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Datos normalizados de un evento (p_datos de billing_procesar_evento, contracts/billing-db.md). */
export type NormalizedEvent = {
  id: string;
  type: string;
  data: {
    checkout_id?: string;
    subscription_id?: string | null;
    customer_id?: string | null;
    payment_method_id?: string | null;
    invoice_id?: string;
    total?: number;
    period_start?: string | null;
    period_end?: string | null;
    next_payment_attempt_at?: string | null;
    attempt_count?: number;
    hosted_invoice_url?: string | null;
    external_payment?: boolean;
  };
};

const idOf = (v: unknown): string | null =>
  typeof v === "string" ? v : v && typeof v === "object" && typeof (v as { id?: unknown }).id === "string" ? (v as { id: string }).id : null;

/**
 * Lleva un evento de Fintoc a la forma que entiende la base. Solo copia identificadores, montos y
 * fechas: nada de datos personales (Fintoc no envía datos de tarjeta). Devuelve null si el JSON no
 * tiene forma de evento.
 */
export function normalizeEvent(event: unknown): NormalizedEvent | null {
  if (!event || typeof event !== "object") return null;
  const e = event as { id?: unknown; type?: unknown; data?: unknown };
  if (typeof e.id !== "string" || typeof e.type !== "string") return null;
  const d = (e.data && typeof e.data === "object" ? e.data : {}) as Record<string, unknown>;

  if (e.type.startsWith("checkout_session.")) {
    return {
      id: e.id,
      type: e.type,
      data: {
        checkout_id: typeof d.id === "string" ? d.id : undefined,
        subscription_id: idOf(d.subscription),
        customer_id: idOf(d.customer),
        payment_method_id: idOf(d.payment_method),
      },
    };
  }
  if (e.type.startsWith("invoice.")) {
    const line = Array.isArray(d.lines) ? (d.lines[0] as Record<string, unknown> | undefined) : undefined;
    return {
      id: e.id,
      type: e.type,
      data: {
        invoice_id: typeof d.id === "string" ? d.id : undefined,
        subscription_id: idOf(d.subscription),
        customer_id: idOf(d.customer),
        total: typeof d.total === "number" ? d.total : undefined,
        period_start: typeof line?.period_start === "string" ? line.period_start : null,
        period_end: typeof line?.period_end === "string" ? line.period_end : null,
        next_payment_attempt_at: typeof d.next_payment_attempt_at === "string" ? d.next_payment_attempt_at : null,
        attempt_count: typeof d.attempt_count === "number" ? d.attempt_count : undefined,
        hosted_invoice_url: typeof d.hosted_invoice_url === "string" ? d.hosted_invoice_url : null,
        external_payment: d.external_payment === true,
      },
    };
  }
  if (e.type.startsWith("subscription.")) {
    return {
      id: e.id,
      type: e.type,
      data: { subscription_id: typeof d.id === "string" ? d.id : idOf(d.subscription), customer_id: idOf(d.customer) },
    };
  }
  // Otros tipos: se guardan como evento sin efecto (idempotencia y auditoría, research R6)
  return { id: e.id, type: e.type, data: {} };
}
