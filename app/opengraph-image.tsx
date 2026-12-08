import { folioSocialImage } from "./folio-social-image";

export const alt = "AB Web Studio — websites, systems and digital products";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return folioSocialImage(size, "Designed to be remembered.", "Websites, online stores and business systems", "DESIGN & DEVELOPMENT");
}
