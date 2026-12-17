import { defineConfig, devices } from "@playwright/test";
import { BILLING_ENV, BILLING_FX, BILLING_URL, DASHBOARD_OFF_URL, MOCK_URL, NO_VARS_URL } from "./tests/e2e/support/billing-mocks";

/**
 * Suite e2e de la spec 010 (research R8, contracts/verification.md).
 * Mide el build de producción (`next build && next start`) en un puerto propio (3100), para no
 * chocar con `next dev` en el 3000 ni medir el sitio de desarrollo, que difiere en estilos y JS.
 * Solo Chromium: los criterios son geométricos y de estilos computados, no de compatibilidad.
 */
export default defineConfig({
  testDir: "tests/e2e",
  // Los tests miden layout; en paralelo comparten la misma instancia de `next start`, que aguanta bien
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:3100",
    // Sin animaciones al medir (contrato "Reglas"); el test del carrusel lo reactiva con test.use
    reducedMotion: "reduce",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    // Build normal, sin variables de cobro. E2E_ONLY=billing lo omite (CI del webhook, T056).
    ...(process.env.E2E_ONLY === "billing"
      ? []
      : [
          {
            command: "npm run build && npm run start -- -p 3100",
            url: "http://localhost:3100",
            // Panel reenviado a un puerto donde nada escucha: dashboard apagado para SC-006 (spec 016) y
            // la suite nunca toca el panel de producción (research R6)
            env: { E2E_DASHBOARD_ORIGIN: DASHBOARD_OFF_URL },
            // En local reutiliza un servidor ya levantado en :3100; en CI siempre uno nuevo
            reuseExistingServer: !process.env.CI,
            // El build de Next tarda; 3 minutos de margen
            timeout: 180_000,
          },
        ]),
    // Cobro (spec 014, T054): simulador de Fintoc y Supabase, sin red real
    {
      command: "node tests/e2e/support/billing-mock-server.mjs",
      url: `${MOCK_URL}/__health`,
      reuseExistingServer: !process.env.CI,
      timeout: 15_000,
    },
    // Segundo build en .next-billing con claves de prueba que apuntan al simulador
    {
      command: `npx next build && npx next start -p ${BILLING_FX.ports.billing}`,
      url: BILLING_URL,
      env: BILLING_ENV,
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
    },
    // El mismo build, sin claves al ejecutar: /api/checkout 503 y el webhook 500
    {
      command: `npx next start -p ${BILLING_FX.ports.noVars}`,
      url: NO_VARS_URL,
      env: {
        NEXT_DIST_DIR: ".next-billing",
        FINTOC_SECRET_KEY: "",
        FINTOC_WEBHOOK_SECRET: "",
        SUPABASE_URL: "",
        SUPABASE_SERVICE_ROLE_KEY: "",
      },
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  ],
});
