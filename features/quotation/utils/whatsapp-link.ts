import { isBlackDaysActive } from "@/lib/promotions/black-days";

export const DEFAULT_WHATSAPP_NUMBER = "573013169974";

export interface BuildProductWhatsAppParams {
  productName: string;
  productSlug?: string;
  styleName?: string | null;
  styleGender?: "hombre" | "mujer" | null;
  size?: string | null;
  colorName?: string | null;
  materialName?: string | null;
  quantity?: number;
  unitPrice: number;
  originalPrice?: number;
  hasDiscount?: boolean;
  embroideryText?: string | null;
  whatsappNumber?: string;
  customerName?: string;
}

export function buildProductWhatsAppMessage(params: BuildProductWhatsAppParams): string {
  const {
    productName,
    productSlug,
    styleName,
    styleGender,
    size,
    colorName,
    materialName,
    quantity = 1,
    unitPrice,
    originalPrice,
    hasDiscount,
    embroideryText,
    customerName,
  } = params;

  const promoActive = hasDiscount ?? isBlackDaysActive();
  const qty = Math.max(1, quantity);
  const total = unitPrice * qty;

  const lines: string[] = [];
  lines.push("¡Hola Maro's Pijamas! 👋");
  if (customerName?.trim()) {
    lines.push(`Mi nombre es ${customerName.trim()} y me interesa cotizar el siguiente pedido:`);
  } else {
    lines.push("Me gustaría cotizar el siguiente producto:");
  }
  lines.push("");
  lines.push(`• Producto: ${productName}`);

  if (styleName?.trim()) {
    const trimmed = styleName.trim();
    const genderLabel =
      styleGender === "hombre" ? "Hombre" : styleGender === "mujer" ? "Mujer" : null;
    const styleLine =
      genderLabel && !trimmed.toLowerCase().includes(genderLabel.toLowerCase())
        ? `${trimmed} (${genderLabel})`
        : trimmed;
    lines.push(`• Estilo: ${styleLine}`);
  } else if (styleGender) {
    lines.push(`• Para: ${styleGender === "hombre" ? "Hombre" : "Mujer"}`);
  }

  if (size?.trim()) {
    lines.push(`• Talla: ${size.trim()}`);
  }

  if (colorName?.trim()) {
    lines.push(`• Color: ${colorName.trim()}`);
  }

  if (materialName?.trim()) {
    lines.push(`• Tela: ${materialName.trim()}`);
  }

  if (embroideryText?.trim()) {
    lines.push(`• Bordado: "${embroideryText.trim()}"`);
  }

  lines.push(`• Cantidad: ${qty} ${qty === 1 ? "unidad" : "unidades"}`);

  if (promoActive && originalPrice && originalPrice > unitPrice) {
    lines.push(
      `• Valor unitario: $${unitPrice.toLocaleString("es-CO")} COP (Black Days 5% OFF — Antes: $${originalPrice.toLocaleString("es-CO")} COP)`
    );
  } else {
    lines.push(`• Valor unitario: $${unitPrice.toLocaleString("es-CO")} COP`);
  }

  lines.push(`• Subtotal estimado: $${total.toLocaleString("es-CO")} COP`);

  if (productSlug) {
    const siteUrl =
      typeof window !== "undefined" && window.location.origin
        ? window.location.origin
        : "https://marospijamas.com";
    lines.push("");
    lines.push(`Enlace: ${siteUrl}/productos/${productSlug}`);
  }

  return lines.join("\n");
}

export function buildProductWhatsAppUrl(params: BuildProductWhatsAppParams): string {
  const rawNumber = params.whatsappNumber || DEFAULT_WHATSAPP_NUMBER;
  const number = rawNumber.replace(/\D/g, "");
  const message = buildProductWhatsAppMessage(params);
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
