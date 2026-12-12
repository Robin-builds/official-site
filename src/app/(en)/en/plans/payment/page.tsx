import { PaymentStatus } from "@/components/sections/PaymentStatus";
import { cobro } from "@/content/cobro";
import { paymentReturnMetadata } from "@/lib/metadata";

// Página dinámica: lee el estado del intento en cada visita (excepción del Principio VI, plan 014).
export const metadata = paymentReturnMetadata("en", cobro.en.payment.metaTitle, cobro.en.payment.metaDescription);

export default async function Page({ searchParams }: { searchParams: Promise<{ i?: string | string[] }> }) {
  const { i } = await searchParams;
  return <PaymentStatus locale="en" intento={typeof i === "string" ? i : undefined} />;
}
