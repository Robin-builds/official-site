/**
 * Página de retorno del cobro (spec 014, US1, T024): estado leído de la base (simulada en :3199),
 * nunca de la URL; sin montos (Principio I); no indexable; 360 px sin scroll horizontal.
 */
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { cobro } from "@/content/cobro";
import { planes } from "@/content/planes";
import { URLS } from "@/content/site";
import type { Locale } from "@/content/types";
import { isPublished } from "@/lib/i18n";
import { fillTemplate } from "@/lib/text";
import { BILLING_FX, BILLING_URL, MOCK_URL } from "./support/billing-mocks";
import { VIEWPORTS, gotoReady, setTheme } from "./fixtures";

// El inglés se suma solo el día que se publique (hoy /en responde 404)
const LOCALES: Locale[] = (["es", "en"] as const).filter((l) => isPublished("home", l));
const returnUrl = (l: Locale, id: string) => `${BILLING_URL}${URLS.paymentReturn[l]}?i=${id}`;
const heading = (page: Page) => page.getByRole("heading", { level: 1 });
const AMOUNT = /\$\s?\d/;

for (const l of LOCALES) {
  const c = cobro[l].payment;

  test(`SC-006 pago confirmado muestra plan, próximo cobro y correo oculto, sin montos (${l})`, async ({ page }) => {
    const { id, estado } = BILLING_FX.intentos.confirmado;
    await gotoReady(page, returnUrl(l, id));
    await expect(heading(page)).toHaveText(c.states.CONFIRMADO.title);
    const main = page.locator("main");
    await expect(main).toContainText("Standard");
    await expect(main).toContainText(planes[l].periods.monthly);
    await expect(main).toContainText(estado.email_oculto);
    await expect(main).not.toContainText(AMOUNT);
    await expect(main.getByRole("link", { name: c.contact })).toBeVisible();
  });

  test(`SC-006 en proceso: se actualiza sola y pasa a confirmado en menos de 10 s (${l})`, async ({ page, request }) => {
    const id = randomUUID();
    const enProceso = BILLING_FX.intentos.enProceso.estado;
    await request.post(`${MOCK_URL}/__estado`, { data: { id, estado: enProceso } });
    await gotoReady(page, returnUrl(l, id));
    await expect(heading(page)).toHaveText(c.states.EN_PROCESO.title);
    await expect(page.locator("main")).toContainText("Premium");
    await expect(page.locator("main")).not.toContainText(AMOUNT);
    // Respaldo sin JavaScript
    await expect(page.getByRole("link", { name: c.refresh })).toHaveAttribute("href", `?i=${id}`);

    // La base marca la suscripción activa: la página lo muestra a más tardar 10 s después
    await request.post(`${MOCK_URL}/__estado`, {
      data: { id, estado: { ...BILLING_FX.intentos.confirmado.estado } },
    });
    await expect(heading(page)).toHaveText(c.states.CONFIRMADO.title, { timeout: 10_000 });
  });

  test(`intento inexistente, inválido o sin ?i → "no se realizó el cobro", sin datos (${l})`, async ({ page }) => {
    for (const url of [returnUrl(l, randomUUID()), returnUrl(l, "no-es-uuid"), `${BILLING_URL}${URLS.paymentReturn[l]}`]) {
      await gotoReady(page, url);
      await expect(heading(page), url).toHaveText(c.states.SIN_COBRO.title);
      await expect(page.locator("main dl"), url).toHaveCount(0);
      await expect(page.locator("main").getByRole("link", { name: c.retry }), url).toBeVisible();
    }
  });

  test(`la página de retorno no se indexa y no está en el sitemap (${l})`, async ({ page, request }) => {
    await gotoReady(page, returnUrl(l, randomUUID()));
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page).toHaveTitle(new RegExp(c.metaTitle));
    const sitemap = await (await request.get(`${BILLING_URL}/sitemap.xml`)).text();
    expect(sitemap).not.toContain(URLS.paymentReturn[l]);
  });

  for (const theme of ["light", "dark"] as const) {
    test(`SC-008 360 px sin scroll horizontal: retorno y diálogo de compra (${l}, ${theme})`, async ({ page }) => {
      await page.setViewportSize(VIEWPORTS.w360);
      await setTheme(page, theme);
      const overflow = () =>
        page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

      for (const id of [BILLING_FX.intentos.confirmado.id, BILLING_FX.intentos.enProceso.id, randomUUID()]) {
        await gotoReady(page, returnUrl(l, id));
        expect(await overflow(), `retorno ${id}`).toBeLessThanOrEqual(0);
      }

      await gotoReady(page, `${BILLING_URL}${l === "es" ? "/planes" : "/en/plans"}`);
      await expect(page.locator('#planes input[name="plan-period"]').first()).toBeEnabled();
      await page
        .getByRole("button", { name: fillTemplate(planes[l].cta.paid, { plan: "Standard" }), exact: true })
        .click();
      const dialog = page.getByRole("dialog", { name: fillTemplate(cobro[l].dialog.title, { plan: "Standard" }) });
      await expect(dialog).toBeVisible();
      // Con los errores a la vista, que es cuando más crece el formulario
      await dialog.getByRole("button", { name: cobro[l].dialog.submit, exact: true }).click();
      expect(await overflow(), "diálogo de compra").toBeLessThanOrEqual(0);
      const box = await dialog.boundingBox();
      expect(box && box.x >= 0 && box.x + box.width <= VIEWPORTS.w360.width, "el diálogo cabe en 360 px").toBe(true);
    });
  }
}
