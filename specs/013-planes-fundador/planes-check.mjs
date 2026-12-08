/*
 * Verificador del contenido de Planes (spec 013-planes-fundador, contracts/content.md).
 * Viene de la spec 009 (research R9 de la 009, R9 de la 013): se movió aquí y se adaptó a los
 * precios finales con IVA incluido, la oferta Fundador y el plan Free con 30 días de Standard.
 *
 * Uso (desde la raíz del repo, Node ≥ 22.18):  node specs/013-planes-fundador/planes-check.mjs
 *
 * Importa directamente src/content/planes.ts y src/lib/pricing.ts: Node quita los tipos de
 * TypeScript sin compilar, por eso esos dos archivos solo tienen `import type`.
 *
 * Qué verifica (invariantes C1–C15 de contracts/content.md):
 *  C1  3 planes, orden free → standard → premium; un solo recomendado y es standard (FR-018).
 *  C2  monthlyPrice: free 0, standard 11990, premium 21990; anual = 10 × mensual (FR-001, FR-002).
 *  C3  price.tax: "IVA incluido" (es) y "VAT included" (en) (FR-003).
 *  C4  Ningún texto de Planes dice "+ IVA", "+ VAT", "referencial" ni "reference" (FR-004, FR-005).
 *  C5  PlansContent sin referenceNote ni trial (FR-005, FR-016).
 *  C6  Free: "Productos ilimitados" en items[1] y "Los primeros 30 días…" al final, sin soon (FR-006, FR-007).
 *  C7  Free sin "prueba"/"trial"; "gratis para siempre"/"free forever" presente (FR-008).
 *  C8  founder solo en standard; badge y line no vacíos; badge "Fundador · primeros 100" (FR-009, FR-010).
 *  C9  founderOffer es la única puerta: null con la bandera apagada; PlanCard no lee content.founder (FR-011).
 *  C10 Textos Fundador sin cifras de cupos restantes (FR-012).
 *  C11 Premium: frase de FR-013 e items[0] de novedades, sin soon (FR-013, FR-014).
 *  C12 Mismos ítems y mismas marcas "Próximamente" en es y en (FR-019).
 *  C13 "Varias empresas" solo en Premium y Próximamente, en ambos idiomas (FR-018).
 *  C14 Cada plan con nombre, frase, ≥ 1 ítem, límite en bodegas y texto de botón (FR-018).
 *  C15 email.labels.founder y email.yes no vacíos (FR-021).
 *
 * Termina con código 1 si hay algún FAIL.
 */
import { readFileSync } from "node:fs";
import { planes, plans } from "../../src/content/planes.ts";
// Import de módulo completo: si founderOffer todavía no existe, C9 falla en vez de romper la carga
import * as pricing from "../../src/lib/pricing.ts";

const { formatCLP, priceFor } = pricing;

let failed = 0;
function check(ok, label) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}`);
  if (!ok) failed++;
}

const LOCALES = ["es", "en"];
const ids = plans.map((p) => p.id);
const byId = Object.fromEntries(plans.map((p) => [p.id, p]));

// C1. Cantidad, orden y recomendado
check(plans.length === 3, `C1 3 planes (hay ${plans.length})`);
check(ids.join(",") === "free,standard,premium", `C1 orden free → standard → premium (${ids.join(" → ")})`);
const rec = plans.filter((p) => p.recommended).map((p) => p.id);
check(rec.length === 1 && rec[0] === "standard", `C1 un solo recomendado y es standard (${rec.join(", ") || "ninguno"})`);

// C2. Precios finales y regla anual
const EXPECTED_PRICE = { free: 0, standard: 11990, premium: 21990 };
for (const p of plans) {
  check(p.monthlyPrice === EXPECTED_PRICE[p.id], `C2 ${p.id}: precio mensual ${EXPECTED_PRICE[p.id]} (${p.monthlyPrice})`);
  if (p.monthlyPrice > 0) {
    check(priceFor(p.monthlyPrice, "annual") === p.monthlyPrice * 10,
      `C2 ${p.id}: anual = 10 × mensual (${formatCLP(priceFor(p.monthlyPrice, "annual"))})`);
  }
}
check(formatCLP(11990) === "$11.990", `C2 formato CLP: 11990 → "${formatCLP(11990)}"`);

// C3. Convención de impuesto única (la tarjeta y priceLabel usan `price.tax`)
check(planes.es.price.tax === "IVA incluido", `C3 impuesto/es: "IVA incluido" (${planes.es.price.tax})`);
check(planes.en.price.tax === "VAT included", `C3 impuesto/en: "VAT included" (${planes.en.price.tax})`);

// C4–C5. Sin "+ IVA", sin aviso referencial y sin bloque de prueba
for (const l of LOCALES) {
  const all = JSON.stringify(planes[l]);
  const hit = all.match(/\+ ?IVA|\+ ?VAT|referencial|reference/i);
  check(!hit, `C4 ${l}: sin "+ IVA", "+ VAT", "referencial" ni "reference"${hit ? ` (encontrado "${hit[0]}")` : ""}`);
  check(!("referenceNote" in planes[l]), `C5 ${l}: sin referenceNote`);
  check(!("trial" in planes[l]), `C5 ${l}: sin trial`);
}

// C6. Free: productos ilimitados y 30 días de Standard
const FREE_ITEMS = {
  es: { unlimited: "Productos ilimitados", days: "Los primeros 30 días con todo lo de Standard", bare: "Productos" },
  en: { unlimited: "Unlimited products", days: "Your first 30 days with everything in Standard", bare: "Products" },
};
for (const l of LOCALES) {
  const items = planes[l].plans.free.items;
  const exp = FREE_ITEMS[l];
  const last = items[items.length - 1];
  check(items[1]?.text === exp.unlimited && !items[1]?.soon, `C6 free/${l}: items[1] "${exp.unlimited}" sin soon (${items[1]?.text})`);
  check(last?.text === exp.days && !last?.soon, `C6 free/${l}: último ítem "${exp.days}" sin soon (${last?.text})`);
  check(!items.some((i) => i.text === exp.bare), `C6 free/${l}: ningún ítem es solo "${exp.bare}"`);
}

// C7. Free: gratis para siempre, sin "prueba" ni "trial"
for (const l of LOCALES) {
  const free = JSON.stringify(planes[l].plans.free) + planes[l].price.freeForever + planes[l].cta.free;
  check(!/prueba|trial/i.test(free), `C7 free/${l}: no dice "prueba" ni "trial"`);
}
check(/gratis para siempre/i.test(planes.es.price.freeForever), `C7 free/es: "gratis para siempre"`);
check(/free forever/i.test(planes.en.price.freeForever), `C7 free/en: "free forever"`);

// C8. Oferta Fundador: una sola bandera, en standard
const founders = plans.filter((p) => p.founder).map((p) => p.id);
check(founders.join(",") === "standard", `C8 founder solo en standard (${founders.join(", ") || "ninguno"})`);
const BADGE = { es: "Fundador · primeros 100", en: "Founder · first 100" };
for (const l of LOCALES) {
  const f = planes[l].founder;
  check(Boolean(f?.badge?.trim()) && Boolean(f?.line?.trim()), `C8 ${l}: founder.badge y founder.line no vacíos`);
  check(f?.badge === BADGE[l], `C8 ${l}: insignia "${BADGE[l]}" (${f?.badge})`);
}

// C9. founderOffer es la única puerta a la oferta (FR-011, SC-004)
const founderOffer = pricing.founderOffer;
check(typeof founderOffer === "function", `C9 src/lib/pricing.ts exporta founderOffer`);
if (typeof founderOffer === "function") {
  for (const l of LOCALES) {
    const on = founderOffer(byId.standard, planes[l]);
    check(on?.badge === planes[l].founder?.badge && on?.line === planes[l].founder?.line,
      `C9 ${l}: con Standard devuelve la insignia y la línea`);
    check(founderOffer({ ...byId.standard, founder: false }, planes[l]) === null, `C9 ${l}: con la bandera apagada devuelve null`);
    check(founderOffer(byId.premium, planes[l]) === null, `C9 ${l}: con Premium devuelve null`);
  }
}
const card = readFileSync(new URL("../../src/components/sections/PlanCard.tsx", import.meta.url), "utf8");
check(!card.includes("content.founder"), `C9 PlanCard.tsx no lee content.founder directamente`);

// C10. Sin cifras de cupos restantes
for (const l of LOCALES) {
  const f = planes[l].founder;
  const text = `${f?.badge ?? ""} ${f?.line ?? ""}`;
  check(!/quedan|restantes|cupos|spots left|remaining/i.test(text), `C10 ${l}: textos Fundador sin cupos restantes`);
}

// C11. Premium diferenciado
const PREMIUM = {
  es: {
    tagline: "Para negocios grandes: muchas bodegas, mucho inventario y un equipo que controlar.",
    first: "Recibe primero todas las novedades, antes que Standard",
  },
  en: {
    tagline: "For large businesses: many warehouses, lots of inventory and a team to manage.",
    first: "Get every new feature first, before Standard",
  },
};
for (const l of LOCALES) {
  const t = planes[l].plans.premium;
  check(t.tagline === PREMIUM[l].tagline, `C11 premium/${l}: frase de FR-013 (${t.tagline})`);
  check(t.items[0]?.text === PREMIUM[l].first && !t.items[0]?.soon, `C11 premium/${l}: items[0] "${PREMIUM[l].first}" sin soon`);
}

// C12. Paridad es/en
for (const p of plans) {
  const es = planes.es.plans[p.id].items;
  const en = planes.en.plans[p.id].items;
  check(es.length === en.length, `C12 ${p.id}: mismo número de ítems en es y en (${es.length}/${en.length})`);
  check(es.every((it, i) => Boolean(it.soon) === Boolean(en[i]?.soon)), `C12 ${p.id}: mismas marcas Próximamente en es y en`);
}

// C13. Varias empresas: solo en Premium y Próximamente
for (const [l, re] of [["es", /empresas/i], ["en", /compan/i]]) {
  const hits = plans.flatMap((p) => planes[l].plans[p.id].items.filter((i) => re.test(i.text)).map((i) => ({ id: p.id, soon: i.soon })));
  check(hits.length === 1 && hits[0].id === "premium" && hits[0].soon === true,
    `C13 varias empresas/${l}: solo en premium y Próximamente`);
}

// C14. Campos obligatorios y límites
for (const p of plans) {
  check(Boolean(p.name?.trim()), `C14 ${p.id}: tiene nombre`);
  check(p.warehouses === "unlimited" || (Number.isInteger(p.warehouses) && p.warehouses >= 1),
    `C14 ${p.id}: límite en bodegas (${p.warehouses})`);
  for (const l of LOCALES) {
    const t = planes[l].plans[p.id];
    check(Boolean(t?.tagline?.trim()), `C14 ${p.id}/${l}: tiene frase de posicionamiento`);
    check(Array.isArray(t?.items) && t.items.length >= 1 && t.items.every((i) => i.text.trim()),
      `C14 ${p.id}/${l}: lista de lo incluido no vacía`);
    const cta = p.id === "free" ? planes[l].cta.free : planes[l].cta.paid;
    check(Boolean(cta?.trim()), `C14 ${p.id}/${l}: tiene texto de botón`);
  }
}

// C15. Línea Fundador del correo al owner
for (const l of LOCALES) {
  check(Boolean(planes[l].email.labels.founder?.trim()) && Boolean(planes[l].email.yes?.trim()),
    `C15 ${l}: email.labels.founder y email.yes no vacíos`);
}

console.log(failed ? `\n${failed} FAIL` : "\nTodo PASS");
process.exit(failed ? 1 : 0);
