import Script from "next/script";
import { planes } from "@/content/planes";
import { URLS } from "@/content/site";
import type { Locale } from "@/content/types";
import { PageHeader } from "@/components/sections/PageHeader";
import { PlansGrid } from "@/components/sections/PlansGrid";
import { Container } from "@/components/ui/Container";
import { billingConfigured } from "@/lib/billing";

/**
 * Planes (specs 009 y 013): encabezado sin CTA y el apartado de planes. El `id="planes"` es el
 * ancla de FR-020 de la 009 (`/planes#planes`). Desde la 013 los precios son finales: sin aviso
 * de precios provisorios ni bloque de prueba (FR-005, FR-016).
 */
export function PlansPage({ locale }: { locale: Locale }) {
  const c = planes[locale];

  // Sitio en Umami Cloud (variable de Vercel, no secreta). Sin ella no se carga el script: la
  // página y el formulario funcionan igual, solo no se cuentan clics (research R1).
  const umamiId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
  // Cobro en línea (spec 014): se decide al construir, con la página estática. Sin las variables de
  // Fintoc y Supabase, los botones pagos abren el formulario de intención como antes (FR-008).
  const billing = billingConfigured();

  return (
    <>
      {umamiId && (
        // Solo en Planes y con data-auto-track="false": no mide páginas ni nada automático; solo
        // los clics que PlansGrid envía con umami.track(). Sin cookies ni datos personales
        // (constitución 5.0.0, Principio IV). next/script reenvía los data-* al <script> final.
        <Script src={URLS.umamiScript} data-website-id={umamiId} data-auto-track="false" strategy="afterInteractive" />
      )}
      <PageHeader title={c.header.title} subtitle={c.header.subtitle} locale={locale} />
      <section id="planes" aria-label={c.header.title} className="scroll-mt-24 bg-canvas py-section">
        <Container>
          <PlansGrid locale={locale} billing={billing} />
        </Container>
      </section>
    </>
  );
}
