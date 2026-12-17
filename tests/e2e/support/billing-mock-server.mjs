/**
 * Simulador local de Fintoc y de las RPC de billing de Supabase (spec 014, T054). Solo pruebas e2e:
 * el build de prueba apunta FINTOC_API_BASE y SUPABASE_URL aquí, así ninguna prueba toca la red.
 * Sin dependencias: Node puro. Datos fijos en billing-fixtures.json (los mismos que leen los tests).
 *
 *   POST /v2/checkout_sessions            → sesión de checkout (500 para el correo fintocCae)
 *                                           (409 si customer_data trae el RUT de rutExistente)
 *   GET  /v2/customers?tax_id=…           → [cliente] para rutExistente, [] para otros
 *   POST /v2/subscriptions/:id/cancel     → 200
 *   POST /rest/v1/rpc/billing_*           → respuestas fijas por intento y por correo
 *   GET  /__log  ·  POST /__reset         → lo que recibió el simulador, para verificar (FR-003)
 *   POST /__estado {id, estado}           → fija lo que devuelve billing_estado_intento para ese id
 *   *    /dashboard[/…], /dashboard-static[/…] → dashboard simulado (spec 016, research R6): eco JSON de
 *                                           método, ruta, query, cuerpo y cookie; queda en log.dashboard
 */
import { createServer } from "node:http";
import { readFileSync } from "node:fs";

const fx = JSON.parse(readFileSync(new URL("./billing-fixtures.json", import.meta.url), "utf8"));
const port = Number(process.env.MOCK_PORT || fx.ports.mock);
let log = { checkouts: [], rpc: [], cancels: [], customers: [], dashboard: [] };
let seq = 0;
// RUT sin puntos ni guion, como lo compara Fintoc
const rutKey = (v) => String(v ?? "").replace(/[.\-\s]/g, "").toUpperCase();
// Estados fijados por las pruebas (POST /__estado), por id de intento: SC-006 cambia uno en vivo
const overrides = new Map();

const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(body === undefined ? "" : JSON.stringify(body));
};

function rpc(fn, args) {
  switch (fn) {
    case "billing_crear_intento": {
      const email = String(args?.p?.email ?? "");
      if (email === fx.emails.yaSuscrito) return { ok: false, motivo: "YA_SUSCRITO" };
      if (email === fx.emails.pagoManual) return { ok: false, motivo: "PAGO_MANUAL_VIGENTE" };
      seq += 1;
      return { ok: true, intento_id: `00000000-0000-4000-8000-${String(seq).padStart(12, "0")}` };
    }
    case "billing_adjuntar_checkout":
    case "billing_descartar_intento":
      return undefined;
    case "billing_estado_intento": {
      if (overrides.has(args?.p_intento)) return overrides.get(args?.p_intento);
      const found = Object.values(fx.intentos).find((x) => x.id === args?.p_intento);
      return found ? found.estado : { estado: "SIN_COBRO" };
    }
    case "billing_procesar_evento":
      return { correos: [], cancelar_en_fintoc: null };
    default:
      return null;
  }
}

createServer((req, res) => {
  let raw = "";
  req.on("data", (c) => (raw += c));
  req.on("end", () => {
    const url = new URL(req.url ?? "/", `http://localhost:${port}`);
    // Dashboard simulado (spec 016): va primero y acepta cualquier método. El build :3101 reenvía aquí
    // /dashboard/* y /dashboard-static/*; SC-002 compara el eco con lo enviado y SC-003 que no llegue nada más.
    const p = url.pathname;
    const isDashboard =
      p === "/dashboard" || p.startsWith("/dashboard/") || p === "/dashboard-static" || p.startsWith("/dashboard-static/");
    if (isDashboard) {
      const echo = { method: req.method, path: p, query: url.search, body: raw, cookie: req.headers.cookie ?? "" };
      log.dashboard.push(echo);
      return send(res, 200, { dashboard: true, ...echo });
    }

    let body = null;
    try {
      body = raw ? JSON.parse(raw) : null;
    } catch {}

    if (req.method === "GET" && url.pathname === "/__health") return send(res, 200, { ok: true });
    if (req.method === "GET" && url.pathname === "/__log") return send(res, 200, log);
    if (req.method === "POST" && url.pathname === "/__reset") {
      log = { checkouts: [], rpc: [], cancels: [], customers: [], dashboard: [] };
      return send(res, 200, { ok: true });
    }

    if (req.method === "POST" && url.pathname === "/__estado") {
      overrides.set(body?.id, body?.estado);
      return send(res, 200, { ok: true });
    }

    if (req.method === "POST" && url.pathname === "/v2/checkout_sessions") {
      if (req.headers.authorization !== fx.env.FINTOC_SECRET_KEY) return send(res, 401, { error: { code: "invalid_api_key" } });
      log.checkouts.push(body);
      if (body?.customer_data?.email === fx.emails.fintocCae) return send(res, 500, { error: { code: "internal" } });
      // Como Fintoc: un RUT que ya tiene cliente choca con customer_data (409)
      if (rutKey(body?.customer_data?.tax_id?.value) === rutKey(fx.rutExistente.rut)) {
        return send(res, 409, { error: { code: "conflicted_request" } });
      }
      const id = `cs_e2e_${log.checkouts.length}`;
      const customer = typeof body?.customer === "string" ? body.customer : `cus_e2e_${log.checkouts.length}`;
      return send(res, 200, { id, redirect_url: `http://localhost:${port}/pagar/${id}`, customer: { id: customer } });
    }
    if (req.method === "GET" && url.pathname === "/v2/customers") {
      if (req.headers.authorization !== fx.env.FINTOC_SECRET_KEY) return send(res, 401, { error: { code: "invalid_api_key" } });
      log.customers.push(Object.fromEntries(url.searchParams));
      const hit = rutKey(url.searchParams.get("tax_id")) === rutKey(fx.rutExistente.rut);
      return send(res, 200, hit ? [{ id: fx.rutExistente.customerId, object: "customer" }] : []);
    }
    const cancel = url.pathname.match(/^\/v2\/subscriptions\/([^/]+)\/cancel$/);
    if (req.method === "POST" && cancel) {
      log.cancels.push(cancel[1]);
      return send(res, 200, { id: cancel[1], status: "canceled" });
    }
    if (req.method === "GET" && url.pathname.startsWith("/pagar/")) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end("<!doctype html><title>Fintoc simulado</title><h1>Fintoc simulado</h1>");
    }

    const fn = url.pathname.match(/^\/rest\/v1\/rpc\/([a-z_]+)$/);
    if (req.method === "POST" && fn) {
      if (req.headers.apikey !== fx.env.SUPABASE_SERVICE_ROLE_KEY) return send(res, 401, { message: "bad key" });
      log.rpc.push({ fn: fn[1], args: body });
      const out = rpc(fn[1], body);
      return out === undefined ? send(res, 204) : send(res, 200, out);
    }
    send(res, 404, { error: "not found" });
  });
}).listen(port, () => console.log(`[billing-mock] escuchando en :${port}`));
