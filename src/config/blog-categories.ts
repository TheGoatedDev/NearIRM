/**
 * Blog category definitions with styling metadata.
 *
 * Each category has a unique slug that is referenced in blog post frontmatter.
 * Colors use Tailwind classes with dark mode support.
 */
export interface BlogCategoryConfig {
  label: string;
  slug: string;
  bgClass: string;
  textClass: string;
}

export const BLOG_CATEGORIES = {
  engineering: {
    label: "Engineering",
    slug: "engineering",
    bgClass: "bg-blue-100 dark:bg-blue-900/30",
    textClass: "text-blue-700 dark:text-blue-300",
  },
  product: {
    label: "Product",
    slug: "product",
    bgClass: "bg-purple-100 dark:bg-purple-900/30",
    textClass: "text-purple-700 dark:text-purple-300",
  },
  "incident-response": {
    label: "Incident Response",
    slug: "incident-response",
    bgClass: "bg-orange-100 dark:bg-orange-900/30",
    textClass: "text-orange-700 dark:text-orange-300",
  },
  company: {
    label: "Company",
    slug: "company",
    bgClass: "bg-emerald-100 dark:bg-emerald-900/30",
    textClass: "text-emerald-700 dark:text-emerald-300",
  },
} as const satisfies Record<string, BlogCategoryConfig>;

export type BlogCategory = keyof typeof BLOG_CATEGORIES;

/**
 * Get category config by slug.
 * Returns undefined if category not found.
 */
export function getCategoryConfig(
  slug: string
): BlogCategoryConfig | undefined {
  if (slug in BLOG_CATEGORIES) {
    return BLOG_CATEGORIES[slug as BlogCategory];
  }
  return undefined;
}

/**
 * Get all category slugs for validation.
 */
export function getAllCategorySlugs(): BlogCategory[] {
  return Object.keys(BLOG_CATEGORIES) as BlogCategory[];
}
