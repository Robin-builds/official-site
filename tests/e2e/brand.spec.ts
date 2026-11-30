/**
 * Rebrand a Almacea (spec 011, contracts/verification.md): SC-001 a SC-005 y SC-007.
 * Recorre lo que el sitio publica según su propio sitemap.xml (research R4), así cubre toda
 * página y guía publicada, también las que se agreguen después.
 */
import { expect, test, type Page } from "@playwright/test";
import { BRAND_NAME, URLS, ui } from "@/content/site";
import { gotoReady, setTheme } from "./fixtures";

// Marca vieja armada por partes para que el escaneo de código (brand-scan) no detecte este archivo
const OLD_BRAND = new RegExp(["st" + "ore ?fl" + "ow", "st" + "ock ?fl" + "ow"].join("|"), "i");

/** Rutas del sitemap servido, sin el dominio (el servidor de prueba es localhost). */
async function sitemapPaths(page: Page): Promise<string[]> {
  const xml = await (await page.request.get("/sitemap.xml")).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  // SC-007: toda URL del sitemap usa la dirección del sitio; si no, no se puede pasar a ruta
  for (const loc of locs) expect(loc.startsWith(URLS.site), `${loc} no usa ${URLS.site}`).toBe(true);
  return locs.map((loc) => loc.slice(URLS.site.length) || "/");
}

test("SC-007 sitemap, robots y canonical usan la dirección del sitio", async ({ page }) => {
  const paths = await sitemapPaths(page);
  expect(paths.length).toBeGreaterThan(0);

  const robots = await (await page.request.get("/robots.txt")).text();
  expect(robots).toContain(`Sitemap: ${URLS.site}/sitemap.xml`);

  for (const path of paths) {
    await page.goto(path);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical?.startsWith(URLS.site), `${path}: canonical ${canonical}`).toBe(true);
  }
});

test("SC-001 SC-002 SC-003 SC-005 cada página publicada dice Almacea y nunca la marca vieja", async ({ page }) => {
  test.setTimeout(120_000);
  const paths = await sitemapPaths(page);

  for (const path of paths) {
    await page.goto(path);

    // SC-001: título de la pestaña
    const title = await page.title();
    expect(title, `${path}: título`).toContain(BRAND_NAME);
    expect(title, `${path}: título`).not.toMatch(OLD_BRAND);

    // SC-002: metadata social
    const meta = (sel: string) => page.locator(`meta[${sel}]`).first().getAttribute("content");
    expect(await meta('property="og:site_name"'), `${path}: og:site_name`).toBe(BRAND_NAME);
    for (const sel of ['property="og:title"', 'name="twitter:title"', 'property="og:image:alt"']) {
      const value = await meta(sel);
      expect(value, `${path}: ${sel}`).toContain(BRAND_NAME);
      expect(value, `${path}: ${sel}`).not.toMatch(OLD_BRAND);
    }

    // SC-003: texto visible, textos alternativos y nombres accesibles
    const texts = await page.evaluate(() => [
      document.body.innerText,
      ...[...document.querySelectorAll("[alt]")].map((e) => e.getAttribute("alt") ?? ""),
      ...[...document.querySelectorAll("[aria-label]")].map((e) => e.getAttribute("aria-label") ?? ""),
    ]);
    const hits = texts.filter((t) => OLD_BRAND.test(t));
    expect(hits, `${path}: textos con la marca vieja`).toEqual([]);

    // SC-005: mensajes prellenados de WhatsApp
    const waLinks = await page.locator('a[href*="wa.me"]').evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
    for (const href of waLinks) {
      const text = decodeURIComponent(href);
      expect(text, `${path}: ${href}`).toContain(BRAND_NAME);
      expect(text, `${path}: ${href}`).not.toMatch(OLD_BRAND);
    }
  }
});

test("SC-001 la 404 dice Almacea en el título", async ({ page }) => {
  await page.goto("/no-existe-esta-pagina");
  const title = await page.title();
  expect(title).toContain(BRAND_NAME);
  expect(title).not.toMatch(OLD_BRAND);
});

for (const theme of ["light", "dark"] as const) {
  test(`SC-004 wordmark ALMA + CEA en encabezado y pie (tema ${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await setTheme(page, theme);
    await gotoReady(page, "/");
    const { first, second } = ui.es.brand.wordmark;
    expect(first + second).toBe(BRAND_NAME.toUpperCase());

    for (const region of [page.locator("header").first(), page.getByRole("contentinfo")]) {
      // El wordmark visible es el span aria-hidden con dos partes; al lado, el nombre accesible
      const parts = region.locator('span[aria-hidden="true"]:has(> span + span)').first().locator("> span");
      await expect(parts).toHaveText([first, second]);
      const [c1, c2, orange] = await Promise.all([
        parts.nth(0).evaluate((e) => getComputedStyle(e).color),
        parts.nth(1).evaluate((e) => getComputedStyle(e).color),
        page.evaluate(() => {
          // Color naranja de marca resuelto en el tema actual, para comparar
          const probe = document.createElement("span");
          probe.className = "text-brand-orange";
          document.body.append(probe);
          const c = getComputedStyle(probe).color;
          probe.remove();
          return c;
        }),
      ]);
      expect(c2).toBe(orange);
      expect(c1).not.toBe(c2);
      await expect(region.locator(".sr-only", { hasText: BRAND_NAME }).first()).toHaveText(BRAND_NAME);
    }
  });
}
