"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cobro } from "@/content/cobro";
import type { CheckoutField, CheckoutReason } from "@/content/cobro";
import { planes, plans } from "@/content/planes";
import type { Period } from "@/content/planes";
import type { Locale } from "@/content/types";
import { buttonClasses } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { CHECKOUT_MAX, validateCheckoutField } from "@/lib/billing-plans";
import { pageHref } from "@/lib/i18n";
import { priceLabel } from "@/lib/planes";
import type { PaidPlanId } from "@/lib/planes";
import { founderOffer } from "@/lib/pricing";
import { fillTemplate } from "@/lib/text";

/*
 * Ventana "Contratar <plan>" (spec 014, US1, FR-002). Mismo patrón que PlanIntentDialog: <dialog>
 * nativo con showModal() (Esc, foco atrapado, página inerte), errores con texto e ícono y región
 * viva. Pide correo de la cuenta, RUT y nombre (Fintoc los exige para suscripciones, research R4)
 * y envía a /api/checkout. Con éxito, el navegador va al checkout hospedado de Fintoc: aquí no se
 * escribe ningún dato de pago.
 */

type Status =
  | { kind: "errors"; count: number }
  | { kind: "sending" }
  | { kind: "rejected"; reason: CheckoutReason }
  | null;

const FIELDS: CheckoutField[] = ["email", "rut", "name"];
const fieldId = (f: CheckoutField) => `checkout-${f}`;
const inputClass =
  "mt-2 block min-h-11 w-full rounded-button border bg-surface-2 px-3 py-2 text-base text-fg transition-colors";
const INPUT_PROPS: Record<CheckoutField, React.InputHTMLAttributes<HTMLInputElement>> = {
  email: { type: "email", autoComplete: "email", maxLength: CHECKOUT_MAX.email },
  rut: { type: "text", autoComplete: "off", maxLength: 12, inputMode: "text" },
  name: { type: "text", autoComplete: "name", maxLength: CHECKOUT_MAX.name },
};

export function PlanCheckoutDialog({
  plan,
  period,
  locale,
  onClose,
  onFallback,
}: {
  plan: PaidPlanId;
  period: Period;
  locale: Locale;
  onClose: () => void;
  // Abre el formulario de intención cuando el cobro en línea no está disponible (FR-008)
  onFallback: () => void;
}) {
  const c = cobro[locale].dialog;
  const planInfo = plans.find((p) => p.id === plan);
  const planName = planInfo?.name ?? plan;
  // La oferta se muestra solo si la tarjeta la muestra (Principio I; research R11)
  const founder = planInfo ? founderOffer(planInfo, planes[locale]) : null;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [data, setData] = useState<Record<CheckoutField, string>>({ email: "", rut: "", name: "" });
  const [website, setWebsite] = useState(""); // trampa para bots, como en los otros formularios
  const [errors, setErrors] = useState<Partial<Record<CheckoutField, string>>>({});
  const [attempted, setAttempted] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const sending = status?.kind === "sending";

  useEffect(() => {
    const d = dialogRef.current;
    if (d && !d.open) d.showModal();
    document.getElementById(fieldId("email"))?.focus();
  }, []);

  const close = () => dialogRef.current?.close();

  function fieldErrors(next: typeof data) {
    const found: Partial<Record<CheckoutField, string>> = {};
    for (const f of FIELDS) {
      const e = validateCheckoutField(f, next[f]);
      if (e) found[f] = e;
    }
    return found;
  }

  function update(field: CheckoutField, value: string) {
    const next = { ...data, [field]: value };
    setData(next);
    if (attempted) {
      const found = fieldErrors(next);
      setErrors(found);
      if (status?.kind === "errors" && Object.keys(found).length === 0) setStatus(null);
    }
    if (status?.kind === "rejected") setStatus(null);
  }

  function showErrors(found: Partial<Record<CheckoutField, string>>) {
    const invalid = FIELDS.filter((f) => found[f]);
    setErrors(found);
    setStatus({ kind: "errors", count: invalid.length });
    if (invalid[0]) document.getElementById(fieldId(invalid[0]))?.focus();
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    setAttempted(true);
    const found = fieldErrors(data);
    if (Object.keys(found).length > 0) return showErrors(found);

    setStatus({ kind: "sending" });
    try {
      // Solo datos del cliente y la elección: el monto lo calcula el servidor (FR-003)
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, plan, period, ...data, website }),
      });
      const json: { ok: boolean; redirectUrl?: string; reason?: CheckoutReason; errors?: Record<string, string> } =
        await res.json().catch(() => ({ ok: false }));
      if (json.ok && json.redirectUrl) {
        // Al checkout hospedado de Fintoc; vuelve a la página de retorno del sitio
        window.location.assign(json.redirectUrl);
        return;
      }
      if (json.errors && FIELDS.some((f) => json.errors?.[f])) return showErrors(json.errors as Record<CheckoutField, string>);
      setStatus({ kind: "rejected", reason: json.reason ?? "UNAVAILABLE" });
    } catch {
      setStatus({ kind: "rejected", reason: "UNAVAILABLE" });
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="checkout-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-card border border-card-line bg-surface p-0 text-fg shadow-2xl backdrop:bg-black/60"
    >
      <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="checkout-title" className="text-xl font-bold tracking-tight text-fg sm:text-2xl">
              {fillTemplate(c.title, { plan: planName })}
            </h2>
            {/* Resumen (FR-002): plan, periodicidad, monto con IVA y frecuencia del cargo. Esta
                ventana vive en la página Planes, la única que puede mostrar montos (Principio I) */}
            <p className="mt-1 font-semibold text-fg">
              {planName} · {planes[locale].periods[period]} · {priceLabel(plan, period, locale)}
            </p>
            <p className="mt-1 text-fg-2">{c.summary.charge[period]}</p>
            {founder && plan === "standard" && <p className="mt-2 text-sm text-fg-2">{c.summary.founder}</p>}
          </div>
          <button type="button" onClick={close} className={buttonClasses("ghost", "sm", "shrink-0")}>
            {c.close}
          </button>
        </div>

        <form noValidate onSubmit={onSubmit} aria-busy={sending} className="mt-6">
          <p className="text-fg-2">{c.intro}</p>
          <div className="mt-5 flex flex-col gap-5">
            {FIELDS.map((field) => {
              const f = c.fields[field];
              const id = fieldId(field);
              const code = errors[field];
              const errorText = code ? (c.errors[field] as Record<string, string>)[code] : undefined;
              const describedBy =
                [f.hint ? `${id}-hint` : null, errorText ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
              return (
                <div key={field}>
                  <label htmlFor={id} className="block font-semibold text-fg">
                    {f.label}
                  </label>
                  {f.hint && (
                    <p id={`${id}-hint`} className="mt-1 text-sm text-fg-2">
                      {f.hint}
                    </p>
                  )}
                  <input
                    id={id}
                    value={data[field]}
                    onChange={(e) => update(field, e.target.value)}
                    aria-invalid={errorText ? true : undefined}
                    aria-describedby={describedBy}
                    aria-required
                    {...INPUT_PROPS[field]}
                    className={`${inputClass} ${errorText ? "border-danger" : "border-line"}`}
                  />
                  {errorText && (
                    <p id={`${id}-error`} className="mt-2 flex gap-2 text-sm font-medium text-danger">
                      <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
                      <span>{errorText}</span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>

          {/* Región viva: errores de campos o rechazo del servidor (FR-007, FR-008) */}
          <div role="status">
            {status?.kind === "errors" && (
              <p className="mt-5 font-medium text-danger">
                {fillTemplate(status.count === 1 ? c.errorSummary.one : c.errorSummary.other, { n: status.count })}
              </p>
            )}
            {status?.kind === "rejected" && (
              <div className="mt-5 flex gap-2 font-medium text-danger">
                <Icon name="alert" className="mt-1 size-4 shrink-0" />
                <div>
                  <p>{c.reasons[status.reason]}</p>
                  {status.reason === "UNAVAILABLE" ? (
                    <button type="button" onClick={onFallback} className="mt-2 font-semibold text-link underline underline-offset-4">
                      {c.fallback}
                    </button>
                  ) : (
                    <Link href={pageHref("contact", locale)} className="mt-2 inline-block font-semibold text-link underline underline-offset-4">
                      {cobro[locale].payment.contact}
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={sending}
            className={`${buttonClasses("primary", "lg", "mt-6 w-full")} disabled:cursor-wait disabled:opacity-70`}
          >
            {sending ? c.sending : c.submit}
          </button>
          <p className="mt-4 text-sm text-fg-2">{c.provider}</p>
        </form>
      </div>
    </dialog>
  );
}
