import { blog } from '@/.source/server';
import type { TOCItemType } from 'fumadocs-core/toc';
import type { MDXContent } from 'mdx/types';

/**
 * Raw blog entry type from fumadocs-mdx.
 */
type BlogEntry = (typeof blog)[number];

/**
 * Blog post type with computed fields.
 */
export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  date: Date;
  author: string;
  categories: string[];
  image?: string;
  published: boolean;
  /** MDX content component */
  body: MDXContent;
  /** Table of contents */
  toc: TOCItemType[];
  /** Function to get raw text for reading time calculation */
  getRawText: () => Promise<string>;
}

/**
 * Transform raw blog entry to BlogPost.
 */
function transformPost(post: BlogEntry): BlogPost {
  return {
    slug: post.info.path.replace(/\.mdx?$/, ''),
    title: post.title,
    description: post.description,
    date: post.date,
    author: post.author,
    categories: post.categories,
    image: post.image,
    published: post.published ?? true,
    body: post.body,
    toc: post.toc,
    getRawText: () => post.getText('raw'),
  };
}

/**
 * Get all published blog posts sorted by date (newest first).
 */
export function getAllPosts(): BlogPost[] {
  return blog
    .map(transformPost)
    .filter((post) => post.published)
    .sort((a, b) => b.date.getTime() - a.date.getTime());
}

/**
 * Get a single blog post by slug.
 */
export function getPostBySlug(slug: string): BlogPost | undefined {
  const post = blog.find((p) => p.info.path.replace(/\.mdx?$/, '') === slug);
  if (!post) return undefined;
  const transformed = transformPost(post);
  return transformed.published ? transformed : undefined;
}

/**
 * Get all posts in a specific category.
 */
export function getPostsByCategory(category: string): BlogPost[] {
  return getAllPosts().filter((post) => post.categories.includes(category));
}

/**
 * Get all unique categories from published posts.
 */
export function getAllCategories(): string[] {
  const categories = new Set<string>();
  for (const post of getAllPosts()) {
    for (const cat of post.categories) {
      categories.add(cat);
    }
  }
  return Array.from(categories).sort();
}

/**
 * Serializable blog post preview for client components.
 * Excludes functions that can't be passed to Client Components.
 */
export interface BlogPostPreview {
  slug: string;
  title: string;
  description: string;
  /** ISO date string for serialization */
  date: string;
  author: string;
  categories: string[];
  image?: string;
}

/**
 * Convert BlogPost to serializable preview for client components.
 */
export function toPostPreview(post: BlogPost): BlogPostPreview {
  return {
    slug: post.slug,
    title: post.title,
    description: post.description,
    date: post.date.toISOString(),
    author: post.author,
    categories: post.categories,
    image: post.image,
  };
}

/**
 * Get all posts as serializable previews for client components.
 */
export function getAllPostPreviews(): BlogPostPreview[] {
  return getAllPosts().map(toPostPreview);
}
