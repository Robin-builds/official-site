import { plans } from "@/content/planes";
import type { Period, Plan, PlansContent, PlanText } from "@/content/planes";
import { Icon } from "@/components/ui/Icon";
import { fillTemplate } from "@/lib/text";
import { formatCLP, founderOffer, priceFor } from "@/lib/pricing";

/*
 * Tarjeta de un plan (specs 009 y 013). Sin estado: la periodicidad y el botón llegan de
 * PlansGrid. Todo texto sale de src/content/planes.ts. La oferta Fundador se lee solo con
 * founderOffer() (spec 013, FR-011): apagar la bandera del plan quita la insignia y la línea.
 */
export function PlanCard({
  plan,
  text,
  content,
  period,
  cta,
}: {
  plan: Plan;
  text: PlanText;
  content: PlansContent;
  period: Period;
  cta: React.ReactNode;
}) {
  const paid = plan.monthlyPrice > 0;
  const price = formatCLP(priceFor(plan.monthlyPrice, period));
  const founder = founderOffer(plan, content);
  const warehouses =
    plan.warehouses === "unlimited"
      ? content.warehouses.unlimited
      : fillTemplate(plan.warehouses === 1 ? content.warehouses.one : content.warehouses.upTo, {
          n: plan.warehouses,
        });
  const baseName = plans.find((p) => p.id === plan.includesFrom)?.name;
  const titleId = `plan-${plan.id}-title`;

  return (
    <article
      aria-labelledby={titleId}
      // El recomendado lleva borde de acento y se separa del fondo (FR-003); el resto, borde normal
      className={`flex min-w-0 flex-col rounded-card border bg-surface-2 p-6 sm:p-8 ${
        plan.recommended ? "border-2 border-primary shadow-lg" : "border-card-line"
      }`}
    >
      {/* Insignias en el flujo, no `absolute` (spec 013, R3): el margen negativo las monta sobre el
          borde como antes, pero si a 360 px no caben en una línea pasan a dos y empujan el nombre
          hacia abajo en vez de taparlo. Sin ninguna insignia no se renderiza y no deja hueco. */}
      {(plan.recommended || founder) && (
        <div className="-mt-10 mb-4 flex flex-wrap gap-2 sm:-mt-12">
          {plan.recommended && (
            <p className="rounded-full bg-primary px-3 py-1 text-sm font-semibold text-on-primary">
              {content.recommended}
            </p>
          )}
          {founder && (
            // text-accent-text y no text-accent: el naranja de marca no llega a AA sobre fondo
            // claro; --accent-text sí, en los dos temas
            <p className="rounded-full border-2 border-accent bg-surface-2 px-3 py-1 text-sm font-semibold text-accent-text">
              {founder.badge}
            </p>
          )}
        </div>
      )}

      <h2 id={titleId} className="text-2xl font-bold tracking-tight text-fg">
        {plan.name}
      </h2>
      <p className="mt-2 text-fg-2">{text.tagline}</p>

      {/* Precio: los pagos con unidad e impuesto ("IVA incluido"); Free con "Gratis para siempre" (R4) */}
      <div className="mt-6">
        <p className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-4xl font-extrabold tracking-tight whitespace-nowrap text-fg">{price}</span>
          {paid && (
            <span className="font-medium whitespace-nowrap text-fg-2">
              {period === "annual" ? content.price.perYear : content.price.perMonth} {content.price.tax}
            </span>
          )}
        </p>
        {!paid && <p className="mt-1 font-semibold text-fg">{content.price.freeForever}</p>}
      </div>

      {/* Línea Fundador junto al precio, destacada con fondo, borde y peso (spec 013, FR-010) */}
      {founder && (
        <p className="mt-3 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-sm font-semibold text-fg transition-colors duration-200 hover:border-accent hover:bg-accent/20">
          {founder.line}
        </p>
      )}

      {/* Límite principal, en bodegas (FR-004) */}
      <p className="mt-5 flex items-center gap-2 font-semibold text-fg">
        <Icon name="warehouse" className="size-5 shrink-0 text-primary" />
        <span>{warehouses}</span>
      </p>

      <div className="mt-5 flex-1 border-t border-line pt-5">
        {/* "Todo lo de …" encabeza la lista y no es un ítem: lo que se hereda se lee de un
            vistazo, con más peso que los ítems (spec 013, FR-015) */}
        {baseName && (
          <p className="mb-3 font-semibold text-fg">{fillTemplate(content.includesFrom, { plan: baseName })}</p>
        )}
        <ul className="space-y-3">
          {text.items.map((item) => (
            <li key={item.text} className="flex gap-2.5 text-fg-2">
              <Icon name="check" className="mt-0.5 size-5 shrink-0 text-primary" />
              <span>
                {item.text}
                {/* "Próximamente" en texto, no solo con color (Principio I, FR-010) */}
                {item.soon && (
                  <span className="ml-2 inline-block rounded-full border border-line px-2 py-0.5 text-xs font-semibold text-fg">
                    {content.soon}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8">{cta}</div>
    </article>
  );
}
