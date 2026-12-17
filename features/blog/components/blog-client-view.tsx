"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { BlogCategoryTabs } from "./blog-category-tabs";
import { BlogPostCard } from "./blog-post-card";
import { Reveal } from "@/components/shared/reveal";
import type { BlogPostPreview } from "../types";

interface BlogClientViewProps {
  categories: string[];
  posts: BlogPostPreview[];
}

export function BlogClientView({ categories, posts }: BlogClientViewProps) {
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get("categoria") || undefined;

  const filteredPosts = useMemo(() => {
    if (!activeCategory) return posts;
    return posts.filter((p) => p.category === activeCategory);
  }, [posts, activeCategory]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <BlogCategoryTabs categories={categories} active={activeCategory} />

      {filteredPosts.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-16">
          Sin artículos en esta categoría todavía.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-8">
          {filteredPosts.map((post, i) => (
            <Reveal key={post.slug} delay={Math.min(i * 100, 500)}>
              <BlogPostCard post={post} />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}
