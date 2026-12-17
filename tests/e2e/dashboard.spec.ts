/**
 * Panel web en almaceo.cl/dashboard (spec 016, contracts/verification.md): SC-001 a SC-006.
 * Dos estados del panel sin servidores nuevos (research R6):
 * - :3100 (build normal) reenvía /dashboard a un puerto donde nada escucha → dashboard apagado.
 * - :3101 (build .next-billing) lo reenvía al simulador :3199, que responde un eco → encendido.
 * El host del dashboard no se escribe aquí: se lee de URLS.dashboardOrigin. Los tests corren sin
 * E2E_DASHBOARD_ORIGIN (solo la tienen los servidores), así que ahí vale el literal de producción.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { URLS, languages, ui } from "@/content/site";
import { inicio } from "@/content/inicio";
import { descargar } from "@/content/descargar";
import type { Locale } from "@/content/types";
import { BILLING_URL, MOCK_URL, type MockLog } from "./support/billing-mocks";

// Destino esperado de todo enlace de ingreso (FR-001), literal a propósito: si cambia la fuente, falla
const LOGIN = "https://almaceo.cl/dashboard";
const SITE = "https://almaceo.cl";
const ROOT = process.cwd();

/** Rutas del sitemap servido, sin el dominio (el servidor de prueba es localhost). */
async function sitemapPaths(page: Page): Promise<string[]> {
  const xml = await (await page.request.get("/sitemap.xml")).text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => m[1])
    .filter((loc) => loc.startsWith(SITE))
    .map((loc) => loc.slice(SITE.length) || "/");
}

const localeOf = (route: string): Locale => (route === "/en" || route.startsWith("/en/") ? "en" : "es");

/** Etiquetas visibles de los enlaces de ingreso del idioma: encabezado, pie y línea "¿Ya usas Almaceo?". */
const loginLabels = (locale: Locale) =>
  new Set([
    ui[locale].nav.login.label,
    ui[locale].footer.loginLabel,
    inicio[locale].hero.loginLine.link,
    descargar[locale].loginLine.link,
  ]);

/** Portadas publicadas: deben tener al menos un enlace de ingreso. */
const homes = ["/", ...(languages.en.published ? ["/en"] : [])];

type Anchor = { href: string | null; text: string; full: string; target: string | null; rel: string | null };

/**
 * Todos los enlaces del DOM, también los del menú móvil oculto: `text` es el texto visible (sin el
 * aviso sr-only) y `full` el texto completo, que es el nombre accesible de un <a> sin aria-label.
 */
async function anchors(page: Page, route: string): Promise<Anchor[]> {
  await page.goto(route);
  return page.locator("a").evaluateAll((els) =>
    els.map((el) => {
      const clone = el.cloneNode(true) as HTMLElement;
      clone.querySelectorAll(".sr-only").forEach((s) => s.remove());
      const norm = (s: string | null) => (s ?? "").replace(/\s+/g, " ").trim();
      return {
        href: el.getAttribute("href"),
        text: norm(clone.textContent),
        full: norm(el.textContent),
        target: el.getAttribute("target"),
        rel: el.getAttribute("rel"),
      };
    }),
  );
}

test("SC-001 (016) los enlaces de ingreso de cada página van a almaceo.cl/dashboard", async ({ page }) => {
  test.setTimeout(120_000);
  for (const route of await sitemapPaths(page)) {
    const labels = loginLabels(localeOf(route));
    const logins = (await anchors(page, route)).filter((a) => labels.has(a.text));
    for (const a of logins) expect(a.href, `${route}: "${a.text}"`).toBe(LOGIN);
    if (homes.includes(route)) expect(logins.length, `${route} sin enlace de ingreso`).toBeGreaterThan(0);
  }
});

/** Pide una ruta del build :3101 sin seguir redirecciones y devuelve estado y eco del simulador. */
async function viaSite(request: APIRequestContext, method: "GET" | "POST", route: string, init: { body?: string; headers?: Record<string, string> } = {}) {
  const res = await request.fetch(`${BILLING_URL}${route}`, { method, data: init.body, headers: init.headers, maxRedirects: 0 });
  return { status: res.status(), echo: res.headers()["content-type"]?.includes("json") ? await res.json() : null };
}

test("SC-002 (016) el panel llega con ruta, query, cuerpo y cookies intactos", async ({ request }) => {
  const cookie = { Cookie: "sb=abc" };

  const get = await viaSite(request, "GET", "/dashboard", { headers: cookie });
  expect(get.status).toBe(200);
  expect(get.echo).toMatchObject({ dashboard: true, method: "GET", path: "/dashboard", query: "", cookie: "sb=abc" });

  // Formularios del panel (login, cambios): método y cuerpo llegan intactos (FR-002, caso borde POST)
  const post = await viaSite(request, "POST", "/dashboard/api/x?y=1", {
    body: "a=1",
    headers: { ...cookie, "Content-Type": "application/x-www-form-urlencoded" },
  });
  expect(post.status).toBe(200);
  expect(post.echo).toMatchObject({ dashboard: true, method: "POST", path: "/dashboard/api/x", query: "?y=1", body: "a=1", cookie: "sb=abc" });

  const asset = await viaSite(request, "GET", "/dashboard-static/x.js");
  expect(asset.status).toBe(200);
  expect(asset.echo).toMatchObject({ dashboard: true, method: "GET", path: "/dashboard-static/x.js" });
});

/** Archivos de texto bajo `rel` (mismo recorrido que domain.spec.ts). */
function walk(rel: string): string[] {
  const abs = path.join(ROOT, rel);
  if (!statSync(abs).isDirectory()) return [rel];
  return readdirSync(abs).flatMap((name) => walk(path.join(rel, name)));
}

test("SC-004 (016) el host del dashboard no está en el HTML y está una vez en src", async ({ page }) => {
  test.setTimeout(120_000);
  const host = new URL(URLS.dashboardOrigin).host;

  for (const route of await sitemapPaths(page)) {
    const html = await (await page.request.get(route)).text();
    expect(html.includes(host), `${route} contiene ${host}`).toBe(false);
  }

  const hits: string[] = [];
  for (const file of walk("src")) {
    if (/\.(png|jpe?g|gif|webp|ico|woff2?|ttf)$/i.test(file)) continue;
    readFileSync(path.join(ROOT, file), "utf8")
      .split("\n")
      .forEach((line, i) => line.includes(host) && hits.push(`${file.split(path.sep).join("/")}:${i + 1}`));
  }
  expect(hits, hits.join("\n")).toHaveLength(1);
  expect(hits[0]).toMatch(/^src\/content\/site\.ts:/);
});

test("SC-005 (016) los enlaces de ingreso abren pestaña nueva con nombre accesible", async ({ page }) => {
  test.setTimeout(120_000);
  for (const route of await sitemapPaths(page)) {
    const newTab = ui[localeOf(route)].a11y.newTab;
    const logins = (await anchors(page, route)).filter((x) => x.href === LOGIN);
    // Sin esto el test pasaría vacío si ningún enlace apunta al destino
    if (homes.includes(route)) expect(logins.length, `${route} sin enlace a ${LOGIN}`).toBeGreaterThan(0);
    for (const a of logins) {
      expect(a.target, `${route}: "${a.text}"`).toBe("_blank");
      expect(a.rel ?? "", `${route}: "${a.text}"`).toContain("noopener");
      expect(a.full, `${route}: nombre accesible`).toBe(`${a.text} ${newTab}`);
    }
  }
});

test("SC-003 (016) las rutas que no son del panel no llegan al dashboard", async ({ request }) => {
  // Cada petición lleva una marca en la query: si alguna llegara al simulador, su eco la traería. Así
  // el test no depende del orden respecto de SC-002. Sin /__reset: el simulador lo comparten los tests
  // de cobro, y vaciarles el log a mitad de un test los hace fallar.
  const mark = `sc003=${Date.now()}`;
  for (const route of ["/login", "/acceso", "/dashboardx", "/dashboard-static"]) {
    await request.get(`${BILLING_URL}${route}?${mark}`, { maxRedirects: 0 });
  }
  await request.post(`${BILLING_URL}/api/contact?${mark}`, { data: {} });

  const log = (await (await request.get(`${MOCK_URL}/__log`)).json()) as MockLog;
  const reached = log.dashboard.filter((e) => e.query.includes(mark));
  expect(reached.map((e) => `${e.method} ${e.path}`)).toEqual([]);
});

test("SC-006 (016) con el dashboard apagado las páginas públicas responden 200", async ({ page }) => {
  test.setTimeout(120_000);
  // :3100 reenvía el panel a un puerto donde nada escucha (playwright.config.ts, research R6)
  for (const route of await sitemapPaths(page)) {
    const res = await page.request.get(route);
    expect(res.status(), route).toBe(200);
  }
});
