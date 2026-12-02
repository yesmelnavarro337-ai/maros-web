import { clientApiFetch } from "@/lib/api/client-fetch";
import type { ProductStyleDetail } from "../types";

export interface ProductClientSummary {
  id: string;
  name: string;
  slug: string;
  basePrice: number;
  categoryName?: string;
  styles?: string[];
  styleDetails?: ProductStyleDetail[];
  image: string;
  sizes: string[];
  colors: { name: string; hex: string }[];
  allowCustomization: boolean;
  customizationOptionIds: string[];
}

interface ApiProductDetail {
  id: string;
  name: string;
  slug: string;
  basePrice: number;
  categoryName?: string;
  styles?: string[];
  styleDetails?: ProductStyleDetail[] | null;
  images: string[];
  sizes: string[];
  colors: { name: string; hex: string }[];
  allowCustomization: boolean;
  customizationOptionIds?: string[] | null;
}

export async function getProductSummaryClient(slug: string): Promise<ProductClientSummary | undefined> {
  try {
    const p = await clientApiFetch<ApiProductDetail>(`products/${slug}`);
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      basePrice: p.basePrice,
      categoryName: p.categoryName,
      styles: p.styles,
      styleDetails: p.styleDetails ?? [],
      image: p.images?.[0] ?? "",
      sizes: p.sizes,
      colors: p.colors,
      allowCustomization: p.allowCustomization,
      customizationOptionIds: Array.isArray(p.customizationOptionIds) ? p.customizationOptionIds : [],
    };
  } catch {
    return undefined;
  }
}