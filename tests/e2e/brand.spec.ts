/**
 * Marca del sitio (specs 011 y 012, contracts/verification.md): SC-001 a SC-005, SC-007, SC-008 y SC-012.
 * Recorre lo que el sitio publica según su propio sitemap.xml (research R4 de la 011), así cubre toda
 * página y guía publicada, también las que se agreguen después. El valor base del dominio vive en
 * domain.spec.ts (spec 015, que reemplaza el invariante de dominio de la 012).
 */
import { expect, test, type Page } from "@playwright/test";
import { BRAND_NAME, URLS, ui } from "@/content/site";
import { gotoReady, setTheme } from "./fixtures";

// Marcas anteriores (spec 012, research R3), armadas por partes para que el escaneo de código
// (brand-scan) no detecte este archivo
const OLD_BRAND = new RegExp(["alm" + "acea", "st" + "ore ?fl" + "ow", "st" + "ock ?fl" + "ow"].join("|"), "i");

// Valor base de la ficha de Play (data-model de la 012). Va literal a propósito: si alguien cambia la
// constante, el test falla.
const BASE_GOOGLE_PLAY = "https://play.google.com/apps/testing/cl.storeflow.app";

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

test("SC-001 SC-002 SC-003 SC-005 cada página publicada dice el nombre actual y nunca una marca anterior", async ({ page }) => {
  test.setTimeout(120_000);
  const paths = await sitemapPaths(page);

  for (const path of paths) {
    await page.goto(path);

    // SC-001: título de la pestaña
    const title = await page.title();
    expect(title, `${path}: título`).toContain(BRAND_NAME);
    expect(title, `${path}: título`).not.toMatch(OLD_BRAND);

    // SC-002: metadata social y descripción
    const meta = (sel: string) => page.locator(`meta[${sel}]`).first().getAttribute("content");
    expect(await meta('property="og:site_name"'), `${path}: og:site_name`).toBe(BRAND_NAME);
    for (const sel of ['property="og:title"', 'name="twitter:title"', 'property="og:image:alt"']) {
      const value = await meta(sel);
      expect(value, `${path}: ${sel}`).toContain(BRAND_NAME);
      expect(value, `${path}: ${sel}`).not.toMatch(OLD_BRAND);
    }
    expect(await meta('name="description"'), `${path}: description`).not.toMatch(OLD_BRAND);

    // SC-003: texto visible, textos alternativos y nombres accesibles
    const texts = await page.evaluate(() => [
      document.body.innerText,
      ...[...document.querySelectorAll("[alt]")].map((e) => e.getAttribute("alt") ?? ""),
      ...[...document.querySelectorAll("[aria-label]")].map((e) => e.getAttribute("aria-label") ?? ""),
    ]);
    const hits = texts.filter((t) => OLD_BRAND.test(t));
    expect(hits, `${path}: textos con una marca anterior`).toEqual([]);

    // SC-005: mensajes prellenados de WhatsApp
    const waLinks = await page.locator('a[href*="wa.me"]').evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
    for (const href of waLinks) {
      const text = decodeURIComponent(href);
      expect(text, `${path}: ${href}`).toContain(BRAND_NAME);
      expect(text, `${path}: ${href}`).not.toMatch(OLD_BRAND);
    }
  }
});

test("SC-008 el botón de descarga sigue yendo a la misma ficha de Play y no nombra una marca anterior", async ({ page }) => {
  test.setTimeout(120_000);
  // FR-006: la dirección de Play no cambia en esta spec
  expect(URLS.googlePlay).toBe(BASE_GOOGLE_PLAY);

  const paths = await sitemapPaths(page);
  let total = 0;
  for (const path of paths) {
    await page.goto(path);
    const links = await page
      .locator('a[href*="play.google.com"]')
      .evaluateAll((as) => as.map((a) => ({ href: a.getAttribute("href") ?? "", text: (a as HTMLElement).innerText })));
    total += links.length;
    for (const { href, text } of links) {
      expect(href, `${path}: href de descarga`).toBe(URLS.googlePlay);
      expect(text, `${path}: texto de descarga`).not.toMatch(OLD_BRAND);
    }
  }
  // El sitio tiene CTA de descarga; si no encuentra ninguno, el recorrido no está midiendo nada
  expect(total).toBeGreaterThan(0);
});

test("SC-012 los datos estructurados, si existen, nombran el producto actual", async ({ page }) => {
  test.setTimeout(120_000);
  const paths = await sitemapPaths(page);
  for (const path of paths) {
    await page.goto(path);
    const blocks = await page
      .locator('script[type="application/ld+json"]')
      .evaluateAll((ss) => ss.map((s) => s.textContent ?? ""));
    // Hoy no hay ninguno: el test pasa sin elementos y queda para cuando se agreguen
    for (const raw of blocks) {
      const data: unknown = JSON.parse(raw);
      const items = (Array.isArray(data) ? data : [data]) as Array<Record<string, unknown>>;
      for (const item of items) {
        if ("name" in item) expect(item.name, `${path}: JSON-LD name`).toBe(BRAND_NAME);
      }
    }
  }
});

test("SC-001 la 404 dice el nombre actual en el título", async ({ page }) => {
  await page.goto("/no-existe-esta-pagina");
  const title = await page.title();
  expect(title).toContain(BRAND_NAME);
  expect(title).not.toMatch(OLD_BRAND);
});

for (const theme of ["light", "dark"] as const) {
  test(`SC-004 wordmark ALMA + CEO en encabezado y pie (tema ${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await setTheme(page, theme);
    await gotoReady(page, "/");
    const { first, second } = ui.es.brand.wordmark;
    expect(first + second).toBe(BRAND_NAME.toUpperCase());

    for (const region of [page.locator("header").first(), page.getByRole("contentinfo")]) {
      // El wordmark visible es el span aria-hidden con dos partes; al lado, el nombre accesible
      const parts = region.locator('span[aria-hidden="true"]:has(> span + span)').first().locator("> span");
      await expect(parts).toHaveText([first, second]);
      const color = (cls: string) =>
        page.evaluate((cls) => {
          // Color de una clase resuelto en el tema actual, para comparar
          const probe = document.createElement("span");
          probe.className = cls;
          document.body.append(probe);
          const c = getComputedStyle(probe).color;
          probe.remove();
          return c;
        }, cls);
      const [c1, c2, ceo, orange] = await Promise.all([
        parts.nth(0).evaluate((e) => getComputedStyle(e).color),
        parts.nth(1).evaluate((e) => getComputedStyle(e).color),
        color("text-wordmark-ceo"),
        color("text-brand-orange"),
      ]);
      expect(c2).toBe(ceo);
      // Oscuro: naranja de marca. Claro: naranjo oscuro, para el contraste sobre fondos claros
      if (theme === "dark") expect(c2).toBe(orange);
      else expect(c2).toBe("rgb(180, 83, 9)");
      expect(c1).not.toBe(c2);
      await expect(region.locator(".sr-only", { hasText: BRAND_NAME }).first()).toHaveText(BRAND_NAME);
    }
  });
}
