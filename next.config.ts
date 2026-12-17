import path from "node:path";
import type { NextConfig } from "next";
import { privacidad } from "./src/content/privacidad";
import { URLS, languages } from "./src/content/site";

const nextConfig: NextConfig = {
  // Solo pruebas e2e (spec 014, T054): un segundo build con variables de cobro de prueba vive en
  // .next-billing para no pisar el build normal. En Vercel no se define y queda .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  turbopack: {
    // Fija la raíz al proyecto: hay un package-lock.json suelto en una carpeta superior
    // que Next tomaría como raíz y genera un warning en el build.
    root: path.resolve(process.cwd()),
    // Tailwind v4 se procesa con su loader de Turbopack (configurado por create-next-app 16)
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    // 404 bilingüe para URLs que no calzan con ninguna ruta: con un layout raíz por idioma
    // no hay layout común para componerla (research R12). Único flag experimental permitido
    // por la constitución 3.0.1.
    globalNotFound: true,
  },
  /*
   * Direcciones que no deben existir en el sitio publicado se mandan ANTES de buscar archivos
   * a una ruta inexistente, así responden la 404 global (con marca y tema, también sin JS) y
   * no dejan ver su contenido ni su metadata:
   * - Inglés sin publicar (FR-031): toda /en/... mientras `languages.en.published` sea false.
   *   El layout (en) además llama a notFound() como segunda barrera.
   * - Privacidad sin texto del owner en ese idioma (FR-019, research R11).
   *
   * Después, el panel web (spec 016): /dashboard y lo que cuelga de /dashboard/ y /dashboard-static/
   * se reenvían al dashboard sin cambiar la dirección visible. Lo autoriza la constitución 7.1.0
   * (Principio IV) y es una lista cerrada (FR-003): otra ruta exige una spec. Next compara sin
   * distinguir mayúsculas (/Dashboard también se reenvía, research R3) y responde /dashboard/ con un
   * 308 a /dashboard antes de reenviar (research R4).
   */
  async rewrites() {
    const hidden = "/_no-publicado";
    const sources: string[] = [];
    if (!languages.en.published) sources.push("/en", "/en/:path*");
    if (privacidad.es.text === null) sources.push("/privacidad", "/privacidad/:path*");
    if (languages.en.published && privacidad.en.text === null) sources.push("/en/privacy", "/en/privacy/:path*");
    const dashboard = URLS.dashboardOrigin;
    const panel = [
      { source: "/dashboard", destination: `${dashboard}/dashboard` },
      { source: "/dashboard/:path+", destination: `${dashboard}/dashboard/:path+` },
      { source: "/dashboard-static/:path+", destination: `${dashboard}/dashboard-static/:path+` },
    ];
    return { beforeFiles: [...sources.map((source) => ({ source, destination: hidden })), ...panel] };
  },
};

export default nextConfig;
