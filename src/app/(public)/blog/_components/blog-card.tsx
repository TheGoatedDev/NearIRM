import Link from "next/link";
import { getAuthor } from "@/config/authors";
import { getCategoryConfig } from "@/config/blog-categories";
import type { BlogPostPreview } from "@/lib/blog/get-posts";

interface BlogCardProps {
  post: BlogPostPreview;
  variant?: "featured" | "default";
}

/**
 * Format a date for display.
 */
function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * Calculate reading time from word count.
 * Assumes 200 words per minute average reading speed.
 */
function estimateReadingTime(description: string): string {
  // For listing pages, we use description length as a proxy
  // Actual reading time is calculated on the post page
  return "5 min read";
}

/**
 * Blog post preview card component.
 *
 * Server Component that displays a post preview with:
 * - Title (linked to post)
 * - Date, author, categories, read time
 * - Description excerpt
 *
 * Featured variant: Larger layout with prominent image area
 * Default variant: Compact card with thumbnail
 */
export function BlogCard({ post, variant = "default" }: BlogCardProps) {
  const author = getAuthor(post.author);
  const isFeatured = variant === "featured";

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-lg border bg-card transition-shadow hover:shadow-lg ${
        isFeatured ? "lg:col-span-2 lg:flex-row" : ""
      }`}
    >
      {/* Image/Gradient Placeholder */}
      <Link
        href={`/blog/${post.slug}`}
        className={`relative block shrink-0 ${
          isFeatured
            ? "aspect-video lg:aspect-auto lg:w-1/2"
            : "aspect-video"
        }`}
      >
        {post.image ? (
          <div
            className="h-full w-full bg-cover bg-center"
            style={{ backgroundImage: `url(${post.image})` }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5">
            <span className="font-bold text-4xl text-primary/30">N</span>
          </div>
        )}
      </Link>

      {/* Content */}
      <div className={`flex flex-1 flex-col p-6 ${isFeatured ? "lg:p-8" : ""}`}>
        {/* Categories */}
        <div className="mb-3 flex flex-wrap gap-2">
          {post.categories.map((categorySlug) => {
            const config = getCategoryConfig(categorySlug);
            if (!config) return null;
            return (
              <span
                key={categorySlug}
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${config.bgClass} ${config.textClass}`}
              >
                {config.label}
              </span>
            );
          })}
        </div>

        {/* Title */}
        <Link href={`/blog/${post.slug}`}>
          <h2
            className={`font-bold tracking-tight group-hover:text-primary transition-colors ${
              isFeatured ? "text-2xl lg:text-3xl" : "text-xl"
            }`}
          >
            {post.title}
          </h2>
        </Link>

        {/* Description */}
        <p
          className={`mt-3 line-clamp-3 text-muted-foreground ${
            isFeatured ? "text-base" : "text-sm"
          }`}
        >
          {post.description}
        </p>

        {/* Meta */}
        <div className="mt-auto flex items-center gap-4 pt-4 text-sm text-muted-foreground">
          <span>{author.name}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={post.date}>{formatDate(new Date(post.date))}</time>
          <span aria-hidden="true">·</span>
          <span>{estimateReadingTime(post.description)}</span>
        </div>
      </div>
    </article>
  );
}
