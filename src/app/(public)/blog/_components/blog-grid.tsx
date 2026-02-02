"use client";

import { useMemo, useState } from "react";
import type { BlogPostPreview } from "@/lib/blog/get-posts";
import { BlogCard } from "./blog-card";
import { CategoryTabs } from "./category-tabs";
import { Pagination } from "./pagination";

interface BlogGridProps {
  posts: BlogPostPreview[];
  categories: string[];
}

const POSTS_PER_PAGE = 9;

/**
 * Blog grid with client-side filtering and pagination.
 *
 * Manages filter and pagination state locally.
 * Renders magazine-style layout with featured first post.
 */
export function BlogGrid({ posts, categories }: BlogGridProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Filter posts by category
  const filteredPosts = useMemo(() => {
    if (!selectedCategory) return posts;
    return posts.filter((post) => post.categories.includes(selectedCategory));
  }, [posts, selectedCategory]);

  // Calculate pagination
  const totalPages = Math.ceil(filteredPosts.length / POSTS_PER_PAGE);
  const startIndex = (currentPage - 1) * POSTS_PER_PAGE;
  const paginatedPosts = filteredPosts.slice(
    startIndex,
    startIndex + POSTS_PER_PAGE
  );

  // Reset to page 1 when filter changes
  const handleCategoryChange = (category: string | null) => {
    setSelectedCategory(category);
    setCurrentPage(1);
  };

  // Handle page change
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // Scroll to top of grid
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (posts.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-lg text-muted-foreground">No blog posts yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Category filter tabs */}
      <CategoryTabs
        categories={categories}
        selectedCategory={selectedCategory}
        onCategoryChange={handleCategoryChange}
      />

      {/* Results count */}
      <p className="text-sm text-muted-foreground">
        {filteredPosts.length} {filteredPosts.length === 1 ? "post" : "posts"}
        {selectedCategory && " in this category"}
      </p>

      {/* Posts grid */}
      {paginatedPosts.length > 0 ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {paginatedPosts.map((post, index) => (
            <BlogCard
              key={post.slug}
              post={post}
              variant={index === 0 && currentPage === 1 ? "featured" : "default"}
            />
          ))}
        </div>
      ) : (
        <div className="py-12 text-center">
          <p className="text-lg text-muted-foreground">
            No posts found in this category.
          </p>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pt-8">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        </div>
      )}
    </div>
  );
}
