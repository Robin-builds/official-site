/**
 * RUT chileno (spec 014, FR-002): normalización y dígito verificador.
 *
 * Fintoc exige el RUT del cliente para crear una suscripción (research R4). Se valida en el
 * navegador (para avisar antes de enviar) y otra vez en /api/checkout (lo que llega del navegador
 * no es confiable). Funciones puras, sin dependencias: sirven en ambos lados.
 */

/** "12.345.678-k" → "12345678-K"; null si no tiene forma de RUT (7 u 8 dígitos + verificador). */
export function normalizeRut(raw: string): string | null {
  // Se aceptan puntos, guion y espacios como separadores; nada más
  const compact = raw.trim().replace(/[.\s-]/g, "").toUpperCase();
  const m = /^(\d{7,8})([\dK])$/.exec(compact);
  return m ? `${m[1]}-${m[2]}` : null;
}

/** Dígito verificador por módulo 11: factores 2..7 desde la derecha; 11 → "0", 10 → "K". */
export function rutCheckDigit(body: string): string {
  let sum = 0;
  let factor = 2;
  for (let i = body.length - 1; i >= 0; i--) {
    sum += Number(body[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const dv = 11 - (sum % 11);
  return dv === 11 ? "0" : dv === 10 ? "K" : String(dv);
}

/** RUT con forma válida y dígito verificador correcto. */
export function isValidRut(raw: string): boolean {
  const rut = normalizeRut(raw);
  if (!rut) return false;
  const [body, dv] = rut.split("-");
  return rutCheckDigit(body) === dv;
}
