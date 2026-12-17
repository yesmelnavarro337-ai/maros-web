import { Suspense } from "react";
import { CatalogClientView } from "@/features/catalog/components/catalog-client-view";
import { CatalogProductGridSkeleton } from "@/features/catalog/components/catalog-product-grid";
import {
  getCatalogProducts,
  getCategories,
  getFeaturedCatalog,
} from "@/features/catalog/services/catalog.service";
import { buildMetadata } from "@/lib/seo";
import { JsonLd, breadcrumbJsonLd } from "@/lib/seo/json-ld";

export const revalidate = 300;

export const metadata = buildMetadata({
  title: "Catálogo",
  description:
    "Explora nuestro catálogo completo de pijamas personalizadas — para mujer, hombre, niños, parejas y familia.",
  path: "/catalogo",
});

export default async function CatalogoPage() {
  const [products, categories, featured] = await Promise.all([
    getCatalogProducts({}),
    getCategories(),
    getFeaturedCatalog(),
  ]);

  const featuredIds = featured.map((p) => p.id);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <nav className="text-xs text-muted-foreground mb-3">
        Inicio / <span className="text-foreground">Catálogo</span>
      </nav>

      <JsonLd
        data={breadcrumbJsonLd([
          { label: "Inicio", href: "/" },
          { label: "Catálogo", href: "/catalogo" },
        ])}
      />

      <h1 className="font-heading text-3xl text-foreground">Catálogo</h1>
      <p className="text-muted-foreground mt-1 mb-6">
        Encuentra el estilo perfecto para ti y los que más amas.
      </p>

      <Suspense fallback={<CatalogProductGridSkeleton count={12} />}>
        <CatalogClientView
          products={products}
          categories={categories}
          featuredIds={featuredIds}
        />
      </Suspense>
    </div>
  );
}