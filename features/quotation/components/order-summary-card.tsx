import Image from "next/image";
import { ImageOff } from "lucide-react";
import type { QuotationItemDraft } from "../types";
import { isSharedGenderStyle, type StyleGender } from "@/features/product-detail/utils/price-helpers";

interface OrderSummaryCardProps {
  item: QuotationItemDraft;
  onGenderChange?: (gender: StyleGender) => void;
}

export function OrderSummaryCard({ item, onGenderChange }: OrderSummaryCardProps) {
  const showGenderSelector = isSharedGenderStyle(item.styleName) && Boolean(onGenderChange);
  const genderLabel =
    item.styleGender === "hombre" ? "Hombre" : item.styleGender === "mujer" ? "Mujer" : null;

  const chips = [
    item.styleName ? `Estilo: ${item.styleName}` : null,
    genderLabel ? `Para: ${genderLabel}` : null,
    `Talla ${item.size}`,
    item.baseColor ? `Color: ${item.baseColor}` : null,
    item.customizationLabels?.tela,
    item.customizationLabels?.color,
    item.customizationLabels?.estampado,
    item.customizationLabels?.bordado,
  ].filter(Boolean);

  const unitPrice =
    item.unitPrice && item.unitPrice > 0
      ? item.unitPrice
      : Math.round(item.totalPrice / Math.max(1, item.quantity));

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <p className="text-sm font-medium text-foreground mb-3">Tu pedido</p>
      <div className="flex gap-3">
        <div className="h-16 w-16 rounded-lg bg-secondary flex items-center justify-center shrink-0 overflow-hidden">
          {item.image ? (
            <Image
              src={item.image}
              alt={item.productName}
              width={64}
              height={64}
              className="h-full w-full object-cover"
              unoptimized
            />
          ) : (
            <ImageOff className="h-5 w-5 text-muted-foreground" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground truncate">{item.productName}</p>
          <div className="flex flex-wrap gap-1 mt-1">
            {chips.map((chip, i) => (
              <span key={i} className="text-[10px] bg-secondary text-foreground rounded-full px-2 py-0.5">
                {chip}
              </span>
            ))}
          </div>
          {item.embroideryText && (
            <p className="text-xs text-muted-foreground mt-1">
              Bordado: &quot;{item.embroideryText}&quot;
            </p>
          )}
        </div>
      </div>

      {showGenderSelector && (
        <div className="mt-4 pt-3 border-t border-border/60">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-foreground">
              ¿Para quién es esta pijama?
            </span>
            {!item.styleGender && (
              <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                Requerido
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Selección Hombre o Mujer">
            {(["mujer", "hombre"] as const).map((g) => {
              const selected = item.styleGender === g;
              return (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onGenderChange?.(g)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    selected
                      ? "bg-brand-gold text-brand-gold-foreground border-brand-gold shadow-2xs font-bold"
                      : "bg-background border-border text-foreground hover:border-brand-gold/60"
                  }`}
                >
                  {g === "mujer" ? "Mujer" : "Hombre"}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="border-t border-border mt-4 pt-3 space-y-1.5 text-xs">
        <div className="flex items-center justify-between text-muted-foreground">
          <span>Valor unitario:</span>
          <span className="font-semibold text-foreground">${unitPrice.toLocaleString("es-CO")} COP</span>
        </div>
        <div className="flex items-center justify-between text-muted-foreground">
          <span>Cantidad:</span>
          <span className="font-medium text-foreground">{item.quantity}</span>
        </div>
        <div className="flex items-center justify-between pt-1.5 border-t border-border/60">
          <span className="font-medium text-foreground">Subtotal línea:</span>
          <span className="font-heading text-base font-bold text-foreground">
            ${item.totalPrice.toLocaleString("es-CO")} COP
          </span>
        </div>
      </div>
      <p className="text-[10px] text-muted-foreground mt-2">
        Te contactaremos para confirmar detalles y valor final.
      </p>
    </div>
  );
}