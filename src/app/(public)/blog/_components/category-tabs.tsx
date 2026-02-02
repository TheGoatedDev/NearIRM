"use client";

import { BLOG_CATEGORIES } from "@/config/blog-categories";

interface CategoryTabsProps {
  categories: string[];
  selectedCategory: string | null;
  onCategoryChange: (category: string | null) => void;
}

/**
 * Client-side category filter tabs.
 *
 * Displays horizontal scrollable row of pill buttons for filtering blog posts.
 * "All" button resets filter (passes null).
 * Active category has distinct styling (filled vs outline).
 */
export function CategoryTabs({
  categories,
  selectedCategory,
  onCategoryChange,
}: CategoryTabsProps) {
  return (
    <div className="flex flex-wrap gap-2 overflow-x-auto pb-2 md:pb-0">
      {/* All posts button */}
      <button
        onClick={() => onCategoryChange(null)}
        className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
          selectedCategory === null
            ? "bg-primary text-primary-foreground"
            : "border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
        }`}
        type="button"
      >
        All
      </button>

      {/* Category buttons */}
      {categories.map((categorySlug) => {
        const config = BLOG_CATEGORIES[categorySlug as keyof typeof BLOG_CATEGORIES];
        if (!config) return null;

        const isActive = selectedCategory === categorySlug;

        return (
          <button
            key={categorySlug}
            onClick={() => onCategoryChange(categorySlug)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              isActive
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
            type="button"
          >
            {config.label}
          </button>
        );
      })}
    </div>
  );
}
