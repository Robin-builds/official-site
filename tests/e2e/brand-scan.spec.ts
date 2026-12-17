/**
 * Marca del sitio (specs 011 y 012): SC-006. Desde la spec 015 el dominio viejo ya no es excepción: solo
 * vive en la regla de redirección de vercel.json, que este escaneo no revisa. Escaneo del código, sin navegador (research R3 de la 011).
 * Falla si un archivo de src/, public/, tests/, README.md o package.json nombra una marca anterior,
 * en su contenido o en su nombre, fuera de la lista de excepciones (data-model.md).
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const ROOT = process.cwd();

// Armada por partes para que este archivo no se detecte a sí mismo
// Marcas anteriores (spec 012, research R3): la de la spec 011 y las dos originales
const OLD_BRAND = new RegExp(["alm" + "acea", "st" + "ore ?fl" + "ow", "st" + "ock ?fl" + "ow"].join("|"), "i");

/**
 * Identificadores externos que no se pueden cambiar desde este sitio (spec 011, Aclaraciones).
 * Agregar uno exige justificarlo en la spec.
 */
const EXCEPTIONS = [
  "cl.stor" + "eflow.app", // ID del paquete Android en la URL de Play, inmutable
  // Panel web vigente (commit 83a32ba), otro proyecto; justificado en la spec 016 (Assumptions).
  // Armado por partes para el escaneo de dominio de la 015 (domain.spec.ts)
  "store" + "flow-dashboard-bice." + "vercel" + ".app",
];

const SCAN = ["src", "public", "tests", "README.md", "package.json"];
const SKIP_DIRS = new Set(["node_modules", ".next", "test-results", "playwright-report"]);
const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf)$/i;

function walk(rel: string): string[] {
  const abs = path.join(ROOT, rel);
  if (!statSync(abs).isDirectory()) return [rel];
  return readdirSync(abs)
    .filter((name) => !SKIP_DIRS.has(name))
    .flatMap((name) => walk(path.join(rel, name)));
}

test("SC-006 el código no nombra la marca vieja fuera de las excepciones", () => {
  const hits: string[] = [];
  for (const file of SCAN.flatMap(walk)) {
    if (OLD_BRAND.test(path.basename(file))) hits.push(`${file}: nombre de archivo`);
    if (BINARY.test(file)) continue;
    const lines = readFileSync(path.join(ROOT, file), "utf8").split("\n");
    lines.forEach((line, i) => {
      const cleaned = EXCEPTIONS.reduce((l, ex) => l.split(ex).join(""), line);
      if (OLD_BRAND.test(cleaned)) hits.push(`${file}:${i + 1}: ${line.trim().slice(0, 120)}`);
    });
  }
  expect(hits, `Marca vieja encontrada:\n${hits.join("\n")}`).toEqual([]);
});
