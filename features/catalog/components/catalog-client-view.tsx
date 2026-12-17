"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CatalogProductGrid } from "./catalog-product-grid";
import { CatalogFilterSidebar } from "./catalog-filter-sidebar";
import { CatalogFilterDrawer } from "./catalog-filter-drawer";
import { ActiveFilterChips } from "./active-filter-chips";
import { CatalogToolbar } from "./catalog-toolbar";
import { countActiveFilters, parseFilterList } from "../filter-utils";
import type { ApiCategory } from "../services/catalog.service";
import type { CatalogProductItem, CatalogSearchParams, SortOption } from "../types";
import { sortSizes } from "@/lib/sizes";

const PAGE_SIZE = 12;

interface CatalogClientViewProps {
  products: CatalogProductItem[];
  categories: ApiCategory[];
  featuredIds: string[];
}

function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function applySort(products: CatalogProductItem[], sort?: SortOption): CatalogProductItem[] {
  const list = [...products];
  if (sort === "precio-asc") return list.sort((a, b) => a.price - b.price);
  if (sort === "precio-desc") return list.sort((a, b) => b.price - a.price);
  if (sort === "nombre") return list.sort((a, b) => a.name.localeCompare(b.name));
  return list;
}

export function CatalogClientView({
  products,
  categories,
  featuredIds,
}: CatalogClientViewProps) {
  const searchParams = useSearchParams();

  const params: CatalogSearchParams = useMemo(
    () => ({
      categoria: searchParams.get("categoria") || undefined,
      talla: searchParams.get("talla") || undefined,
      color: searchParams.get("color") || undefined,
      buscar: searchParams.get("buscar") || undefined,
      precioMin: searchParams.get("precioMin") || undefined,
      precioMax: searchParams.get("precioMax") || undefined,
      orden: (searchParams.get("orden") as SortOption | null) || undefined,
    }),
    [searchParams]
  );

  const requestedPage = Math.max(
    1,
    Number.parseInt(searchParams.get("page") ?? "1", 10) || 1
  );

  // Opciones de filtro calculadas sobre productos filtrados por categoría y búsqueda
  const filterOptions = useMemo(() => {
    let base = products;

    const categorySlugs = parseFilterList(params.categoria).map((s) => s.toLowerCase());
    if (categorySlugs.length > 0) {
      base = base.filter((p) =>
        p.categories.some((c) => categorySlugs.includes((c.slug || "").toLowerCase()))
      );
    }

    if (params.buscar) {
      const term = normalizeSearch(params.buscar);
      if (term) {
        base = base.filter((p) => {
          const haystack = [
            p.name,
            p.categoryName,
            p.styleName ?? "",
            ...p.categories.map((c) => c.name),
            ...p.colors.map((c) => c.name),
          ]
            .map(normalizeSearch)
            .join(" ");
          return haystack.includes(term);
        });
      }
    }

    const rawSizes = [
      ...new Set(
        base
          .flatMap((p) => p.sizes)
          .map((s) => (s.trim().toUpperCase() === "XXL" ? "2XL" : s))
      ),
    ];
    const sizes = sortSizes(rawSizes);

    const colorMap = new Map<string, { hex: string; label: string }>();
    base.forEach((p) =>
      p.colors.forEach((c) => {
        const key = c.hex.toLowerCase();
        if (!colorMap.has(key)) colorMap.set(key, { hex: c.hex, label: c.name });
      })
    );
    const colors = [...colorMap.values()].sort((a, b) => a.label.localeCompare(b.label));

    const prices = base.map((p) => p.price);
    const priceMin = prices.length ? Math.min(...prices) : 0;
    const priceMax = prices.length ? Math.max(...prices) : 1;

    return { sizes, colors, priceMin, priceMax };
  }, [products, params.categoria, params.buscar]);

  const orderedProducts = useMemo(() => {
    let adapted = products;

    const categorySlugs = parseFilterList(params.categoria).map((slug) => slug.toLowerCase());
    if (categorySlugs.length > 0) {
      adapted = adapted.filter((p) =>
        p.categories.some((c) => categorySlugs.includes((c.slug || "").toLowerCase()))
      );
    }

    if (params.buscar) {
      const term = normalizeSearch(params.buscar);
      if (term) {
        adapted = adapted.filter((p) => {
          const haystack = [
            p.name,
            p.categoryName,
            p.styleName ?? "",
            ...p.categories.map((c) => c.name),
            ...p.colors.map((c) => c.name),
          ]
            .map(normalizeSearch)
            .join(" ");
          return haystack.includes(term);
        });
      }
    }

    const sizeList = parseFilterList(params.talla).map((size) => size.toLowerCase());
    if (sizeList.length > 0) {
      adapted = adapted.filter((p) => p.sizes.some((s) => sizeList.includes(s.toLowerCase())));
    }

    const colorList = parseFilterList(params.color).map((color) => color.toLowerCase());
    if (colorList.length > 0) {
      adapted = adapted.filter((p) =>
        p.colors.some((c) => colorList.includes(c.name.toLowerCase()))
      );
    }

    if (params.precioMin) {
      const min = Number(params.precioMin);
      if (!Number.isNaN(min)) adapted = adapted.filter((p) => p.price >= min);
    }
    if (params.precioMax) {
      const max = Number(params.precioMax);
      if (!Number.isNaN(max)) adapted = adapted.filter((p) => p.price <= max);
    }

    const sorted = applySort(adapted, params.orden);
    const featuredOrder = new Map(featuredIds.map((id, index) => [id, index]));
    return [...sorted].sort((a, b) => {
      const aIndex = featuredOrder.get(a.id);
      const bIndex = featuredOrder.get(b.id);
      if (aIndex !== undefined && bIndex !== undefined) return aIndex - bIndex;
      if (aIndex !== undefined) return -1;
      if (bIndex !== undefined) return 1;
      return 0;
    });
  }, [products, featuredIds, params]);

  const totalProducts = orderedProducts.length;
  const pageCount = Math.max(1, Math.ceil(totalProducts / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  const pageProducts = orderedProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const activeFilterCount = countActiveFilters(params);
  const primaryCategorySlug = parseFilterList(params.categoria)[0];
  const filterStateKey = Object.entries(params)
    .filter(([, value]) => value)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");

  const queryForPage = (target: number) => {
    const q = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value) q.set(key, value);
    }
    q.set("page", String(target));
    return `/catalogo?${q.toString()}`;
  };

  return (
    <div className="flex flex-col lg:flex-row gap-8">
      <CatalogFilterDrawer
        key={filterStateKey}
        categories={categories}
        sizes={filterOptions.sizes}
        colors={filterOptions.colors}
        priceMin={filterOptions.priceMin}
        priceMax={filterOptions.priceMax}
        current={params}
        activeCount={activeFilterCount}
      />

      <div className="hidden lg:block">
        <CatalogFilterSidebar
          categories={categories}
          sizes={filterOptions.sizes}
          colors={filterOptions.colors}
          priceMin={filterOptions.priceMin}
          priceMax={filterOptions.priceMax}
          current={params}
        />
      </div>

      <div className="flex-1">
        <CatalogToolbar current={params} resultCount={totalProducts} />

        <ActiveFilterChips
          current={params}
          categories={categories}
          colors={filterOptions.colors}
        />

        {pageProducts.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-16">
            No encontramos productos con esos filtros. Intenta ajustar tu búsqueda.
          </p>
        ) : (
          <>
            <CatalogProductGrid
              products={pageProducts}
              categorySlug={primaryCategorySlug}
            />

            {pageCount > 1 && (
              <nav className="flex items-center justify-center gap-4 mt-10" aria-label="Paginación">
                {page > 1 ? (
                  <Link
                    href={queryForPage(page - 1)}
                    prefetch={false}
                    className="h-9 px-4 inline-flex items-center justify-center rounded-md border border-border bg-card text-sm text-foreground hover:border-primary transition-colors"
                  >
                    ← Anterior
                  </Link>
                ) : (
                  <span className="h-9 px-4 inline-flex items-center justify-center rounded-md border border-border text-sm text-muted-foreground opacity-50 cursor-not-allowed">
                    ← Anterior
                  </span>
                )}

                <span className="text-sm text-muted-foreground">
                  Página {page} de {pageCount}
                </span>

                {page < pageCount ? (
                  <Link
                    href={queryForPage(page + 1)}
                    prefetch={false}
                    className="h-9 px-4 inline-flex items-center justify-center rounded-md border border-border bg-card text-sm text-foreground hover:border-primary transition-colors"
                  >
                    Siguiente →
                  </Link>
                ) : (
                  <span className="h-9 px-4 inline-flex items-center justify-center rounded-md border border-border text-sm text-muted-foreground opacity-50 cursor-not-allowed">
                    Siguiente →
                  </span>
                )}
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}
