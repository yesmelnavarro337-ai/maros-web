import { Suspense } from "react";
import { PageHeroSection } from "@/components/shared/page-hero-section";
import { GalleryClientView } from "@/features/gallery/components/gallery-client-view";
import { getGalleryImages } from "@/features/gallery/services/gallery.service";
import { getPageHeader } from "@/features/page-headers/services/page-headers.service";

export const revalidate = 300;

export const metadata = {
  title: "Galería",
  description: "Momentos especiales con Maro's Pijamas.",
};

export default async function GaleriaPage() {
  const [images, header] = await Promise.all([
    getGalleryImages(),
    getPageHeader("gallery"),
  ]);

  return (
    <>
      <PageHeroSection
        header={header}
        fallback={{
          title: "Galería",
          subtitle: "Momentos especiales con Maro's Pijamas.",
        }}
      />
      <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-8 min-h-[320px]" />}>
        <GalleryClientView images={images} />
      </Suspense>
    </>
  );
}