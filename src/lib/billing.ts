/**
 * Acceso al registro de cobros (spec 014, research R1/R3). SOLO SERVIDOR: usa la service role de
 * Supabase, que nunca debe llegar al navegador (constitución, Restricciones técnicas). No se importa
 * desde componentes "use client". (`server-only` no está instalado y no se agrega: Principio IV.)
 *
 * El sitio no lee ni escribe tablas: solo llama a las RPC de contracts/billing-db.md, que hacen
 * cada cambio en una transacción y son las únicas con permiso (grant solo a service_role).
 */

/** Las 4 variables del cobro presentes. Sin ellas, los botones caen al formulario de intención (FR-008). */
export function billingConfigured(): boolean {
  return Boolean(
    process.env.FINTOC_SECRET_KEY &&
      process.env.FINTOC_WEBHOOK_SECRET &&
      process.env.SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export class BillingError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "BillingError";
  }
}

/**
 * Llama a una RPC de billing por PostgREST. Los errores llevan solo el nombre de la función y el
 * código HTTP: los argumentos pueden traer el correo del cliente y no van a los logs.
 */
export async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new BillingError(`[billing] Falta SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY (${fn})`);

  let res: Response;
  try {
    res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(args),
      cache: "no-store",
    });
  } catch {
    throw new BillingError(`[billing] Sin conexión con Supabase (${fn})`);
  }
  if (!res.ok) throw new BillingError(`[billing] ${fn} respondió ${res.status}`, res.status);
  // Las RPC que devuelven void responden 204 o cuerpo vacío
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

// ---------------------------------------------------------------- RPC tipadas (contracts/billing-db.md)

export type CrearIntentoResult = { ok: true; intento_id: string } | { ok: false; motivo: "YA_SUSCRITO" | "PAGO_MANUAL_VIGENTE" };

export const crearIntento = (p: {
  email: string;
  plan: "STANDARD" | "PREMIUM";
  periodicidad: "MENSUAL" | "ANUAL";
  monto: number;
  fundador_mostrado: boolean;
  locale: "es" | "en";
}) => rpc<CrearIntentoResult>("billing_crear_intento", { p });

export const adjuntarCheckout = (intento: string, checkout: string, customer: string) =>
  rpc<null>("billing_adjuntar_checkout", { p_intento: intento, p_checkout: checkout, p_customer: customer });

export const descartarIntento = (intento: string) => rpc<null>("billing_descartar_intento", { p_intento: intento });

/** Acciones que el servidor ejecuta después del commit (contracts/billing-db.md). */
export type BillingActions = {
  duplicado?: boolean;
  correos?: { para: "cliente" | "owner"; plantilla: string; datos: Record<string, unknown> }[];
  cancelar_en_fintoc?: string | null;
};

export const procesarEvento = (id: string, tipo: string, datos: Record<string, unknown>) =>
  rpc<BillingActions>("billing_procesar_evento", { p_evento_id: id, p_tipo: tipo, p_datos: datos });

export type EstadoIntento = {
  estado: "CONFIRMADO" | "EN_PROCESO" | "SIN_COBRO";
  plan?: "STANDARD" | "PREMIUM";
  periodicidad?: "MENSUAL" | "ANUAL";
  proximo_cobro?: string | null;
  email_oculto?: string;
};

export const estadoIntento = (intento: string) => rpc<EstadoIntento>("billing_estado_intento", { p_intento: intento });
