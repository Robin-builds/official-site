/**
 * Cálculo y formato de precios de la página Planes (spec 009, FR-006, FR-008) y acceso a la oferta
 * Fundador (spec 013, FR-011).
 *
 * Sin importaciones en tiempo de ejecución (solo `import type`, con ruta relativa): así
 * `specs/013-planes-fundador/planes-check.mjs` lo importa con Node sin compilar (research R9).
 */
import type { Period, Plan, PlansContent } from "../content/planes";

/**
 * Meses que se cobran en el plan anual: 12 meses al precio de 10 ("2 meses gratis", ≈ 17 %).
 * Se usa 10 × mensual y no −17 % exacto porque da cifras redondas ($9.990 → $99.900).
 */
export const ANNUAL_MONTHS = 10;

/** Precio del plan en la periodicidad pedida, en CLP con IVA incluido. */
export function priceFor(monthlyPrice: number, period: Period): number {
  return period === "annual" ? monthlyPrice * ANNUAL_MONTHS : monthlyPrice;
}

// es-CL en ambos idiomas: la moneda es CLP y se escribe con punto de miles (research R4)
const CLP = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 0 });

/** "$9.990": signo peso + entero con punto de miles, sin decimales. */
export function formatCLP(n: number): string {
  return `$${CLP.format(n)}`;
}

/**
 * Oferta Fundador del plan, o null si no la tiene. Única puerta a la oferta (FR-011, SC-004): la
 * usan la tarjeta y el correo al owner, así que apagar `founder` en el plan quita la insignia, la
 * línea y la fila del correo a la vez. Nadie más lee `content.founder` (lo revisa el verificador, C9).
 */
export function founderOffer(plan: Plan, content: PlansContent): { badge: string; line: string } | null {
  return plan.founder ? { badge: content.founder.badge, line: content.founder.line } : null;
}
