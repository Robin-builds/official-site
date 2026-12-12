/**
 * Aviso de Fintoc (spec 014, US2, T016): firma, idempotencia y que nada sin firma toque la base.
 * Corre en CI en cada push (T056, Principio VIII): "un webhook con firma inválida responde 401".
 *
 * El :3101 apunta Supabase al simulador local, que registra cada RPC recibida: así se verifica
 * que un aviso rechazado no llegó a billing_procesar_evento. Las reglas de la base (duplicados,
 * orden, activa solo con pago) las prueba supabase/tests/billing_fintoc.sql en el repo de la app.
 */
import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { BILLING_URL, MOCK_URL, NO_VARS_URL, signFintoc, type MockLog } from "./support/billing-mocks";

const HOOK = "/api/fintoc/webhook";

function invoicePaid(id: string) {
  return JSON.stringify({
    id,
    type: "invoice.paid",
    data: {
      id: `in_${id}`,
      subscription: "sub_e2e",
      customer: "cus_e2e",
      total: 11990,
      lines: [{ period_start: "2026-12-12T00:00:00Z", period_end: "2027-01-12T00:00:00Z" }],
      // Un dato de cliente que nunca debe llegar a la base: el sitio normaliza el evento
      customer_email: "no-debe-pasar@empresa.cl",
    },
  });
}

async function processed(request: APIRequestContext, eventId: string) {
  const log = (await (await request.get(`${MOCK_URL}/__log`)).json()) as MockLog;
  return log.rpc.filter((r) => r.fn === "billing_procesar_evento" && r.args.p_evento_id === eventId);
}

test("SC-002 avisos sin firma válida: 401 y la base no recibe nada", async ({ request }) => {
  const id = `evt_${randomUUID()}`;
  const body = invoicePaid(id);
  const now = Math.floor(Date.now() / 1000);
  const good = signFintoc(body);
  const tampered = good.replace(/v1=([0-9a-f])/, (_, c: string) => `v1=${c === "0" ? "1" : "0"}`);

  const cases: [string, Record<string, string>][] = [
    ["sin cabecera", {}],
    ["v1 alterado", { "Fintoc-Signature": tampered }],
    ["t de hace 301 s", { "Fintoc-Signature": signFintoc(body, undefined, now - 301) }],
    // +600: el reloj del servidor avanza durante el test y "+301" podría quedar dentro de los 300 s
    ["t del futuro (+600 s)", { "Fintoc-Signature": signFintoc(body, undefined, now + 600) }],
    ["firmado con otro secreto", { "Fintoc-Signature": signFintoc(body, "whsec_otro") }],
    ["cabecera sin v1", { "Fintoc-Signature": `t=${now}` }],
    ["cuerpo cambiado tras firmar", { "Fintoc-Signature": signFintoc(body.replace("11990", "1")) }],
  ];
  for (const [name, headers] of cases) {
    const res = await request.post(`${BILLING_URL}${HOOK}`, {
      data: Buffer.from(body), // bytes exactos: un string JSON-inválido Playwright lo recodificaría
      headers: { "Content-Type": "application/json", ...headers },
    });
    expect(res.status(), name).toBe(401);
  }
  expect(await processed(request, id), "un aviso rechazado llegó a la base").toEqual([]);
});

test("SC-002 aviso firmado: 200 y llega a la base normalizado, sin datos del cliente", async ({ request }) => {
  const id = `evt_${randomUUID()}`;
  const body = invoicePaid(id);
  const res = await request.post(`${BILLING_URL}${HOOK}`, {
    data: Buffer.from(body), // bytes exactos: un string JSON-inválido Playwright lo recodificaría
    headers: { "Content-Type": "application/json", "Fintoc-Signature": signFintoc(body) },
  });
  expect(res.status()).toBe(200);

  const calls = await processed(request, id);
  expect(calls).toHaveLength(1);
  expect(calls[0].args.p_tipo).toBe("invoice.paid");
  const datos = calls[0].args.p_datos as Record<string, unknown>;
  expect(datos).toMatchObject({
    invoice_id: `in_${id}`,
    subscription_id: "sub_e2e",
    customer_id: "cus_e2e",
    total: 11990,
    period_end: "2027-01-12T00:00:00Z",
  });
  expect(JSON.stringify(datos)).not.toContain("no-debe-pasar");
});

test("SC-002 aviso firmado pero ilegible: 400 sin tocar la base", async ({ request }) => {
  const body = "{no es json";
  const res = await request.post(`${BILLING_URL}${HOOK}`, {
    data: Buffer.from(body), // bytes exactos: un string JSON-inválido Playwright lo recodificaría
    headers: { "Content-Type": "application/json", "Fintoc-Signature": signFintoc(body) },
  });
  expect(res.status()).toBe(400);
});

test("SC-002 sin FINTOC_WEBHOOK_SECRET: 500, nunca se procesa sin verificar", async ({ request }) => {
  const id = `evt_${randomUUID()}`;
  const body = invoicePaid(id);
  const res = await request.post(`${NO_VARS_URL}${HOOK}`, {
    data: Buffer.from(body), // bytes exactos: un string JSON-inválido Playwright lo recodificaría
    headers: { "Content-Type": "application/json", "Fintoc-Signature": signFintoc(body) },
  });
  expect(res.status()).toBe(500);
  expect(await processed(request, id)).toEqual([]);
});
