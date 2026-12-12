import { ui } from "@/content/site";
import { BrandIcon } from "./BrandIcon";

type LogoProps = {
  size?: "header" | "footer";
};

/**
 * Logo de marca: ícono de la app sobre su tile oscuro (#0D1519, en ambos temas, como en el
 * teléfono) + wordmark "ALMA"/"CEO" en texto real.
 * El wordmark visible es aria-hidden y se anuncia "Almaceo" para que el lector no deletree.
 * "CEO" es naranja de marca en oscuro y naranjo oscuro en claro (--wordmark-ceo), igual que "ALMA"
 * pasa a tinta: el naranja de marca no alcanza 3:1 sobre los fondos claros.
 */
export function Logo({ size = "header" }: LogoProps) {
  // El wordmark es igual en ambos idiomas
  const { first, second, accessibleName } = ui.es.brand.wordmark;

  // Header: ícono 32/36px y texto 20/24px (móvil / ≥640px), según FR-003
  const tile = size === "header" ? "size-8 sm:size-9" : "size-8";
  // Bajo 400 px el encabezado no alcanza para marca + CTA + menú: queda solo el ícono de la app
  // (el nombre accesible "Almaceo" sigue presente)
  const text = size === "header" ? "hidden min-[400px]:inline text-xl sm:text-2xl" : "text-xl";

  return (
    <span className="inline-flex items-center gap-2.5">
      {/* Radio ≈22% imita la máscara del ícono adaptativo de Android */}
      <span className={`grid shrink-0 place-items-center rounded-[22%] bg-brand-ink ${tile}`}>
        <BrandIcon className="size-[64%]" />
      </span>
      <span className="sr-only">{accessibleName}</span>
      <span aria-hidden="true" className={`leading-none font-extrabold tracking-tight ${text}`}>
        <span className="text-wordmark-store">{first}</span>
        <span className="text-wordmark-ceo">{second}</span>
      </span>
    </span>
  );
}
