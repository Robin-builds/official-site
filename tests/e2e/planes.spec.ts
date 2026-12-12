/**
 * Planes con precios finales, Fundador y 30 días de Standard (spec 013, contracts/verification.md).
 * Cada título empieza con su ID de SC: traceability.spec.ts los busca así.
 * Los textos esperados se leen de src/content/planes.ts siempre que el contrato no fije el texto
 * literal (precios de US-1): si cambia una etiqueta, el test la sigue sola.
 */
import { execFileSync } from "node:child_process";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { planes, plans } from "@/content/planes";
import type { Plan } from "@/content/planes";
import { URLS } from "@/content/site";
import type { Locale } from "@/content/types";
import { isPublished, pageHref } from "@/lib/i18n";
import { buildIntentEmail } from "@/lib/planes";
import { fillTemplate } from "@/lib/text";
import { VIEWPORTS, gotoReady, setTheme } from "./fixtures";
import { BILLING_URL } from "./support/billing-mocks";
import { cobro } from "@/content/cobro";

const LOCALES: Locale[] = ["es", "en"];

/**
 * Páginas de Planes y FAQ de los idiomas publicados. Hoy el inglés no está publicado
 * (`languages.en.published = false`) y /en/plans responde 404: sus pruebas de navegador se suman
 * solas el día que se publique. El contenido en inglés lo revisa igual el verificador (C3–C15).
 */
const PLAN_PAGES = LOCALES.filter((l) => isPublished("plans", l)).map((l) => ({ path: pageHref("plans", l), l }));
const FAQ_PAGES = LOCALES.filter((l) => isPublished("faq", l)).map((l) => ({
  path: pageHref("faq", l),
  l,
  planesHref: pageHref("plans", l),
}));

/** Precios de US-1 (escenarios 1 y 2), literales del contrato. */
const PRICES: Record<Locale, Record<"monthly" | "annual", string[]>> = {
  es: {
    monthly: ["$11.990/mes IVA incluido", "$21.990/mes IVA incluido"],
    annual: ["$119.900/año IVA incluido", "$219.900/año IVA incluido"],
  },
  en: {
    monthly: ["$11.990/month VAT included", "$21.990/month VAT included"],
    annual: ["$119.900/year VAT included", "$219.900/year VAT included"],
  },
};

/** Tarjeta de un plan: el `article` que contiene su `h2`. */
const card = (page: Page, name: string) =>
  page.locator("article", { has: page.getByRole("heading", { name, exact: true }) });

/**
 * Texto de #planes con los espacios normalizados. Se usa textContent y no innerText: el monto y
 * "/mes IVA incluido" son ítems flex contiguos, que innerText separaría con un salto de línea.
 */
const planesText = (page: Page) =>
  page.locator("#planes").evaluate((el) => (el.textContent ?? "").replace(/\s+/g, " "));

/** Espera la hidratación: sin JS el selector de periodicidad queda deshabilitado. */
async function waitHydrated(page: Page) {
  await expect(page.locator('#planes input[name="plan-period"]').first()).toBeEnabled();
}

async function chooseAnnual(page: Page, l: Locale) {
  await waitHydrated(page);
  await page.locator("#planes label", { hasText: planes[l].periods.annual }).click();
  await expect(page.locator('#planes input[value="annual"]')).toBeChecked();
}

test("SC-001 SC-004 SC-010 verificador de contenido de Planes", () => {
  try {
    execFileSync(process.execPath, ["specs/013-planes-fundador/planes-check.mjs"], { encoding: "utf8" });
  } catch (err) {
    const e = err as { stdout?: string; stderr?: string };
    throw new Error(`planes-check.mjs falló:\n${e.stdout ?? ""}${e.stderr ?? ""}`);
  }
});

for (const theme of ["light", "dark"] as const) {
  test(`SC-008 axe sin violaciones en #planes (${theme})`, async ({ page }) => {
    await setTheme(page, theme);
    await gotoReady(page, "/planes");
    const results = await new AxeBuilder({ page }).include("#planes").withTags(["wcag2a", "wcag2aa"]).analyze();
    const detail = results.violations
      .flatMap((v) => v.nodes.map((n) => `${v.id} · ${n.target.join(" ")}: ${n.failureSummary}`))
      .join("\n");
    expect(results.violations, detail).toEqual([]);
  });
}

// FR-018: lo que la spec 013 no cambia (botones, periodicidad y límites)
for (const { path, l } of PLAN_PAGES) {
  test(`SC-010 se mantiene lo de FR-018 en ${path}`, async ({ page }) => {
    const c = planes[l];
    await gotoReady(page, path);
    await waitHydrated(page);

    await expect(page.locator("#planes").getByRole("link", { name: c.cta.free })).toHaveAttribute(
      "href",
      URLS.googlePlay,
    );

    await page.getByRole("button", { name: fillTemplate(c.cta.paid, { plan: "Premium" }), exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: c.dialog.close, exact: true }).click();
    await expect(dialog).toBeHidden();

    await expect(page.locator("#planes label", { hasText: c.periods.annual })).toContainText(c.periods.annualSaving);

    for (const plan of plans) {
      const expected =
        plan.warehouses === "unlimited"
          ? c.warehouses.unlimited
          : fillTemplate(plan.warehouses === 1 ? c.warehouses.one : c.warehouses.upTo, { n: plan.warehouses });
      await expect(card(page, plan.name)).toContainText(expected);
    }
  });
}

// US1: precios finales con IVA incluido, sin aviso referencial (FR-001 a FR-005, FR-020)
for (const { path, l } of PLAN_PAGES) {
  for (const period of ["monthly", "annual"] as const) {
    test(`SC-002 precios con IVA incluido en ${path} (${period})`, async ({ page }) => {
      await gotoReady(page, path);
      if (period === "annual") await chooseAnnual(page, l);

      const text = await planesText(page);
      for (const price of PRICES[l][period]) expect(text, `falta "${price}"`).toContain(price);

      const forbidden = /\+ ?IVA|\+ ?VAT|referenciales|reference prices/i;
      expect(await page.locator("body").innerText()).not.toMatch(forbidden);
      expect(await page.locator('meta[name="description"]').getAttribute("content")).not.toMatch(forbidden);
    });
  }
}

test.describe("sin JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("SC-002 sin JavaScript muestra precios mensuales con IVA incluido", async ({ page }) => {
    await page.goto("/planes");
    // Sin etiquetas ni los comentarios <!-- --> que React mete entre textos contiguos
    const text = (await page.content()).replace(/<[^>]+>/g, "");
    for (const price of PRICES.es.monthly) expect(text, `falta "${price}"`).toContain(price);
  });
});

// FAQ Precio (FR-017)
for (const { path, l, planesHref } of FAQ_PAGES) {
  test(`SC-009 FAQ Precio sin 'vienen pronto' en ${path}`, async ({ page }) => {
    const question = l === "es" ? "¿Cuánto cuesta?" : "How much does it cost?";
    await gotoReady(page, path);
    const item = page.locator("details", { has: page.locator("summary", { hasText: question }) });
    await item.locator("summary").click();
    await expect(item).toHaveJSProperty("open", true);

    const text = (await item.textContent()) ?? "";
    expect(text).not.toMatch(/vienen pronto|coming soon|referencial|reference/i);
    await expect(item.locator(`a[href="${planesHref}"]`)).toHaveCount(1);
  });
}

// Precio en el diálogo y en el correo al owner (FR-003, FR-021)
test("SC-007 resumen del diálogo con el precio de la tarjeta", async ({ page }) => {
  await page.route("**/api/plan-intent", (r) => r.fulfill({ json: { ok: true } }));
  const c = planes.es;
  await gotoReady(page, "/planes");
  await chooseAnnual(page, "es");

  await page.getByRole("button", { name: fillTemplate(c.cta.paid, { plan: "Standard" }), exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(c.dialog.fields.email.label, { exact: true }).fill("prueba@empresa.cl");
  await dialog.getByRole("button", { name: c.dialog.submit, exact: true }).click();

  await expect(dialog.getByRole("status")).toBeVisible();
  await expect(dialog).toContainText("$119.900/año IVA incluido");
});

test("SC-007 correo al owner", () => {
  const email = (plan: "standard" | "premium") =>
    buildIntentEmail({
      data: { plan, period: "annual", email: "a@b.cl", whatsapp: "" },
      origin: {},
      locale: "es",
      receivedAt: new Date(),
    }).text;

  expect(email("standard")).toContain("Precio mostrado: $119.900/año IVA incluido");

  // Fundador (research R12): solo Standard con la oferta activa
  expect(email("standard")).toContain("Oferta Fundador: sí");
  expect(email("premium")).not.toContain("Oferta Fundador");

  const std = plans.find((p) => p.id === "standard") as Plan;
  try {
    std.founder = false;
    expect(email("standard")).not.toContain("Oferta Fundador");
  } finally {
    std.founder = true;
  }
});

// US2: sin bloque de prueba de 14 días (FR-016)
for (const { path } of PLAN_PAGES) {
  test(`SC-005 sin bloque de prueba de 14 días en ${path}`, async ({ page }) => {
    await gotoReady(page, path);
    expect(await page.locator("body").innerText()).not.toMatch(/14 días|14 days/i);
  });
}

// US3: oferta Fundador en la tarjeta Standard (FR-009, FR-010, FR-012)
for (const { path, l } of PLAN_PAGES) {
  for (const period of ["monthly", "annual"] as const) {
    test(`SC-003 Fundador en la tarjeta Standard en ${path} (${period})`, async ({ page }) => {
      const f = planes[l].founder;
      await gotoReady(page, path);
      if (period === "annual") await chooseAnnual(page, l);

      const std = card(page, "Standard");
      await expect(std.getByText(f.badge, { exact: true })).toBeVisible();
      await expect(std.getByText(f.line, { exact: true })).toBeVisible();
      // Solo la tarjeta: "quedan" aparece en otros textos del sitio
      expect(await std.innerText()).not.toMatch(/quedan|restantes|cupos|spots left|remaining/i);
    });
  }
}

test("SC-008 insignia Fundador sin tapar el nombre a 360 px", async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.w360);
  await gotoReady(page, "/planes");
  const std = card(page, "Standard");
  const badge = await std.getByText(planes.es.founder.badge, { exact: true }).boundingBox();
  const title = await std.getByRole("heading", { name: "Standard", exact: true }).boundingBox();
  expect(badge, "no se encontró la insignia").not.toBeNull();
  expect(title, "no se encontró el título").not.toBeNull();
  const a = badge!;
  const b = title!;
  const intersects = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  expect(intersects, `insignia ${JSON.stringify(a)} cruza el título ${JSON.stringify(b)}`).toBe(false);
});

// US5: "Todo lo de …" como encabezado de la lista (FR-015)
for (const { path, l } of PLAN_PAGES) {
  test(`SC-006 'Todo lo de …' es encabezado de la lista en ${path}`, async ({ page }) => {
    await gotoReady(page, path);
    for (const plan of plans.filter((p) => p.includesFrom)) {
      const base = plans.find((p) => p.id === plan.includesFrom)!.name;
      const c = card(page, plan.name);
      const heading = c.getByText(fillTemplate(planes[l].includesFrom, { plan: base }), { exact: true });
      await expect(heading).toBeVisible();

      expect(await heading.evaluate((el) => el.closest("li") === null), `${plan.name}: está dentro de un li`).toBe(true);
      const headingWeight = await heading.evaluate((el) => parseInt(getComputedStyle(el).fontWeight, 10));
      const itemWeight = await c
        .locator("ul > li")
        .first()
        .evaluate((el) => parseInt(getComputedStyle(el).fontWeight, 10));
      expect(headingWeight, `${plan.name}: el encabezado no pesa más que los ítems`).toBeGreaterThan(itemWeight);
    }
  });
}

// ---------------------------------------------------------------- Cobro en línea (spec 014, US6, T045)
// :3100 es el build sin variables de cobro; BILLING_URL (:3101) el build con cobro de prueba, donde
// Premium anual está apagado con NEXT_PUBLIC_BILLING_TEST_DISABLE (tests/e2e/support/billing-mocks.ts).

const paidButton = (page: Page, l: Locale, plan: string) =>
  page.getByRole("button", { name: fillTemplate(planes[l].cta.paid, { plan }), exact: true });

test("SC-005 sin variables de cobro, todos los botones pagos abren el formulario de intención", async ({ page }) => {
  const c = planes.es;
  await gotoReady(page, "/planes");
  for (const period of ["monthly", "annual"] as const) {
    if (period === "annual") await chooseAnnual(page, "es");
    else await waitHydrated(page);
    for (const plan of ["Standard", "Premium"]) {
      await paidButton(page, "es", plan).click();
      const dialog = page.getByRole("dialog", { name: fillTemplate(c.dialog.title, { plan }) });
      await expect(dialog, `${plan}/${period}`).toBeVisible();
      await dialog.getByRole("button", { name: c.dialog.close, exact: true }).click();
      await expect(dialog).toBeHidden();
    }
  }
});

test("SC-005 con cobro activo, una combinación apagada cae al formulario de intención", async ({ page }) => {
  const c = planes.es;
  let intentPosts = 0;
  await page.route("**/api/plan-intent", (r) => {
    intentPosts += 1;
    return r.fulfill({ json: { ok: true } });
  });
  await page.route("**/api/checkout", () => {
    throw new Error("una combinación apagada llamó a /api/checkout");
  });
  await gotoReady(page, `${BILLING_URL}/planes`);
  await chooseAnnual(page, "es");

  // Premium anual: apagado en este build → formulario de intención y POST a /api/plan-intent
  await paidButton(page, "es", "Premium").click();
  await expect(page.getByRole("dialog", { name: fillTemplate(c.dialog.title, { plan: "Premium" }) })).toBeVisible();
  // Sin nombre: al enviar, el diálogo de intención cambia su título por el de confirmación
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(c.dialog.fields.email.label, { exact: true }).fill("prueba@empresa.cl");
  await dialog.getByRole("button", { name: c.dialog.submit, exact: true }).click();
  await expect(dialog.getByRole("status")).toBeVisible();
  expect(intentPosts).toBe(1);
  await dialog.getByRole("button", { name: c.dialog.close, exact: true }).click();

  // Standard anual sí cobra en línea: abre "Contratar Standard"
  await paidButton(page, "es", "Standard").click();
  await expect(page.getByRole("dialog", { name: fillTemplate(cobro.es.dialog.title, { plan: "Standard" }) })).toBeVisible();
});

test("SC-005 lo 'Próximamente' no tiene botón ni enlace de cobro", async ({ page }) => {
  await gotoReady(page, `${BILLING_URL}/planes`);
  const soon = page.locator("#planes li", { hasText: planes.es.soon });
  expect(await soon.count()).toBeGreaterThan(0);
  for (const item of await soon.all()) {
    await expect(item.locator("button, a")).toHaveCount(0);
  }
});

test.describe("cobro sin JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("con cobro activo sigue el respaldo de WhatsApp sin JavaScript", async ({ page }) => {
    await page.goto(`${BILLING_URL}/planes`);
    await expect(page.locator('#planes a[href*="wa.me"]').first()).toBeAttached();
  });
});
