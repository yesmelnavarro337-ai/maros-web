import { Suspense } from "react";
import { PageHeroSection } from "@/components/shared/page-hero-section";
import { BlogClientView } from "@/features/blog/components/blog-client-view";
import { getBlogCategories, getBlogPosts } from "@/features/blog/services/blog.service";
import { getPageHeader } from "@/features/page-headers/services/page-headers.service";

export const revalidate = 300;

export const metadata = {
  title: "Blog",
  description: "Consejos, inspiración y todo sobre pijamas personalizadas.",
};

export default async function BlogPage() {
  const [categories, posts, header] = await Promise.all([
    getBlogCategories(),
    getBlogPosts(),
    getPageHeader("blog"),
  ]);

  return (
    <>
      <PageHeroSection
        header={header}
        fallback={{
          title: "Blog",
          subtitle: "Consejos, inspiración y todo sobre pijamas personalizadas.",
        }}
      />
      <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-8 min-h-[320px]" />}>
        <BlogClientView categories={categories} posts={posts} />
      </Suspense>
    </>
  );
}