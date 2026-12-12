/**
 * POST /api/checkout: crea el intento de cobro y la Checkout Session de Fintoc (spec 014;
 * constitución 7.0.0, Principios IV y VIII: una de las dos rutas del cobro).
 *
 * Contrato: specs/014-cobro-suscripcion/contracts/routes.md.
 * - Del navegador solo se leen plan, periodicidad, correo, RUT, nombre e idioma. Montos, plan
 *   otorgado y oferta Fundador se calculan aquí desde el contenido (FR-003, FR-004).
 * - Orden: intento en la base → sesión en Fintoc → ids al intento. Si Fintoc falla, el intento se
 *   borra: no queda el correo de alguien que no pagó (Principio IV).
 * - RUT y nombre viajan solo a Fintoc; la base no los guarda (FR-017).
 * - Los logs no llevan correo, RUT ni nombre.
 */
import { plans } from "@/content/planes";
import type { Period } from "@/content/planes";
import type { Locale } from "@/content/types";
import { adjuntarCheckout, billingConfigured, crearIntento, descartarIntento } from "@/lib/billing";
import { chargeFor, validateCheckout } from "@/lib/billing-plans";
import { createSubscriptionCheckout } from "@/lib/fintoc";
import { normalizeRut } from "@/lib/rut";

const text = (v: unknown) => (typeof v === "string" ? v : "");
const unavailable = () => Response.json({ ok: false, reason: "UNAVAILABLE" }, { status: 503 });

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  if (!body || typeof body !== "object") return Response.json({ ok: false }, { status: 400 });

  // Campo trampa de los formularios del sitio: un bot lo llena. Se responde sin hacer nada.
  if (text(body.website)) return Response.json({ ok: false, reason: "UNAVAILABLE" }, { status: 503 });

  const locale: Locale = body.locale === "en" ? "en" : "es";
  const input = { plan: body.plan, period: body.period, email: text(body.email), rut: text(body.rut), name: text(body.name) };

  // Misma validación que el navegador, más "cobro activo" (FR-001, FR-002, FR-006)
  const errors = validateCheckout(input);
  if (Object.keys(errors).length > 0) return Response.json({ ok: false, errors }, { status: 400 });

  // Sin variables, el cobro en línea no está disponible: la UI ofrece el formulario (FR-008)
  if (!billingConfigured()) return unavailable();

  const plan = input.plan as "standard" | "premium"; // validado por billingActive()
  const period = input.period as Period;
  const { amount, founder } = chargeFor(plan, period);
  const email = input.email.trim().toLowerCase();

  let intentoId: string;
  try {
    const r = await crearIntento({
      email,
      plan: plan === "standard" ? "STANDARD" : "PREMIUM",
      periodicidad: period === "annual" ? "ANUAL" : "MENSUAL",
      monto: amount,
      fundador_mostrado: founder,
      locale,
    });
    if (!r.ok) {
      // FR-007: ya suscrito, o con un pago manual vigente (research R10)
      const reason = r.motivo === "YA_SUSCRITO" ? "ALREADY_SUBSCRIBED" : "MANUAL_PAYMENT_ACTIVE";
      return Response.json({ ok: false, reason }, { status: 409 });
    }
    intentoId = r.intento_id;
  } catch (e) {
    console.error("[checkout] crear intento:", e instanceof Error ? e.message : "error");
    return unavailable();
  }

  try {
    const session = await createSubscriptionCheckout({
      intentoId,
      plan,
      planName: plans.find((p) => p.id === plan)?.name ?? plan,
      period,
      amount,
      locale,
      customer: { email, rut: normalizeRut(input.rut) ?? input.rut, name: input.name.trim() },
    });
    await adjuntarCheckout(intentoId, session.checkoutId, session.customerId);
    return Response.json({ ok: true, redirectUrl: session.redirectUrl });
  } catch (e) {
    console.error("[checkout] crear sesión:", e instanceof Error ? e.message : "error");
    // Sin sesión no hay cobro posible; se borra el intento con el correo (Principio IV)
    await descartarIntento(intentoId).catch(() => console.error("[checkout] no se pudo descartar el intento"));
    return unavailable();
  }
}
