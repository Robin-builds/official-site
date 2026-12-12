import { BRAND_NAME } from "@/content/site";
import { cobro } from "@/content/cobro";
import { ogContentType, ogSize, paymentOgImage } from "@/lib/og";

export const alt = `${BRAND_NAME}: ${cobro.en.payment.metaTitle}`;
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return paymentOgImage(cobro.en.payment.metaTitle, "en");
}
