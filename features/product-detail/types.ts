export interface ProductColorOption {
  id?: string;
  name: string;
  hex: string;
  primaryHex?: string;
  secondaryHex?: string | null;
  isCombined?: boolean;
}

export interface ProductDetailImage {
  id?: string;
  url: string;
  order?: number;
  colorId?: string | null;
  colorHex?: string | null;
  colorName?: string | null;
  primaryHex?: string | null;
  secondaryHex?: string | null;
  isCombined?: boolean | null;
  color?: {
    id?: string;
    name?: string;
    hex?: string;
    primaryHex?: string;
    secondaryHex?: string | null;
    isCombined?: boolean;
  } | null;
}

export interface ProductVariantAvailability {
  size: string;
  colorName: string;
  colorHex: string;
  styleName?: string | null;
  materialName?: string | null;
  primaryHex?: string;
  secondaryHex?: string | null;
  isCombined?: boolean;
  available: boolean;
  stock: number;
  price?: number | null;
}

export interface ProductDetailCategory {
  id: string;
  name: string;
  slug: string;
  defaultPrice?: number | null;
  surchargeReason?: string | null;
  price?: number | null;
  productSurchargeReason?: string | null;
}

export interface ProductStyleDetail {
  styleId: string;
  name: string;
  price?: number | null;
  priceHombre?: number | null;
  priceMujer?: number | null;
}

export interface ProductDetail {
  id: string;
  slug: string;
  name: string;
  basePrice: number;
  price: number;
  description: string;
  images: string[];
  imageDetails?: ProductDetailImage[];
  rating?: number;
  reviewCount?: number;
  sizes: string[];
  colors: ProductColorOption[];
  styles?: string[];
  styleDetails?: ProductStyleDetail[];
  materials?: string[];
  variants: ProductVariantAvailability[];
  categoryIds: string[];
  categories: ProductDetailCategory[];
  categoryName: string;
  categoryId: string;
  collectionIds: string[];
  available: boolean;
  allowCustomization: boolean;
  customizationOptionIds?: string[];
  deliveryTime: string;
  seoTitle?: string;
  seoDescription?: string;
  seoSocialImageUrl?: string;
  seoAltText?: string;
}
