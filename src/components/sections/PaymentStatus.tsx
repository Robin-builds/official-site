import Link from "next/link";
import { cobro } from "@/content/cobro";
import { planes, plans } from "@/content/planes";
import type { Locale } from "@/content/types";
import { PageHeader } from "@/components/sections/PageHeader";
import { PaymentStatusRefresher } from "@/components/sections/PaymentStatusRefresher";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { billingConfigured, estadoIntento, type EstadoIntento } from "@/lib/billing";
import { pageHref } from "@/lib/i18n";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Estado del intento según la BD (nunca según la URL de retorno: Principio VIII). Sin `i` válido,
 * sin configuración o con la BD caída se muestra "no se realizó el cobro", que es lo único que se
 * puede afirmar sin datos.
 */
async function readState(intento: string | undefined): Promise<EstadoIntento> {
  if (!intento || !UUID.test(intento) || !billingConfigured()) return { estado: "SIN_COBRO" };
  try {
    return await estadoIntento(intento);
  } catch {
    return { estado: "SIN_COBRO" };
  }
}

/**
 * Página de retorno del checkout (spec 014, FR-009/FR-010): solo estado, plan, periodicidad,
 * próximo cobro y el correo enmascarado. Sin montos (Principio I).
 */
export async function PaymentStatus({ locale, intento }: { locale: Locale; intento?: string }) {
  const c = cobro[locale].payment;
  const p = planes[locale];
  const state = await readState(intento);
  const s = c.states[state.estado];

  const planName = state.plan ? plans.find((x) => x.id === state.plan!.toLowerCase())?.name : undefined;
  const period = state.periodicidad ? p.periods[state.periodicidad === "ANUAL" ? "annual" : "monthly"] : undefined;
  const next = state.proximo_cobro
    ? new Date(state.proximo_cobro).toLocaleDateString(locale === "es" ? "es-CL" : "en-US", {
        timeZone: "America/Santiago",
        dateStyle: "long",
      })
    : undefined;

  const rows: [string, string | undefined][] = [
    [c.labels.plan, planName],
    [c.labels.period, period],
    [c.labels.nextCharge, next],
    [c.labels.email, state.email_oculto],
  ];
  const shown = rows.filter((r): r is [string, string] => Boolean(r[1]));
  const selfHref = intento && UUID.test(intento) ? `?i=${intento}` : "?";

  return (
    <>
      <PageHeader title={s.title} subtitle={s.body} locale={locale} />
      <section className="bg-canvas py-section">
        <Container>
          <div className="max-w-2xl" data-payment-state={state.estado}>
            {shown.length > 0 && (
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-2xl border border-line bg-surface p-6">
                {shown.map(([label, value]) => (
                  <div key={label} className="contents">
                    <dt className="font-semibold text-fg">{label}</dt>
                    <dd className="text-fg-2">{value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {state.estado === "EN_PROCESO" && (
              <>
                <PaymentStatusRefresher later={c.later} />
                <p className="mt-2">
                  <Link href={selfHref} className="font-semibold text-link underline underline-offset-4">
                    {c.refresh}
                  </Link>
                </p>
              </>
            )}

            <div className="mt-8 flex flex-wrap gap-3">
              {state.estado === "SIN_COBRO" && (
                <Button href={pageHref("plans", locale)} locale={locale}>
                  {c.retry}
                </Button>
              )}
            </div>

            <p className="mt-8 text-fg-2">
              {c.help}{" "}
              <Link href={pageHref("contact", locale)} className="font-semibold text-link underline underline-offset-4">
                {c.contact}
              </Link>
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}
