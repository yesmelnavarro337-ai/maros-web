import type { ProductStyleDetail } from "@/features/product-detail/types";

export interface QuotationItemDraft {
  productId: string;
  productName: string;
  productSlug: string;
  image?: string;
  size: string;
  styleName?: string;
  styleGender?: "hombre" | "mujer";
  basePrice?: number;
  categoryName?: string;
  styleDetails?: ProductStyleDetail[];
  quantity: number;
  baseColor?: string;
  customizationOptionIds: string[];
  customizationLabels?: {
    tela?: string;
    color?: string;
    estampado?: string;
    bordado?: string;
  };
  embroideryText?: string;
  unitPrice?: number;
  totalPrice: number;
}

export interface QuotationFormValues {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerCity: string;
  notes?: string;
}

export interface QuotationResult {
  id: string;
  whatsappLink: string;
}