"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { GalleryGrid } from "./gallery-grid";
import { GALLERY_CATEGORIES } from "../types";
import type { GalleryCategory, GalleryImageItem } from "../types";

interface GalleryClientViewProps {
  images: GalleryImageItem[];
}

export function GalleryClientView({ images }: GalleryClientViewProps) {
  const searchParams = useSearchParams();
  const categoria = searchParams.get("categoria");
  const activeCategory = GALLERY_CATEGORIES.includes(categoria as GalleryCategory)
    ? (categoria as GalleryCategory)
    : undefined;

  const filteredImages = useMemo(() => {
    if (!activeCategory) return images;
    return images.filter((img) => img.category === activeCategory);
  }, [images, activeCategory]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-wrap gap-2 mb-6">
        <Link
          href="/galeria"
          prefetch={false}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-sm transition-colors",
            !activeCategory
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-secondary-foreground hover:bg-secondary/70"
          )}
        >
          Todas
        </Link>
        {GALLERY_CATEGORIES.map((cat) => (
          <Link
            key={cat}
            href={`/galeria?categoria=${encodeURIComponent(cat)}`}
            prefetch={false}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-sm transition-colors",
              activeCategory === cat
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground hover:bg-secondary/70"
            )}
          >
            {cat}
          </Link>
        ))}
      </div>

      {filteredImages.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-16">
          Sin imágenes en esta categoría todavía.
        </p>
      ) : (
        <GalleryGrid images={filteredImages} />
      )}
    </div>
  );
}
