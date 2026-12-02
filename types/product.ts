export interface ProductPreview {
  id: string;
  slug: string;
  name: string;
  price: number;
  image: string;
  images?: string[];
  rating?: number;
  reviewCount?: number;
  available?: boolean;
  sizes?: string[];
  /** Categoría del producto; permite derivar el género cuando el estilo no lo declara. */
  categoryName?: string;
  /** Estilo fijo predominante; define la tarifa exacta en las tarjetas. */
  styleName?: string;
  /** Precio personalizado del estilo predominante si fue modificado en el admin. */
  primaryStylePrice?: number | null;
}