import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, Baby, MessageCircle, Sparkles, User } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StarRatingDisplay } from "@/components/shared/star-rating-display";
import { SizeSelector } from "@/components/shared/size-selector";
import { QuantityStepper } from "@/components/shared/quantity-stepper";
import { AddToCartButton } from "@/features/cart/add-to-cart-button";
import { SizeGuideModal } from "@/features/products/components/size-guide-modal";
import { sortSizes } from "@/lib/sizes";
import { ColorSelector } from "./color-selector";
import { RichText } from "@/components/shared/rich-text";
import type { ProductColorOption, ProductDetail } from "../types";
import { PriceNoticeBanner } from "./price-notice-banner";
import {
  filterSizesForStyle,
  isInfantilCategory,
  isInfantilStyleName,
  resolveSelectedSize,
  resolveInitialLine,
  resolveInitialStyle,
  resolveInitialSize,
} from "../utils/size-helpers";
import {
  calculateProductPriceDetails,
  getCustomStylePrice,
  isSharedGenderStyle,
  type StyleGender,
} from "../utils/price-helpers";
import { BlackDaysPriceTag } from "@/features/promotions/components/black-days-card-badge";
import { buildProductWhatsAppUrl } from "@/features/quotation/utils/whatsapp-link";

/**
 * Coincidencia tolerante de estilo: compara nombres normalizados ignorando sufijos
 * entre paréntesis como "(Infantil)", "(Mujer)", "(Hombre)", etc.
 */
function isStyleMatch(vStyle?: string | null, targetStyle?: string | null): boolean {
  if (!vStyle || !targetStyle) return true;
  const vNorm = vStyle.trim().toLowerCase();
  const tNorm = targetStyle.trim().toLowerCase();
  if (vNorm === tNorm) return true;
  const cleanV = vNorm.replace(/\s*\([^)]*\)/g, "").trim();
  const cleanT = tNorm.replace(/\s*\([^)]*\)/g, "").trim();
  return cleanV === cleanT;
}

interface ProductInfoPanelProps {
  product: ProductDetail;
  /** Lista de colores disponibles unificados (variantes + imágenes). */
  availableColors?: ProductColorOption[];
  /** Controlled color name from parent (used for gallery sync). */
  selectedColorName?: string;
  /** Controlled color hex from parent (fallback). */
  selectedColor?: string;
  /** Callback when color changes (used for gallery sync). */
  onColorChange?: (colorName: string) => void;
  /** Category slug from URL query param, used to filter notice banners. */
  categorySlug?: string;
}

export function ProductInfoPanel({
  product,
  availableColors: propAvailableColors,
  selectedColorName,
  selectedColor,
  onColorChange,
  categorySlug,
}: ProductInfoPanelProps) {
  const colorsList = useMemo(() => {
    if (propAvailableColors && propAvailableColors.length > 0) {
      return propAvailableColors;
    }
    return product.colors;
  }, [propAvailableColors, product.colors]);

  // Internal color name state (used when not controlled by parent)
  const [internalColorName, setInternalColorName] = useState(
    colorsList[0]?.name ?? ""
  );

  // Use controlled colorName if provided, otherwise use internal state
  const colorName = selectedColorName ?? selectedColor ?? internalColorName;
  const handleColorChange = onColorChange ?? setInternalColorName;

  const selectedColorObj = useMemo(() => {
    return (
      colorsList.find((c) => c.name.toLowerCase() === colorName.toLowerCase()) ||
      colorsList.find((c) => c.hex.toLowerCase() === colorName.toLowerCase()) ||
      colorsList[0]
    );
  }, [colorsList, colorName]);

  // ── Selector de Categoría (Adultos vs Infantil) ──
  // Se prioriza adultos a menos que el producto sea estrictamente infantil
  const initialLine: "adulto" | "infantil" = resolveInitialLine(product, categorySlug);

  const hasAdultStyles = useMemo(
    () => (product.styles && product.styles.length > 0
      ? product.styles.some((st) => !isInfantilStyleName(st))
      : !isInfantilCategory(product.categoryName)),
    [product.styles, product.categoryName]
  );
  const hasInfantilStyles = useMemo(
    () => (product.styles && product.styles.length > 0
      ? product.styles.some((st) => isInfantilStyleName(st))
      : isInfantilCategory(product.categoryName)),
    [product.styles, product.categoryName]
  );

  const [selectedLine, setSelectedLine] = useState<"adulto" | "infantil">(initialLine);
  const [styleError, setStyleError] = useState(false);
  const styleSectionRef = useRef<HTMLDivElement>(null);

  const availableStylesForLine = useMemo(() => {
    const rawStyles = product.styles && product.styles.length > 0 ? product.styles : [];
    return rawStyles.filter((st) =>
      selectedLine === "infantil" ? isInfantilStyleName(st) : !isInfantilStyleName(st)
    );
  }, [product.styles, selectedLine]);

  // Se inicializa el estilo garantizando auto-selección priorizando adultos
  const [style, setStyle] = useState<string>(() => {
    return resolveInitialStyle(product.styles, initialLine);
  });

  // Tallas iniciales según el estilo inicial (priorizando tallas de adulto si initialLine === 'adulto')
  const [size, setSize] = useState<string>(() => {
    const defaultStyle = resolveInitialStyle(product.styles, initialLine);
    return resolveInitialSize(product.sizes, defaultStyle, initialLine === "infantil");
  });

  const [material, setMaterial] = useState(product.materials?.[0] ?? "");
  const [quantity, setQuantity] = useState(1);
  const [hasEmbroidery, setHasEmbroidery] = useState(false);
  const [styleGender, setStyleGender] = useState<StyleGender>("mujer");

  // Auto-selección y sincronización defensiva:
  // Al cambiar la categoría o al montar el componente, si no hay estilo seleccionado
  // o no pertenece a la línea activa, se auto-selecciona el primer estilo disponible.
  useEffect(() => {
    const isCurrentStyleValid =
      Boolean(style) &&
      availableStylesForLine.some((st) => st.toLowerCase() === style.toLowerCase());

    if (!isCurrentStyleValid && availableStylesForLine.length > 0) {
      const defaultStyle = availableStylesForLine[0];
      setStyle(defaultStyle);
      const nextSizes = filterSizesForStyle(
        product.sizes,
        defaultStyle,
        selectedLine === "infantil"
      );
      setSize((prevSize) => resolveSelectedSize(prevSize, nextSizes));
      setStyleError(false);
    }
  }, [availableStylesForLine, style, product.sizes, selectedLine]);

  const handleLineChange = (newLine: "adulto" | "infantil") => {
    if (newLine === selectedLine) return;
    if (newLine === "adulto" && !hasAdultStyles) return;
    if (newLine === "infantil" && !hasInfantilStyles) return;
    setSelectedLine(newLine);

    const rawStyles = product.styles && product.styles.length > 0 ? product.styles : [];
    const filtered = rawStyles.filter((st) =>
      newLine === "infantil" ? isInfantilStyleName(st) : !isInfantilStyleName(st)
    );

    const nextStyle = filtered[0] ?? "";
    setStyle(nextStyle);
    setStyleError(false);

    const nextSizes = filterSizesForStyle(
      product.sizes,
      nextStyle,
      newLine === "infantil"
    );
    setSize(resolveSelectedSize(size, nextSizes));
  };

  /**
   * Validación defensiva de estilo: si no hay estilo seleccionado, alerta al usuario
   * y resalta la sección de estilos.
   */
  const requireStyleSelection = (): boolean => {
    if (!style) {
      setStyleError(true);
      toast.error("Por favor selecciona un estilo primero");
      styleSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      return false;
    }
    return true;
  };

  /**
   * El estilo y la línea seleccionada determinan el catálogo de tallas:
   * Adultos: XS a 3XL | Infantil: 0-3M a 16.
   */
  const visibleSizes = useMemo(
    () => filterSizesForStyle(product.sizes, style, selectedLine === "infantil"),
    [product.sizes, style, selectedLine]
  );

  // Al cambiar el rango de tallas, se reajusta la talla guardada
  const [previousVisibleSizes, setPreviousVisibleSizes] = useState(visibleSizes);
  if (previousVisibleSizes !== visibleSizes) {
    setPreviousVisibleSizes(visibleSizes);
    setSize((prev) => resolveSelectedSize(prev, visibleSizes));
  }

  const selectedVariant = useMemo(() => {
    return (
      product.variants.find(
        (v) =>
          (!size || v.size.trim().toUpperCase() === size.trim().toUpperCase()) &&
          (selectedColorObj?.name
            ? v.colorName.toLowerCase() === selectedColorObj.name.toLowerCase()
            : true) &&
          (!style || isStyleMatch(v.styleName, style)) &&
          (!material || !v.materialName || v.materialName.toLowerCase() === material.toLowerCase())
      ) ||
      product.variants.find(
        (v) =>
          (!size || v.size.trim().toUpperCase() === size.trim().toUpperCase()) &&
          (selectedColorObj?.name
            ? v.colorName.toLowerCase() === selectedColorObj.name.toLowerCase()
            : true)
      )
    );
  }, [product.variants, size, selectedColorObj, style, material]);

  // ── Precio: desglose dinámico con precios personalizados por pijama o fijos según estilo y tallas escalonadas ──
  const activeStyleName = style || selectedVariant?.styleName;
  const activeStyleGender: StyleGender | null = isSharedGenderStyle(activeStyleName)
    ? styleGender
    : null;
  const priceDetails = calculateProductPriceDetails({
    basePrice: product.basePrice,
    variantPrice: selectedVariant?.price,
    customStylePrice: getCustomStylePrice(product.styleDetails, activeStyleName, activeStyleGender),
    categoryName: selectedLine === "infantil" ? "Infantil" : product.categoryName,
    styleName: activeStyleName,
    size,
    hasEmbroidery,
    line: selectedLine,
    gender: activeStyleGender,
  });

  const finalPrice = priceDetails.finalPrice;

  // Tallas que no tienen NINGUNA combinación con stock para el color/estilo actual.
  const disabledSizes = useMemo(
    () => {
      if (!style) {
        return visibleSizes;
      }
      return visibleSizes.filter(
        (s) =>
          !product.variants.some(
            (v) =>
              v.size.trim().toUpperCase() === s.trim().toUpperCase() &&
              (!colorName || v.colorName.toLowerCase() === colorName.toLowerCase()) &&
              (!v.styleName || isStyleMatch(v.styleName, style)) &&
              (!material || !v.materialName || v.materialName.toLowerCase() === material.toLowerCase()) &&
              v.stock > 0
          ) && !product.allowCustomization
      );
    },
    [visibleSizes, product.variants, colorName, style, material, product.allowCustomization]
  );

  // Colores sin stock específicamente para la talla, estilo y material seleccionados.
  const disabledColorsForSize = useMemo(() => {
    return colorsList
      .filter((c) => {
        const variant = product.variants.find(
          (v) =>
            (!size || v.size.trim().toUpperCase() === size.trim().toUpperCase()) &&
            v.colorName.toLowerCase() === c.name.toLowerCase() &&
            (!style || isStyleMatch(v.styleName, style)) &&
            (!material || !v.materialName || v.materialName.toLowerCase() === material.toLowerCase())
        );
        return variant ? variant.stock <= 0 && !product.allowCustomization : false;
      })
      .map((c) => c.name);
  }, [colorsList, product.variants, size, style, material, product.allowCustomization]);

  const selectedCombinationAvailable = (selectedVariant?.stock ?? 0) > 0;

  const effectiveStyle = style || resolveInitialStyle(product.styles, selectedLine);

  // La ruta real de la sección es /personaliza (no /personalizacion), y el
  // producto viaja en `product` para que la página lo auto-seleccione.
  const personalizeParams = new URLSearchParams({
    product: product.slug,
    talla: size,
    color: selectedColorObj?.name ?? colorName,
    estilo: effectiveStyle,
    material,
    cantidad: String(quantity),
    // Arrastra el checklist de bordado y aterriza directo en el paso 2 (tela).
    bordado: hasEmbroidery ? "1" : "0",
    paso: "tela",
  });
  const customizeHref = `/personaliza?${personalizeParams.toString()}`;
  // /cotizar sigue leyendo el parámetro `producto`: se mantiene por compatibilidad.
  const quoteParams = new URLSearchParams(personalizeParams);
  quoteParams.set("producto", product.slug);
  quoteParams.set("estilo", effectiveStyle);
  if (activeStyleGender) {
    quoteParams.set("genero", activeStyleGender);
  }
  quoteParams.delete("product");
  // `bordado`/`paso` son solo para el flujo de personalización; no aplican a /cotizar.
  quoteParams.delete("bordado");
  quoteParams.delete("paso");
  const quoteHref = `/cotizar?${quoteParams.toString()}`;

  const productWhatsAppUrl = buildProductWhatsAppUrl({
    productName: product.name,
    productSlug: product.slug,
    styleName: effectiveStyle,
    styleGender: activeStyleGender,
    size,
    colorName: selectedColorObj?.name ?? colorName,
    materialName: material,
    quantity,
    unitPrice: finalPrice,
    originalPrice: priceDetails.subtotalPrice,
    hasDiscount: priceDetails.hasDiscount,
    embroideryText: hasEmbroidery ? "Bordado de diseño (+ $7.000 COP)" : undefined,
  });

  return (
    <div className="flex flex-col gap-5">
      <div>
        {/* Categorías: fila compacta con scroll horizontal suave en móvil para
            que no ocupen espacio vertical cuando el producto tiene varias. */}
        <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar mb-2 pb-0.5">
          {(product.categories?.length
            ? product.categories.map((c) => c.name)
            : [product.categoryName]
          )
            .filter(Boolean)
            .map((name) => (
              <Badge
                key={name}
                variant="secondary"
                className="text-[11px] px-2 py-0.5 whitespace-nowrap shrink-0"
              >
                <span className="line-clamp-1">{name}</span>
              </Badge>
            ))}
        </div>
        <h1 className="font-heading text-2xl md:text-4xl font-bold text-foreground">{product.name}</h1>
        {!!product.reviewCount && product.reviewCount > 0 && (
          <div className="flex items-center gap-2 mt-1.5">
            <StarRatingDisplay rating={product.rating ?? 0} />
            <span className="text-sm text-muted-foreground">({product.reviewCount} opiniones)</span>
          </div>
        )}
      </div>

      {/* ── Bloque de precio con desglose ── */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-heading text-3xl font-extrabold text-foreground">
              ${priceDetails.finalPrice.toLocaleString("es-CO")} COP
            </span>
            {priceDetails.hasDiscount && (
              <span className="text-sm text-muted-foreground line-through">
                ${priceDetails.subtotalPrice.toLocaleString("es-CO")} COP
              </span>
            )}
          </div>
          {priceDetails.hasDiscount && (
            <BlackDaysPriceTag />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 mt-0.5">
          {priceDetails.hasDiscount && (
            <Badge variant="secondary" className="bg-brand-gold text-brand-gold-foreground border-transparent shadow-xs">
              <Sparkles className="h-3 w-3 mr-1 text-brand-gold-foreground/90" />
              Black Days 5% OFF
            </Badge>
          )}
          {priceDetails.isPlusSize && (
            <Badge variant="secondary" className="bg-brand-gold/15 text-brand-gold border-brand-gold/30 dark:bg-brand-gold/20 dark:text-brand-gold-foreground dark:border-brand-gold/40 shadow-xs">
              Talla {size.toUpperCase()} (+${priceDetails.sizeSurcharge.toLocaleString("es-CO")} COP)
            </Badge>
          )}

          {priceDetails.hasEmbroidery && (
            <Badge variant="secondary" className="bg-emerald-100/90 text-emerald-900 border-emerald-300/80 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-800/60 shadow-xs">
              Bordado Incluido (+$7.000 COP)
            </Badge>
          )}
        </div>
      </div>

      {product.description && (
        <RichText html={product.description} className="text-sm text-muted-foreground" />
      )}

      {/* SELECCIÓN DE COLOR */}
      {colorsList.length > 0 && (
        <ColorSelector
          imageDetails={product.imageDetails ?? []}
          colors={colorsList}
          selectedColorName={selectedColorObj?.name ?? colorName}
          onColorChange={handleColorChange}
          disabledColorNames={disabledColorsForSize}
        />
      )}

      {/* ── Control de Categoría / Línea (Adultos vs Infantil) - Atelier Segmented Capsule ── */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-gold shrink-0" />
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.18em] truncate">
              Línea / Categoría
            </p>
          </div>
          <span className="text-[11px] font-serif italic text-muted-foreground shrink-0">
            {selectedLine === "adulto" ? "Línea Adultos" : "Línea Infantil"}
          </span>
        </div>
        <div
          className="grid grid-cols-2 p-1 sm:p-1.5 bg-muted/50 rounded-2xl border border-border shadow-2xs gap-1 sm:gap-1.5 select-none touch-manipulation"
          role="tablist"
          aria-label="Selección de línea de producto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedLine === "adulto"}
            disabled={!hasAdultStyles}
            onClick={() => handleLineChange("adulto")}
            className={`group relative flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2.5 py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl transition-all duration-200 min-w-0 select-none touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring border ${
              !hasAdultStyles
                ? "opacity-30 cursor-not-allowed border-transparent text-muted-foreground"
                : selectedLine === "adulto"
                ? "bg-brand-gold text-brand-gold-foreground border-brand-gold shadow-xs font-bold scale-[1.01] cursor-pointer"
                : "border-transparent text-muted-foreground hover:text-foreground hover:bg-background/80 active:scale-[0.98] cursor-pointer"
            }`}
          >
            <div className="flex items-center gap-1.5 shrink-0 min-w-0">
              <User
                className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                  selectedLine === "adulto"
                    ? "text-brand-gold-foreground"
                    : "text-muted-foreground/60 group-hover:text-foreground"
                }`}
              />
              <span className="text-xs sm:text-sm font-bold tracking-tight truncate">Adultos</span>
            </div>
            <span
              className={`text-[10px] sm:text-[11px] px-2 py-0.5 rounded-full font-semibold tracking-wide transition-all whitespace-nowrap shrink-0 ${
                selectedLine === "adulto"
                  ? "bg-brand-gold-foreground/20 text-brand-gold-foreground border border-brand-gold-foreground/25 shadow-2xs"
                  : "bg-muted text-muted-foreground border border-border/60"
              }`}
            >
              XS – 3XL
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={selectedLine === "infantil"}
            disabled={!hasInfantilStyles}
            onClick={() => handleLineChange("infantil")}
            className={`group relative flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2.5 py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl transition-all duration-200 min-w-0 select-none touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring border ${
              !hasInfantilStyles
                ? "opacity-30 cursor-not-allowed border-transparent text-muted-foreground"
                : selectedLine === "infantil"
                ? "bg-brand-gold text-brand-gold-foreground border-brand-gold shadow-xs font-bold scale-[1.01] cursor-pointer"
                : "border-transparent text-muted-foreground hover:text-foreground hover:bg-background/80 active:scale-[0.98] cursor-pointer"
            }`}
          >
            <div className="flex items-center gap-1.5 shrink-0 min-w-0">
              <Baby
                className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                  selectedLine === "infantil"
                    ? "text-brand-gold-foreground"
                    : "text-muted-foreground/60 group-hover:text-foreground"
                }`}
              />
              <span className="text-xs sm:text-sm font-bold tracking-tight truncate">Infantil</span>
            </div>
            <span
              className={`text-[10px] sm:text-[11px] px-2 py-0.5 rounded-full font-semibold tracking-wide transition-all whitespace-nowrap shrink-0 ${
                selectedLine === "infantil"
                  ? "bg-brand-gold-foreground/20 text-brand-gold-foreground border border-brand-gold-foreground/25 shadow-2xs"
                  : "bg-muted text-muted-foreground border border-border/60"
              }`}
            >
              0-3M – 16
            </span>
          </button>
        </div>
      </div>

      {/* SELECCIÓN DE ESTILO */}
      {availableStylesForLine.length > 0 && (
        <div
          ref={styleSectionRef}
          className={`space-y-1.5 p-2 rounded-xl transition-all ${
            styleError && !style
              ? "ring-2 ring-destructive/80 bg-destructive/5"
              : ""
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-foreground">Estilo</p>
              {styleError && !style && (
                <span className="text-xs font-semibold text-destructive flex items-center gap-1 animate-in fade-in slide-in-from-top-1">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  Por favor selecciona un estilo primero
                </span>
              )}
            </div>
            <span className="text-xs text-muted-foreground">
              {availableStylesForLine.length} {availableStylesForLine.length === 1 ? "opción" : "opciones"}
            </span>
          </div>
          <div
            className="flex flex-wrap gap-2"
            role="radiogroup"
            aria-label="Estilos disponibles"
          >
            {availableStylesForLine.map((st) => {
              const isSelected = Boolean(style) && style.toLowerCase() === st.toLowerCase();
              /**
               * La disponibilidad del estilo NO debe depender de la talla
               * seleccionada: se evalúa contra las tallas propias de la línea del estilo.
               */
              const styleSizes = filterSizesForStyle(
                product.sizes,
                st,
                selectedLine === "infantil"
              );
              const isAvailable =
                style === st ||
                styleSizes.some((sz) =>
                  product.variants.some(
                    (v) =>
                      (!v.styleName || isStyleMatch(v.styleName, st)) &&
                      v.size.trim().toUpperCase() === sz.trim().toUpperCase() &&
                      (!colorName || v.colorName.toLowerCase() === colorName.toLowerCase()) &&
                      v.stock > 0
                  )
                ) ||
                product.allowCustomization;

              return (
                <button
                  key={st}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => {
                    // Se actualiza estilo y talla en el mismo clic para que el
                    // selector de Talla reaccione de inmediato a la nueva línea.
                    setStyle(st);
                    setStyleError(false);
                    setSize(
                      resolveSelectedSize(
                        size,
                        filterSizesForStyle(
                          product.sizes,
                          st,
                          selectedLine === "infantil"
                        )
                      )
                    );
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all duration-150 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isSelected
                      ? "bg-brand-gold text-brand-gold-foreground border-brand-gold shadow-xs font-bold scale-[1.01]"
                      : isAvailable
                      ? "bg-card border-border text-foreground hover:border-brand-gold/60 hover:bg-secondary/40 cursor-pointer active:scale-95"
                      : "bg-muted/40 border-border/60 text-muted-foreground/60 opacity-60 hover:opacity-100 cursor-pointer"
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SELECCIÓN DE GÉNERO (cuando el estilo aplica para Hombre / Mujer) */}
      {isSharedGenderStyle(effectiveStyle) && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-foreground">Género del diseño</p>
            <span className="text-xs text-muted-foreground">
              {styleGender === "mujer" ? "Mujer" : "Hombre"}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Género Hombre o Mujer">
            {(["mujer", "hombre"] as const).map((g) => {
              const selected = styleGender === g;
              return (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setStyleGender(g)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all duration-150 shadow-2xs cursor-pointer ${
                    selected
                      ? "bg-brand-gold text-brand-gold-foreground border-brand-gold shadow-xs font-bold"
                      : "bg-card border-border text-foreground hover:border-brand-gold/60 hover:bg-secondary/40"
                  }`}
                >
                  {g === "mujer" ? "Mujer" : "Hombre"}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SELECCIÓN DE MATERIAL */}
      {product.materials && product.materials.length > 0 && (
        <div>
          <p className="text-sm font-medium text-foreground mb-2">Material</p>
          <div
            className="flex flex-wrap gap-2"
            role="radiogroup"
            aria-label="Materiales disponibles"
          >
            {product.materials.map((mat) => {
              const isSelected = material.toLowerCase() === mat.toLowerCase();
              const isAvailable = product.variants.some(
                (v) =>
                  (!v.materialName || v.materialName.toLowerCase() === mat.toLowerCase()) &&
                  (!size || v.size === size) &&
                  (!colorName || v.colorName.toLowerCase() === colorName.toLowerCase()) &&
                  (!style || !v.styleName || v.styleName.toLowerCase() === style.toLowerCase()) &&
                  v.stock > 0
              );

              return (
                <button
                  key={mat}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => isAvailable && setMaterial(mat)}
                  disabled={!isAvailable}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-all duration-150 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary shadow-xs font-bold scale-[1.01]"
                      : isAvailable
                      ? "bg-card border-border text-foreground hover:border-primary/60 hover:bg-secondary/40 cursor-pointer active:scale-95"
                      : "bg-muted/40 border-border/60 text-muted-foreground/40 opacity-40 cursor-not-allowed pointer-events-none line-through"
                  }`}
                >
                  {mat}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* OPCIÓN DE BORDADO (+ $7.000 COP) */}
      <div className="p-3.5 rounded-xl border border-border/80 bg-card/70 dark:bg-card/40 backdrop-blur-xs space-y-2 shadow-2xs">
        <div className="flex items-center justify-between">
          <label htmlFor="embroidery-toggle" className="flex items-center gap-2.5 cursor-pointer select-none text-xs font-bold text-foreground">
            <input
              id="embroidery-toggle"
              type="checkbox"
              checked={hasEmbroidery}
              onChange={(e) => setHasEmbroidery(e.target.checked)}
              className="h-4 w-4 rounded border-input text-primary focus:ring-ring cursor-pointer accent-primary"
            />
            <span>Incluir bordado de diseño (+ $7.000 COP)</span>
          </label>
          {hasEmbroidery && (
            <Badge className="bg-primary text-primary-foreground text-[10px] font-bold shadow-2xs">
              +$7.000 COP
            </Badge>
          )}
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          ¿Quieres un diseño o texto personalizado a tu gusto?{" "}
          <Link href={customizeHref} className="font-semibold text-primary underline underline-offset-2 hover:text-primary/80 transition-colors">
            Dirígete a la sección de Personalización →
          </Link>
        </p>
      </div>

      {/* SELECCIÓN DE TALLA */}
      {visibleSizes.length > 0 && (
        <div
          onClickCapture={(e) => {
            if (!style) {
              e.preventDefault();
              e.stopPropagation();
              requireStyleSelection();
            }
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-foreground">Talla</p>
            <SizeGuideModal />
          </div>
          <SizeSelector
            sizes={visibleSizes}
            selected={size}
            onChange={(selectedSize) => {
              if (!requireStyleSelection()) return;
              setSize(selectedSize);
            }}
            disabledSizes={disabledSizes}
          />
        </div>
      )}

      <div>
        <p className="text-sm font-medium text-foreground mb-2">Cantidad</p>
        <QuantityStepper value={quantity} onChange={setQuantity} />
      </div>

      <PriceNoticeBanner
        selectedSize={size}
        categories={product.categories}
        categoryName={product.categoryName}
        basePrice={product.basePrice}
        filterCategorySlug={categorySlug}
        isInfantil={selectedLine === "infantil"}
      />

      {selectedVariant && selectedVariant.stock <= 0 && (
        <p className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">
          Agotado. Esta combinación de talla y color no tiene stock disponible.
        </p>
      )}

      <div
        className="flex flex-col gap-3 mt-2"
        onClickCapture={(e) => {
          if (!style) {
            e.preventDefault();
            e.stopPropagation();
            requireStyleSelection();
          }
        }}
      >
        <AddToCartButton
          productId={product.id}
          slug={product.slug}
          name={product.name}
          price={finalPrice}
          size={size}
          colorName={selectedColorObj?.name ?? ""}
          colorHex={selectedColorObj?.primaryHex ?? selectedColorObj?.hex ?? ""}
          quantity={quantity}
          image={product.images[0] ?? ""}
          disabled={!selectedCombinationAvailable || !style}
          styleName={effectiveStyle}
          styleGender={activeStyleGender ?? undefined}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {product.allowCustomization && (
            <Button asChild variant="outline" className="w-full">
              <Link href={customizeHref}>
                <Sparkles className="mr-2 h-4 w-4 text-brand-olive-gold" />
                Personalizar
              </Link>
            </Button>
          )}
          <Button asChild variant="outline" className="w-full">
            <Link href={quoteHref}>
              <MessageCircle className="mr-2 h-4 w-4" />
              Solicitar cotización
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
