/**
 * Apoyo de las pruebas de cobro (spec 014, T054): direcciones de los servidores de prueba, datos
 * fijos del simulador y la firma de avisos al estilo Fintoc. Ningún valor es real.
 *
 *   :3100  build normal, sin variables de cobro (el de siempre)
 *   :3101  build `.next-billing` con claves de prueba que apuntan al simulador
 *   :3102  el mismo build `.next-billing`, sin claves al ejecutar (503 / 500)
 *   :3199  simulador de Fintoc y de las RPC de Supabase (billing-mock-server.mjs)
 */
import { createHmac } from "node:crypto";
import fx from "./billing-fixtures.json";

export const BILLING_FX = fx;
export const BILLING_URL = `http://localhost:${fx.ports.billing}`;
export const NO_VARS_URL = `http://localhost:${fx.ports.noVars}`;
export const MOCK_URL = `http://localhost:${fx.ports.mock}`;
export const WEBHOOK_SECRET = fx.env.FINTOC_WEBHOOK_SECRET;

/** Variables del build de cobro de prueba (playwright.config.ts). */
export const BILLING_ENV: Record<string, string> = {
  ...fx.env,
  SUPABASE_URL: MOCK_URL,
  FINTOC_API_BASE: `${MOCK_URL}/v2`,
  NEXT_PUBLIC_BILLING_TEST_DISABLE: fx.testDisable,
  NEXT_DIST_DIR: ".next-billing",
};

/** Cabecera `Fintoc-Signature: t=…,v1=…` (HMAC-SHA256 de "t.cuerpo", research R5). */
export function signFintoc(body: string, secret = WEBHOOK_SECRET, t = Math.floor(Date.now() / 1000)): string {
  const v1 = createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
  return `t=${t},v1=${v1}`;
}

export type MockLog = {
  checkouts: Record<string, unknown>[];
  rpc: { fn: string; args: Record<string, unknown> }[];
  cancels: string[];
  customers: Record<string, string>[];
};
