"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderSummaryCard } from "@/features/quotation/components/order-summary-card";
import { BlackDaysPromoNotice } from "@/features/promotions/components/black-days-promo-notice";
import { QuotationForm } from "@/features/quotation/components/quotation-form";
import { QuotationSuccess } from "@/features/quotation/components/quotation-success";
import { submitQuotation } from "@/features/quotation/services/quotation.service";
import { getProductSummaryClient } from "@/features/product-detail/services/product-detail.client";
import {
  calculateProductPriceDetails,
  getCustomStylePrice,
  isSharedGenderStyle,
  type StyleGender,
} from "@/features/product-detail/utils/price-helpers";
import { toast } from "sonner";
import {
  isInfantilStyleName,
  resolveInitialLine,
  resolveInitialStyle,
  resolveInitialSize,
} from "@/features/product-detail/utils/size-helpers";
import {
  getFabrics,
  getColors,
  getPrints,
  getEmbroideries,
} from "@/features/customization-wizard/services/customization-catalog.service";
import { readCustomizationDraft, clearCustomizationDraft } from "@/lib/customization-draft";
import { useCart } from "@/features/cart/cart-context";
import type { QuotationItemDraft, QuotationResult } from "@/features/quotation/types";
import type { QuotationFormSchema } from "@/features/quotation/schemas/quotation.schema";

type QuotationSource = "draft" | "url" | "cart" | null;

export default function CotizarPage() {
  const searchParams = useSearchParams();
  const { items: cartItems, clear: clearCart } = useCart();
  const [items, setItems] = useState<QuotationItemDraft[] | null | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuotationResult | null>(null);
  const sourceRef = useRef<QuotationSource>(null);

  useEffect(() => {
    async function loadItems() {
      // Caso 1: viene del wizard de Personalización — hay un borrador guardado.
      const draft = readCustomizationDraft();
      if (draft) {
        const [fabrics, colors, prints, embroideries] = await Promise.all([
          getFabrics(),
          getColors(),
          getPrints(),
          getEmbroideries(),
        ]);

        const optionIds = [
          draft.selections.telaId,
          draft.selections.colorId,
          draft.selections.estampadoId && draft.selections.estampadoId !== "none" ? draft.selections.estampadoId : undefined,
          draft.selections.bordadoId && draft.selections.bordadoId !== "none" ? draft.selections.bordadoId : undefined,
        ].filter((id): id is string => !!id);

        const unitPrice = Math.round(draft.totalPrice / Math.max(1, draft.quantity));
        sourceRef.current = "draft";
        setItems([
          {
            productId: draft.productId,
            productName: draft.productName,
            productSlug: draft.productSlug,
            size: draft.size,
            styleName: draft.styleName,
            quantity: draft.quantity,
            baseColor: draft.baseColor || undefined,
            customizationOptionIds: optionIds,
            customizationLabels: {
              tela: fabrics.find((f) => f.id === draft.selections.telaId)?.name,
              color: colors.find((c) => c.id === draft.selections.colorId)?.name,
              estampado: prints.find((p) => p.id === draft.selections.estampadoId && p.id !== "none")?.name,
              bordado: embroideries.find((e) => e.id === draft.selections.bordadoId && e.id !== "none")?.name,
            },
            embroideryText: draft.selections.embroideryText,
            unitPrice,
            totalPrice: draft.totalPrice,
          },
        ]);
        return;
      }

      // Caso 2: viene directo del botón "Solicitar cotización" del detalle,
      // sin pasar por personalización — lee talla/color/cantidad/estilo de la URL.
      const productSlug = searchParams.get("producto");
      if (productSlug) {
        const product = await getProductSummaryClient(productSlug);
        if (!product) {
          setItems([]);
          return;
        }

        const initialLine = resolveInitialLine(product);
        const validStyles = product.styles && product.styles.length > 0 ? product.styles : [];
        const queryStyle = searchParams.get("estilo");
        let style = "";
        if (validStyles.length > 0) {
          const matched = queryStyle
            ? validStyles.find((st) => st.trim().toLowerCase() === queryStyle.trim().toLowerCase())
            : null;
          style = matched || resolveInitialStyle(validStyles, initialLine);
        } else {
          style = queryStyle || resolveInitialStyle([], initialLine);
        }
        const rawGender = (searchParams.get("genero") ?? "").trim().toLowerCase();
        const styleGender: StyleGender | undefined =
          rawGender === "hombre" || rawGender === "mujer" ? rawGender : undefined;

        const effectiveLine: "adulto" | "infantil" = style
          ? isInfantilStyleName(style)
            ? "infantil"
            : "adulto"
          : initialLine;
        const size = searchParams.get("talla") || resolveInitialSize(product.sizes, style, effectiveLine === "infantil");
        const colorParam = searchParams.get("color") ?? "";
        const quantity = Math.max(1, Number(searchParams.get("cantidad") ?? "1"));
        const colorName =
          product.colors.find(
            (c) =>
              c.name.toLowerCase() === colorParam.toLowerCase() ||
              c.hex.toLowerCase() === colorParam.toLowerCase()
          )?.name ?? (colorParam || undefined);

        const priceDetails = calculateProductPriceDetails({
          basePrice: product.basePrice,
          customStylePrice: getCustomStylePrice(product.styleDetails, style, styleGender),
          categoryName: effectiveLine === "infantil" ? "Infantil" : product.categoryName,
          styleName: style,
          size,
          line: effectiveLine,
          gender: styleGender,
        });

        const unitPrice = priceDetails.finalPrice;
        const totalPrice = unitPrice * quantity;

        sourceRef.current = "url";
        setItems([
          {
            productId: product.id,
            productName: product.name,
            productSlug: product.slug,
            image: product.image || undefined,
            size,
            styleName: style,
            styleGender,
            basePrice: product.basePrice,
            categoryName: product.categoryName,
            styleDetails: product.styleDetails,
            quantity,
            baseColor: colorName,
            customizationOptionIds: [],
            unitPrice,
            totalPrice,
          },
        ]);
        return;
      }

      // Caso 3: hay ítems en el carrito — la vista de cotización lee
      // directamente el mismo estado global (useCart) para no perder
      // la hidratación al navegar desde el carrito.
      if (cartItems.length > 0) {
        sourceRef.current = "cart";
        const hydrated = await Promise.all(
          cartItems.map<Promise<QuotationItemDraft>>(async (i) => {
            const summary = i.slug ? await getProductSummaryClient(i.slug).catch(() => undefined) : undefined;
            return {
              productId: i.productId,
              productName: i.name,
              productSlug: i.slug,
              image: i.image || undefined,
              size: i.size,
              styleName: i.styleName,
              styleGender: i.styleGender,
              basePrice: summary?.basePrice,
              categoryName: summary?.categoryName,
              styleDetails: summary?.styleDetails,
              quantity: i.quantity,
              baseColor: i.colorName || undefined,
              customizationOptionIds: i.customizationOptionIds ?? [],
              embroideryText: i.embroideryText,
              unitPrice: i.price,
              totalPrice: i.price * i.quantity,
            };
          })
        );
        setItems(hydrated);
        return;
      }

      setItems([]);
    }

    loadItems();
  }, [searchParams, cartItems]);

  function handleItemGenderChange(index: number, gender: StyleGender) {
    setItems((prev) => {
      if (!prev) return prev;
      return prev.map((item, idx) => {
        if (idx !== index) return item;
        const effectiveLine: "adulto" | "infantil" =
          item.styleName && isInfantilStyleName(item.styleName) ? "infantil" : "adulto";
        const priceDetails = calculateProductPriceDetails({
          basePrice: item.basePrice,
          customStylePrice: getCustomStylePrice(item.styleDetails, item.styleName, gender),
          categoryName: effectiveLine === "infantil" ? "Infantil" : item.categoryName,
          styleName: item.styleName,
          size: item.size,
          hasEmbroidery: Boolean(item.embroideryText),
          line: effectiveLine,
          gender,
        });
        const unitPrice = priceDetails.finalPrice;
        return {
          ...item,
          styleGender: gender,
          unitPrice,
          totalPrice: unitPrice * Math.max(1, item.quantity),
        };
      });
    });
  }

  async function handleSubmit(values: QuotationFormSchema) {
    if (!items || items.length === 0) return;

    const missingGender = items.some(
      (it) => isSharedGenderStyle(it.styleName) && !it.styleGender
    );
    if (missingGender) {
      toast.error("Por favor selecciona si la pijama es para Hombre o Mujer antes de continuar.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await submitQuotation(values, items);
      if (sourceRef.current === "draft") {
        clearCustomizationDraft();
      }
      if (sourceRef.current === "cart") {
        clearCart();
      }
      setResult(response);
    } finally {
      setSubmitting(false);
    }
  }

  if (items === undefined) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-4">
        <p className="text-muted-foreground">
          No encontramos ningún producto para cotizar. Vuelve al catálogo para elegir uno.
        </p>
      </div>
    );
  }

  if (result) {
    return <QuotationSuccess whatsappLink={result.whatsappLink} />;
  }

  const total = items.reduce((acc, i) => acc + i.totalPrice, 0);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <nav className="text-xs text-muted-foreground mb-3">
        Inicio / <span className="text-foreground">Cotización</span>
      </nav>
      <h1 className="font-heading text-3xl text-foreground mb-1">Solicita tu cotización</h1>
      <p className="text-muted-foreground mb-6">
        Completa tus datos y te contactaremos por WhatsApp.
      </p>

      <BlackDaysPromoNotice compact className="mb-5" />

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_280px] gap-8">
        <QuotationForm onSubmit={handleSubmit} submitting={submitting} />
        <div className="flex flex-col gap-4">
          {items.map((item, i) => (
            <OrderSummaryCard
              key={i}
              item={item}
              onGenderChange={(gender) => handleItemGenderChange(i, gender)}
            />
          ))}
          <div className="rounded-xl border border-border bg-card p-5 text-sm space-y-2">
            <div className="flex items-center justify-between text-muted-foreground text-xs">
              <span>Total de prendas:</span>
              <span className="font-medium text-foreground">
                {items.reduce((acc, i) => acc + i.quantity, 0)}{" "}
                {items.reduce((acc, i) => acc + i.quantity, 0) === 1 ? "unidad" : "unidades"}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1.5 border-t border-border">
              <span className="font-semibold text-foreground">Total estimado:</span>
              <span className="font-heading text-lg font-bold text-foreground">
                ${total.toLocaleString("es-CO")} COP
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">
              El valor final y tiempos de entrega se confirman por WhatsApp.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}