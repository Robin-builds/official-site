/**
 * Contratación (spec 014, US1, T023): la ruta /api/checkout valida, calcula el monto en el servidor
 * y crea la sesión en Fintoc. Fintoc y Supabase son el simulador local (:3199): sin red real.
 */
import { randomUUID } from "node:crypto";
import { readdirSync } from "node:fs";
import path from "node:path";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { cobro } from "@/content/cobro";
import { planes, plans } from "@/content/planes";
import { fillTemplate } from "@/lib/text";
import { chargeFor } from "@/lib/billing-plans";
import { BILLING_FX, BILLING_URL, MOCK_URL, NO_VARS_URL, type MockLog } from "./support/billing-mocks";
import { gotoReady } from "./fixtures";

const RUT = "12.345.678-5";
const valid = (email: string, extra: Record<string, unknown> = {}) => ({
  plan: "standard",
  period: "monthly",
  email,
  rut: RUT,
  name: "Comercial Prueba SpA",
  locale: "es",
  ...extra,
});
const uniqueEmail = () => `qa-${randomUUID().slice(0, 8)}@empresa.cl`;

async function mockLog(request: APIRequestContext) {
  return (await (await request.get(`${MOCK_URL}/__log`)).json()) as MockLog;
}

test("datos inválidos → 400 con el campo en errors (FR-002)", async ({ request }) => {
  const cases: [Record<string, unknown>, string, string][] = [
    [{ rut: "12.345.678-9" }, "rut", "rut"],
    [{ rut: "" }, "rut", "required"],
    [{ email: "no-es-correo" }, "email", "email"],
    [{ name: "" }, "name", "required"],
    [{ name: "x".repeat(101) }, "name", "long"],
  ];
  for (const [change, field, code] of cases) {
    const res = await request.post(`${BILLING_URL}/api/checkout`, { data: valid(uniqueEmail(), change) });
    expect(res.status(), JSON.stringify(change)).toBe(400);
    expect((await res.json()).errors?.[field], JSON.stringify(change)).toBe(code);
  }
});

test("SC-005 Free, combinaciones sin cobro activo y planes inexistentes no inician cobro", async ({ request }) => {
  // Contenido: solo Standard y Premium tienen marca de cobro
  expect(plans.filter((p) => p.billing).map((p) => p.id)).toEqual(["standard", "premium"]);
  expect(plans.find((p) => p.id === "free")?.billing).toBeUndefined();

  // Servidor: Premium anual está apagado en este build (NEXT_PUBLIC_BILLING_TEST_DISABLE)
  const [disabledPlan, disabledPeriod] = BILLING_FX.testDisable.split(":");
  const before = (await mockLog(request)).checkouts.length;
  for (const change of [
    { plan: "free" },
    { plan: disabledPlan, period: disabledPeriod },
    { plan: "enterprise" },
    { period: "weekly" },
  ]) {
    const res = await request.post(`${BILLING_URL}/api/checkout`, { data: valid(uniqueEmail(), change) });
    expect(res.status(), JSON.stringify(change)).toBe(400);
    expect((await res.json()).errors?.plan, JSON.stringify(change)).toBe("invalid");
  }
  const after = await mockLog(request);
  expect(after.checkouts.slice(before).filter((c) => JSON.stringify(c).includes("enterprise"))).toEqual([]);
});

test("el monto lo calcula el servidor: lo que mande el navegador no cambia el cobro (FR-003)", async ({ request }) => {
  for (const [plan, period] of [
    ["standard", "monthly"],
    ["standard", "annual"],
    ["premium", "monthly"],
  ] as const) {
    const email = uniqueEmail();
    const res = await request.post(`${BILLING_URL}/api/checkout`, {
      data: valid(email, { plan, period, amount: 1, price: 1, monto: 1, founder: true }),
    });
    expect(res.status(), `${plan}/${period}`).toBe(200);
    expect((await res.json()).redirectUrl).toMatch(new RegExp(`^${MOCK_URL}/pagar/`));

    const log = await mockLog(request);
    const session = log.checkouts.find(
      (c) => (c.customer_data as { email?: string } | undefined)?.email === email,
    ) as { amount: number; line_items: { price_data: { unit_amount: number } }[]; customer_data: { tax_id: { value: string } } };
    const expected = chargeFor(plan, period).amount;
    expect(session.amount).toBe(expected);
    expect(session.line_items[0].price_data.unit_amount).toBe(expected);
    // El RUT va a Fintoc; a la base no (FR-017)
    expect(session.customer_data.tax_id.value).toBeTruthy();

    const intento = log.rpc.find(
      (r) => r.fn === "billing_crear_intento" && (r.args.p as { email?: string }).email === email,
    );
    expect((intento?.args.p as { monto: number }).monto).toBe(expected);
    const toDb = JSON.stringify(log.rpc.filter((r) => JSON.stringify(r.args).includes(email)));
    expect(toDb).not.toContain(RUT.replace(/\./g, ""));
    expect(toDb).not.toContain("12.345.678");
    expect(toDb).not.toContain("Comercial Prueba");
  }
});

test("correo ya suscrito o con pago manual vigente → 409 con el motivo (FR-019)", async ({ request }) => {
  for (const [email, reason] of [
    [BILLING_FX.emails.yaSuscrito, "ALREADY_SUBSCRIBED"],
    [BILLING_FX.emails.pagoManual, "MANUAL_PAYMENT_ACTIVE"],
  ]) {
    const res = await request.post(`${BILLING_URL}/api/checkout`, { data: valid(email) });
    expect(res.status(), email).toBe(409);
    expect((await res.json()).reason).toBe(reason);
  }
});

test("si Fintoc falla: 503 y el intento se descarta, sin guardar el correo (Principio IV)", async ({ request }) => {
  const res = await request.post(`${BILLING_URL}/api/checkout`, { data: valid(BILLING_FX.emails.fintocCae) });
  expect(res.status()).toBe(503);
  expect((await res.json()).reason).toBe("UNAVAILABLE");
  const log = await mockLog(request);
  expect(log.rpc.some((r) => r.fn === "billing_descartar_intento")).toBe(true);
});

test("RUT que ya es cliente de Fintoc: se reutiliza ese cliente y el pago se crea (FR-029)", async ({ request }) => {
  const email = uniqueEmail();
  const { rut, customerId } = BILLING_FX.rutExistente;
  const res = await request.post(`${BILLING_URL}/api/checkout`, { data: valid(email, { rut }) });
  expect(res.status()).toBe(200);
  expect((await res.json()).redirectUrl).toMatch(new RegExp(`^${MOCK_URL}/pagar/`));

  const log = await mockLog(request);
  // La ruta normaliza el RUT (sin puntos); Fintoc acepta ambos formatos
  expect(log.customers.at(-1)).toMatchObject({ tax_id: rut.replace(/\./g, ""), tax_id_type: "cl_rut" });
  // Segundo intento: con el cliente existente y sin customer_data (Fintoc no acepta ambos)
  const retry = log.checkouts.at(-1) as { customer?: string; customer_data?: unknown };
  expect(retry.customer).toBe(customerId);
  expect(retry.customer_data).toBeUndefined();
  // El customer que se adjunta al intento es el existente
  const adjunto = log.rpc.filter((r) => r.fn === "billing_adjuntar_checkout").at(-1);
  expect(JSON.stringify(adjunto?.args)).toContain(customerId);
});

test("sin variables de cobro → 503 UNAVAILABLE (FR-008)", async ({ request }) => {
  const res = await request.post(`${NO_VARS_URL}/api/checkout`, { data: valid(uniqueEmail()) });
  expect(res.status()).toBe(503);
  expect((await res.json()).reason).toBe("UNAVAILABLE");
});

test("trampa para bots llena → 503 sin cobro", async ({ request }) => {
  const res = await request.post(`${BILLING_URL}/api/checkout`, { data: valid(uniqueEmail(), { website: "http://spam" }) });
  expect(res.status()).toBe(503);
});

test("Standard mensual: el botón abre Contratar y lleva al pago de Fintoc (US1)", async ({ page }) => {
  const c = cobro.es.dialog;
  await gotoReady(page, `${BILLING_URL}/planes`);
  await expect(page.locator('#planes input[name="plan-period"]').first()).toBeEnabled();
  await page.getByRole("button", { name: fillTemplate(planes.es.cta.paid, { plan: "Standard" }), exact: true }).click();

  const dialog = page.getByRole("dialog", { name: fillTemplate(c.title, { plan: "Standard" }) });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("$11.990/mes IVA incluido");

  // Enviar vacío muestra los errores sin llamar al servidor
  await dialog.getByRole("button", { name: c.submit, exact: true }).click();
  await expect(dialog.getByText(c.errors.email.required)).toBeVisible();

  await dialog.getByLabel(c.fields.email.label, { exact: true }).fill(uniqueEmail());
  await dialog.getByLabel(c.fields.rut.label, { exact: true }).fill(RUT);
  await dialog.getByLabel(c.fields.name.label, { exact: true }).fill("Comercial Prueba SpA");
  await dialog.getByRole("button", { name: c.submit, exact: true }).click();
  await page.waitForURL(new RegExp(`^${MOCK_URL}/pagar/`));
});

test("el sitio tiene solo las rutas de servidor que permite la constitución (Principio IV)", () => {
  const api = path.join(process.cwd(), "src", "app", "api");
  expect(readdirSync(api).sort()).toEqual(["checkout", "contact", "fintoc", "plan-intent"]);
  expect(readdirSync(path.join(api, "fintoc"))).toEqual(["webhook"]);
});
