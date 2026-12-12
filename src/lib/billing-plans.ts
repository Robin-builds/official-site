/**
 * Reglas del cobro que comparten el navegador y el servidor (spec 014): qué combinación tiene cobro
 * activo, validación del diálogo de contratación y monto a cobrar. Sin secretos ni llamadas de red:
 * lo importa el diálogo ("use client") y lo importa /api/checkout para validar de nuevo.
 */
import { planes, plans } from "@/content/planes";
import type { Period } from "@/content/planes";
import type { CheckoutField } from "@/content/cobro";
import { isEmail } from "@/lib/contact";
import type { PaidPlanId } from "@/lib/planes";
import { founderOffer, priceFor } from "@/lib/pricing";
import { isValidRut } from "@/lib/rut";

export const CHECKOUT_MAX = { email: 254, name: 100 } as const;

export type CheckoutInput = { plan: unknown; period: unknown; email: string; rut: string; name: string };
export type CheckoutErrors = Partial<{
  plan: "invalid";
  email: "required" | "email";
  rut: "required" | "rut";
  name: "required" | "long";
}>;

const isPeriod = (v: unknown): v is Period => v === "monthly" || v === "annual";

/**
 * ¿La combinación inicia el checkout? (FR-001, FR-006). Free no tiene `billing` y nunca cobra.
 * BILLING_TEST_DISABLE ("premium:annual,…") apaga combinaciones solo en las pruebas e2e (T054),
 * sin tocar el contenido; en Vercel no se define.
 */
export function billingActive(plan: unknown, period: unknown): plan is PaidPlanId {
  if (!isPeriod(period)) return false;
  const p = plans.find((x) => x.id === plan);
  if (!p?.billing?.[period]) return false;
  const disabled = (process.env.NEXT_PUBLIC_BILLING_TEST_DISABLE ?? "").split(",");
  return !disabled.includes(`${p.id}:${period}`);
}

/** Error de un campo (o undefined). El navegador lo usa al escribir; el servidor, al recibir. */
export function validateCheckoutField(field: CheckoutField, raw: string): string | undefined {
  const value = raw.trim();
  if (field === "email") {
    if (!value) return "required";
    return value.length <= CHECKOUT_MAX.email && isEmail(value) ? undefined : "email";
  }
  if (field === "rut") {
    if (!value) return "required";
    return isValidRut(value) ? undefined : "rut";
  }
  if (!value) return "required";
  return value.length <= CHECKOUT_MAX.name ? undefined : "long";
}

/** Errores de toda la contratación; objeto vacío = válida. */
export function validateCheckout(data: CheckoutInput): CheckoutErrors {
  const errors: CheckoutErrors = {};
  if (!billingActive(data.plan, data.period)) errors.plan = "invalid";
  for (const field of ["email", "rut", "name"] as const) {
    const e = validateCheckoutField(field, data[field]);
    if (e) (errors as Record<string, string>)[field] = e;
  }
  return errors;
}

/**
 * Monto y oferta que se cobran, calculados SIEMPRE desde el contenido (FR-003, FR-004): es la misma
 * función que pinta la tarjeta, así que el cargo no puede diferir del precio mostrado.
 */
export function chargeFor(plan: PaidPlanId, period: Period): { amount: number; founder: boolean } {
  const p = plans.find((x) => x.id === plan);
  if (!p) throw new Error(`Plan desconocido: ${plan}`);
  return { amount: priceFor(p.monthlyPrice, period), founder: founderOffer(p, planes.es) !== null };
}

/** "rodrigo@gmail.com" → "ro***@gmail.com" (página de retorno y logs: nunca el correo completo). */
export function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!domain) return "***";
  return `${user.slice(0, 2)}***@${domain}`;
}
