/**
 * POST /api/fintoc/webhook: recibe los avisos de Fintoc y los registra en la base de billing
 * (spec 014; constitución 7.0.0, Principios IV y VIII: una de las dos rutas del cobro).
 *
 * Contrato: specs/014-cobro-suscripcion/contracts/routes.md.
 * 1. Firma: sin firma válida de Fintoc → 401, y la base NO se toca (FR-013).
 * 2. Registro: billing_procesar_evento hace todo en una transacción. Un aviso repetido choca con
 *    la clave primaria de billing.webhook_events y no cambia nada (FR-014).
 * 3. Acciones después del commit: correos y, si corresponde, cancelar la suscripción en Fintoc.
 *    Si fallan, se registra y se responde 200 igual: el estado ya quedó guardado y un reintento de
 *    Fintoc vendría como duplicado.
 *
 * Variables (Vercel): FINTOC_WEBHOOK_SECRET, FINTOC_SECRET_KEY, SUPABASE_URL,
 * SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, CONTACT_TO_EMAIL y BILLING_FROM_EMAIL (opcional).
 */
import type { CustomerTemplate, OwnerTemplate } from "@/content/cobro";
import { procesarEvento } from "@/lib/billing";
import type { BillingActions } from "@/lib/billing";
import { customerEmail, ownerEmail, sendEmail } from "@/lib/billing-email";
import type { EmailData } from "@/lib/billing-email";
import { cancelSubscription, normalizeEvent, verifySignature } from "@/lib/fintoc";

const CUSTOMER: readonly string[] = ["CONFIRMADO", "COBRO_FALLIDO", "CANCELADA"] satisfies CustomerTemplate[];
const OWNER: readonly string[] = ["NUEVA_SUSCRIPCION", "COBRO_FALLIDO", "CANCELADA", "SIN_CUENTA", "DUPLICADO"] satisfies OwnerTemplate[];

export async function POST(request: Request) {
  const secret = process.env.FINTOC_WEBHOOK_SECRET;
  if (!secret) {
    // Nunca se procesa sin poder verificar: Fintoc reintentará cuando la variable exista
    console.error("[webhook] Falta FINTOC_WEBHOOK_SECRET");
    return Response.json({ ok: false }, { status: 500 });
  }

  // Cuerpo crudo ANTES de parsear: la firma se calcula sobre estos bytes exactos (research R5)
  const raw = await request.text();
  const signed = verifySignature(raw, request.headers.get("fintoc-signature"), secret, Math.floor(Date.now() / 1000));
  if (!signed) return Response.json({ ok: false }, { status: 401 });

  let event: ReturnType<typeof normalizeEvent>;
  try {
    event = normalizeEvent(JSON.parse(raw));
  } catch {
    event = null;
  }
  if (!event) return Response.json({ ok: false }, { status: 400 });

  let actions: BillingActions;
  try {
    actions = (await procesarEvento(event.id, event.type, event.data)) ?? {};
  } catch (e) {
    // 500: Fintoc reintenta el aviso más tarde. El mensaje no lleva datos del cliente.
    console.error("[webhook]", event.type, e instanceof Error ? e.message : "error");
    return Response.json({ ok: false }, { status: 500 });
  }

  if (!actions.duplicado) await runActions(actions, event.type);
  return Response.json({ ok: true });
}

/** Ejecuta lo que pidió la base. Cada fallo se registra sin detener los demás. */
async function runActions(actions: BillingActions, type: string) {
  if (actions.cancelar_en_fintoc) {
    try {
      await cancelSubscription(actions.cancelar_en_fintoc);
    } catch (e) {
      console.error("[webhook] No se pudo cancelar en Fintoc tras", type, e instanceof Error ? e.message : "");
    }
  }

  const owner = process.env.CONTACT_TO_EMAIL;
  for (const mail of actions.correos ?? []) {
    const d = mail.datos as EmailData;
    if (mail.para === "cliente" && CUSTOMER.includes(mail.plantilla) && d.email) {
      // "Responder" le llega al owner: cancelar o pedir devolución se hace escribiéndole (FR-033)
      await sendEmail(d.email, customerEmail(mail.plantilla as CustomerTemplate, d), owner);
    } else if (mail.para === "owner" && OWNER.includes(mail.plantilla) && owner) {
      await sendEmail(owner, ownerEmail(mail.plantilla as OwnerTemplate, d), d.email);
    } else {
      console.error("[webhook] Acción de correo desconocida:", mail.para, mail.plantilla);
    }
  }
}
