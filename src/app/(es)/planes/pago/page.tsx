import { PaymentStatus } from "@/components/sections/PaymentStatus";
import { cobro } from "@/content/cobro";
import { paymentReturnMetadata } from "@/lib/metadata";

// Página dinámica: lee el estado del intento en cada visita (excepción del Principio VI, plan 014).
export const metadata = paymentReturnMetadata("es", cobro.es.payment.metaTitle, cobro.es.payment.metaDescription);

export default async function Page({ searchParams }: { searchParams: Promise<{ i?: string | string[] }> }) {
  const { i } = await searchParams;
  return <PaymentStatus locale="es" intento={typeof i === "string" ? i : undefined} />;
}
