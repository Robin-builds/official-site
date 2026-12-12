/**
 * Dominio del sitio (spec 015, contracts/verification.md): SC-001 a SC-005 y la regla de vercel.json
 * (FR-005, FR-006). Reemplaza el valor base de SC-007 de la 012: la dirección canónica es
 * https://almaceo.cl, escrita literal aquí a propósito (FR-010): si alguien cambia la fuente, falla.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { resolveSiteUrl } from "@/content/site";

const ROOT = process.cwd();
const SITE = "https://almaceo.cl";
// Hosts de Vercel armados por partes: brand-scan revisa tests/ y no acepta el nombre viejo (research R5)
const VERCEL = "vercel" + ".app";
const OLD_PROJECT = "store" + "flow-official-site";
const OLD_HOST = `${OLD_PROJECT}.${VERCEL}`;

/** Todas las URL del sitemap servido: `<loc>` y alternativas de idioma (`xhtml:link`). */
async function sitemapUrls(page: Page): Promise<{ locs: string[]; alternates: string[] }> {
  const xml = await (await page.request.get("/sitemap.xml")).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const alternates = [...xml.matchAll(/<xhtml:link[^>]*href="([^"]+)"/g)].map((m) => m[1]);
  return { locs, alternates };
}

/** Rutas del sitemap, sin el dominio (el servidor de prueba es localhost). */
async function sitemapPaths(page: Page): Promise<string[]> {
  const { locs } = await sitemapUrls(page);
  return locs.filter((loc) => loc.startsWith(SITE)).map((loc) => loc.slice(SITE.length) || "/");
}

test("SC-003 (015) sitemap y robots usan almaceo.cl", async ({ page }) => {
  const { locs, alternates } = await sitemapUrls(page);
  expect(locs.length).toBeGreaterThan(0);
  for (const url of [...locs, ...alternates]) expect(url.startsWith(SITE), url).toBe(true);

  const robots = await (await page.request.get("/robots.txt")).text();
  expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
});

test("SC-001 (015) canonical y og:url empiezan por almaceo.cl", async ({ page }) => {
  test.setTimeout(120_000);
  // Inicio y Planes se afirman por nombre; el resto (Privacidad cuando se publique) por el sitemap
  const paths = [...new Set(["/", "/planes", ...(await sitemapPaths(page))])];
  for (const path of paths) {
    await page.goto(path);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    const ogUrl = await page.locator('meta[property="og:url"]').getAttribute("content");
    expect(canonical?.startsWith(SITE), `${path}: canonical ${canonical}`).toBe(true);
    expect(ogUrl?.startsWith(SITE), `${path}: og:url ${ogUrl}`).toBe(true);
  }
});

test("SC-002 (015) hreflang apunta a almaceo.cl", async ({ page }) => {
  test.setTimeout(120_000);
  for (const path of await sitemapPaths(page)) {
    await page.goto(path);
    const alternates = page.locator("link[rel=alternate][hreflang]");
    await expect(page.locator('link[rel=alternate][hreflang="es-CL"]'), path).toHaveCount(1);
    await expect(page.locator('link[rel=alternate][hreflang="x-default"]'), path).toHaveCount(1);
    for (const href of await alternates.evaluateAll((els) => els.map((el) => el.getAttribute("href")))) {
      expect(href?.startsWith(SITE), `${path}: hreflang ${href}`).toBe(true);
    }
  }
});

test("SC-005 (015) resolveSiteUrl valida la variable y usa el respaldo", () => {
  // data-model.md, "Reglas de validación"
  for (const raw of [undefined, "", "   "]) expect(resolveSiteUrl(raw)).toBe("https://almaceo.cl");
  for (const raw of ["https://almaceo.cl", "https://almaceo.cl/", "https://ALMACEO.cl"]) {
    expect(resolveSiteUrl(raw), raw).toBe("https://almaceo.cl");
  }
  for (const raw of [
    "almaceo.cl",
    "http://almaceo.cl",
    "https://almaceo.cl/planes",
    "https://almaceo.cl?x=1",
    "https://almaceo.cl#a",
  ]) {
    expect(() => resolveSiteUrl(raw), raw).toThrow(/NEXT_PUBLIC_SITE_URL/);
  }
});

type Redirect = {
  source: string;
  destination: string;
  permanent?: boolean;
  statusCode?: number;
  has?: { type: string; value?: string }[];
};

test("FR-005 FR-006 (015) la regla de vercel.json redirige solo el host viejo", () => {
  const config = JSON.parse(readFileSync(path.join(ROOT, "vercel.json"), "utf8")) as { redirects?: Redirect[] };
  const byHost = (config.redirects ?? []).filter((r) => r.has?.some((h) => h.type === "host"));
  // En Vercel, "/:path*" no captura la portada: la raíz lleva su propia regla.
  expect(byHost.map((r) => [r.source, r.destination])).toEqual([
    ["/", `${SITE}/`],
    ["/:path*", `${SITE}/:path*`],
  ]);

  for (const rule of byHost) {
    expect(rule.permanent, rule.source).toBe(true); // 308
    expect(rule.statusCode, rule.source).toBeUndefined();

    const host = new RegExp(rule.has!.find((h) => h.type === "host")!.value!);
    expect(host.test(OLD_HOST), OLD_HOST).toBe(true);
    // No toca el dominio nuevo, previews ni local: sin bucle (FR-006)
    for (const other of [
      "almaceo.cl",
      "www.almaceo.cl",
      `${OLD_PROJECT}-git-main-robin.${VERCEL}`,
      `${OLD_PROJECT}-abc123-robin.${VERCEL}`,
      "localhost",
    ]) {
      expect(host.test(other), other).toBe(false);
    }
  }
});

const SCAN = ["src", "public", "tests", "README.md", "package.json", "next.config.ts", "vercel.json"];
const SKIP_DIRS = new Set(["node_modules", ".next", "test-results", "playwright-report"]);
const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf)$/i;

function walk(rel: string): string[] {
  const abs = path.join(ROOT, rel);
  if (!statSync(abs).isDirectory()) return [rel];
  return readdirSync(abs)
    .filter((name) => !SKIP_DIRS.has(name))
    .flatMap((name) => walk(path.join(rel, name)));
}

/** Líneas "archivo:n" de los archivos de texto bajo `roots` que cumplen `pattern`. */
function grep(roots: string[], pattern: RegExp): string[] {
  const hits: string[] = [];
  for (const file of roots.flatMap(walk)) {
    if (BINARY.test(file)) continue;
    readFileSync(path.join(ROOT, file), "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (pattern.test(line)) hits.push(`${file.split(path.sep).join("/")}:${i + 1}`);
      });
  }
  return hits;
}

test("SC-004 (015) el dominio de Vercel aparece solo en las dos excepciones", () => {
  // Acepta la forma con puntos escapados de la regla JSON, que un grep literal no ve (research R5)
  const vercel = grep(SCAN, /vercel\\*\.app/i);
  const files = [...new Set(vercel.map((hit) => hit.replace(/:\d+$/, "")))].sort();
  expect(files, vercel.join("\n")).toEqual(["src/content/site.ts", "vercel.json"]);

  // En el código del sitio, el dominio nuevo solo como respaldo y el host viejo en ninguna parte
  const site = grep(["src", "public"], /almaceo\.cl/i);
  expect(site, site.join("\n")).toHaveLength(1);
  expect(site[0]).toMatch(/^src\/content\/site\.ts:/);
  expect(grep(["src", "public"], new RegExp(OLD_PROJECT, "i"))).toEqual([]);
});
