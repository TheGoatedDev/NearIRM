import type { BlogPost } from "./get-posts";

/**
 * Get related posts based on shared categories.
 *
 * Logic:
 * 1. Filter out the current post
 * 2. Score each candidate by shared category count
 * 3. Sort by score (desc), then by date (desc)
 * 4. Return top `limit` posts with score > 0
 * 5. If fewer than `limit` with shared categories, return whatever matches
 *
 * @param currentSlug - Slug of the current post
 * @param allPosts - Array of all blog posts
 * @param limit - Maximum number of related posts to return (default: 3)
 * @returns Array of related posts
 */
export function getRelatedPosts(
  currentSlug: string,
  allPosts: BlogPost[],
  limit = 3
): BlogPost[] {
  // Find the current post to get its categories
  const currentPost = allPosts.find((post) => post.slug === currentSlug);
  if (!currentPost) {
    return [];
  }

  const currentCategories = new Set(currentPost.categories);

  // Score candidates by shared categories
  const scoredPosts = allPosts
    .filter((post) => post.slug !== currentSlug && post.published)
    .map((post) => {
      // Count shared categories
      const sharedCount = post.categories.filter((cat) =>
        currentCategories.has(cat)
      ).length;

      return {
        post,
        score: sharedCount,
      };
    })
    // Only include posts with at least one shared category
    .filter((item) => item.score > 0)
    // Sort by score (desc), then by date (desc)
    .sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return b.post.date.getTime() - a.post.date.getTime();
    });

  // Return top `limit` posts
  return scoredPosts.slice(0, limit).map((item) => item.post);
}
