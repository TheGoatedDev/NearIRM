import Link from "next/link";
import { getCategoryConfig } from "@/config/blog-categories";
import type { BlogPost } from "@/lib/blog/get-posts";

interface RelatedPostsProps {
  posts: BlogPost[];
}

/**
 * Format a date for display.
 */
function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * Related posts section component.
 *
 * Displays up to 3 related posts in a horizontal row.
 * Responsive: 1 column on mobile, 3 columns on desktop.
 * Only renders if posts array is not empty.
 */
export function RelatedPosts({ posts }: RelatedPostsProps) {
  if (posts.length === 0) {
    return null;
  }

  return (
    <section className="mt-16 border-t pt-12">
      <h2 className="mb-8 font-bold text-2xl">Related Posts</h2>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {posts.map((post) => (
          <article
            key={post.slug}
            className="group rounded-lg border bg-card p-4 transition-shadow hover:shadow-md"
          >
            {/* Category */}
            {post.categories[0] && (
              <div className="mb-2">
                {(() => {
                  const config = getCategoryConfig(post.categories[0]);
                  if (!config) return null;
                  return (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${config.bgClass} ${config.textClass}`}
                    >
                      {config.label}
                    </span>
                  );
                })()}
              </div>
            )}

            {/* Title */}
            <Link href={`/blog/${post.slug}`}>
              <h3 className="line-clamp-2 font-semibold text-lg transition-colors group-hover:text-primary">
                {post.title}
              </h3>
            </Link>

            {/* Date */}
            <time
              dateTime={post.date.toISOString()}
              className="mt-2 block text-muted-foreground text-sm"
            >
              {formatDate(post.date)}
            </time>
          </article>
        ))}
      </div>
    </section>
  );
}
