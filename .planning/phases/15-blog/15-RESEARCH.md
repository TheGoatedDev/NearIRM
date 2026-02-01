# Phase 15: Blog - Research

**Researched:** 2026-02-01
**Domain:** MDX blog with categories, RSS feed, and author attribution
**Confidence:** HIGH

## Summary

This research investigates how to build a magazine-style MDX blog with Content Collections, client-side category filtering, RSS feed generation, table of contents, and author attribution. The phase builds on existing infrastructure: Fumadocs already handles MDX compilation, the project has `schema-dts` for structured data, and Next.js provides built-in metadata and OG image generation.

The standard approach uses Content Collections (already planned in v1.2 stack) for type-safe MDX processing with Zod schema validation. Magazine layouts follow CSS Grid patterns with featured posts spanning multiple columns. RSS feeds use the `feed` npm package (more robust than `rss`, supporting multiple formats). Table of contents extraction uses rehype plugins during MDX compilation. Reading time is calculated automatically using word count utilities. Client-side filtering uses React useState without URL updates for instant category switching.

**Primary recommendation:** Use Content Collections with strict Zod schema validation, the `feed` npm package for RSS generation, and rehype plugins for TOC extraction. Implement magazine layout with CSS Grid/Tailwind utilities, client-side category filtering with useState, and auto-calculated reading time during content transformation.

## Standard Stack

The established libraries/tools for MDX blog systems in 2026:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@content-collections/core` | `latest` | Content processing engine | Active replacement for abandoned Contentlayer, Zod-based validation |
| `@content-collections/next` | `latest` | Next.js integration | Official adapter for App Router and RSC |
| `feed` | `^4.2.2` | RSS feed generation | Supports RSS, Atom, JSON formats (vs `rss` which only does RSS) |
| `reading-time` | `^1.5.0` | Reading time calculation | Standard word-count-based estimation, customizable WPM |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `@stefanprobst/rehype-extract-toc` | `latest` | Extract TOC from headings | Easiest TOC solution - exports as named component |
| `rehype-slug` | `^6.0.0` | Generate heading IDs | Required for TOC linking and anchor navigation |
| `rehype-pretty-code` | `latest` | Code block syntax highlighting | If blog posts include code examples |
| `@tailwindcss/typography` | Already installed | Prose styling for MDX | Already used in Fumadocs, apply to blog posts |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `feed` | `rss` | rss is simpler but only generates RSS format, not Atom/JSON |
| `reading-time` | Custom word count | Custom solution requires handling edge cases (code blocks, frontmatter) |
| `@stefanprobst/rehype-extract-toc` | `rehype-toc` (inline) | rehype-toc inserts TOC into content, not ideal for sidebar |
| Content Collections | Fumadocs MDX | Fumadocs MDX is for docs structure, Content Collections better for blog |

**Installation:**
```bash
# Content Collections already in package.json
# Add RSS and TOC tools
pnpm add feed reading-time rehype-slug @stefanprobst/rehype-extract-toc
```

## Architecture Patterns

### Recommended Project Structure
```
content/
├── blog/                    # MDX blog posts
│   ├── 2026-01-welcome.mdx
│   └── 2026-02-tips.mdx
src/
├── app/
│   └── (public)/
│       └── blog/
│           ├── page.tsx             # Magazine index with filtering
│           ├── [slug]/
│           │   ├── page.tsx         # Individual post with TOC
│           │   └── opengraph-image.tsx  # Dynamic OG images
│           └── _components/
│               ├── blog-card.tsx    # Post preview card
│               ├── category-tabs.tsx # Client-side filter tabs
│               ├── table-of-contents.tsx  # Sidebar TOC
│               └── related-posts.tsx
├── config/
│   ├── authors.ts               # Author registry with name, avatar, bio
│   └── blog-categories.ts       # Category definitions with colors
└── lib/
    └── blog/
        ├── get-posts.ts         # Query helpers for Content Collections
        ├── calculate-related.ts # Category-based related posts logic
        └── generate-rss.ts      # RSS feed generation
```

### Pattern 1: Content Collections Schema with Categories
**What:** Define strict Zod schema for blog post frontmatter with category validation and computed fields
**When to use:** Always - prevents build with invalid frontmatter, provides type safety
**Example:**
```typescript
// content-collections.ts
import { defineCollection, defineConfig } from "@content-collections/core";
import { compileMDX } from "@content-collections/mdx";
import readingTime from "reading-time";
import rehypeSlug from "rehype-slug";
import rehypeExtractToc from "@stefanprobst/rehype-extract-toc";

const categories = ["engineering", "product", "incident-response", "company"] as const;

const posts = defineCollection({
  name: "posts",
  directory: "content/blog",
  include: "**/*.mdx",
  schema: (z) => ({
    title: z.string().min(10).max(100),
    description: z.string().min(50).max(200), // 2-3 line excerpt
    date: z.coerce.date(),
    author: z.string(), // References authors.ts config
    categories: z.array(z.enum(categories)).min(1).max(3), // Soft limit enforced
    image: z.string().optional(), // Featured image, fallback to OG generation
    published: z.boolean().default(true),
  }),
  transform: async (document, context) => {
    const mdx = await compileMDX(context, document, {
      rehypePlugins: [rehypeSlug, rehypeExtractToc],
    });

    // Auto-calculate reading time
    const stats = readingTime(document.content);

    return {
      ...document,
      mdx,
      slug: document._meta.path,
      readingTime: Math.ceil(stats.minutes),
      tableOfContents: mdx.tableOfContents, // From rehypeExtractToc
    };
  },
});

export default defineConfig({
  collections: [posts],
});
```
**Source:** [Content Collections MDX Sample](https://www.content-collections.dev/samples/mdx), [Migrating Contentlayer to Content Collections](https://dub.co/blog/content-collections)

### Pattern 2: Magazine Layout with CSS Grid
**What:** Hero post spans 2 columns, smaller cards in grid below
**When to use:** Blog index page - creates visual hierarchy for latest content
**Example:**
```typescript
// app/(public)/blog/page.tsx
import { allPosts } from "content-collections";

export default function BlogPage() {
  const sortedPosts = allPosts
    .filter(p => p.published)
    .sort((a, b) => b.date.getTime() - a.date.getTime());

  const [featured, ...rest] = sortedPosts;

  return (
    <div>
      {/* Magazine grid: featured + cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
        <FeaturedPostCard post={featured} className="lg:col-span-2" />
        {rest.slice(0, 6).map(post => (
          <BlogCard key={post.slug} post={post} />
        ))}
      </div>
    </div>
  );
}
```
**CSS Grid pattern:**
```css
/* Magazine layout responsive grid */
.blog-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 2rem;
}

/* Featured post spans full width on mobile, 2 columns on desktop */
.featured-post {
  grid-column: 1 / -1;
}

@media (min-width: 1024px) {
  .blog-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .featured-post {
    grid-column: span 2;
  }
}
```
**Source:** [Tailwind CSS Grid Magazine Layouts](https://tryhoverify.com/blog/tailwind-css-grid-creating-complex-magazine-style-layouts/), [Pagedone Blog Sections](https://pagedone.io/blocks/marketing/blogs-news)

### Pattern 3: Client-Side Category Filtering
**What:** Filter posts instantly without URL change, reset with "All" tab
**When to use:** Blog index - keeps URL clean, avoids page reloads
**Example:**
```typescript
// app/(public)/blog/_components/category-tabs.tsx
"use client";
import { useState } from "react";

export function CategoryTabs({ categories }: { categories: string[] }) {
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="flex gap-2 overflow-x-auto">
      <button
        onClick={() => setSelected(null)}
        className={selected === null ? "active" : ""}
      >
        All
      </button>
      {categories.map(cat => (
        <button
          key={cat}
          onClick={() => setSelected(cat)}
          className={selected === cat ? "active" : ""}
        >
          {cat}
        </button>
      ))}
    </div>
  );
}

// app/(public)/blog/page.tsx (usage)
"use client"; // Page needs client for filtering state
import { useState } from "react";

export default function BlogPage() {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const filteredPosts = selectedCategory
    ? allPosts.filter(p => p.categories.includes(selectedCategory))
    : allPosts;

  return (
    <div>
      <CategoryTabs
        categories={categories}
        selected={selectedCategory}
        onSelect={setSelectedCategory}
      />
      <BlogGrid posts={filteredPosts} />
    </div>
  );
}
```
**Source:** [React Filter by Category](https://reacthustle.com/blog/react-filter-by-category), [MDN React Filtering](https://developer.mozilla.org/en-US/docs/Learn/Tools_and_testing/Client-side_JavaScript_frameworks/React_interactivity_filtering_conditional_rendering)

### Pattern 4: Table of Contents Sidebar
**What:** Extract headings during MDX compilation, render sticky sidebar TOC
**When to use:** Individual blog post pages - improves navigation for long articles
**Example:**
```typescript
// app/(public)/blog/[slug]/_components/table-of-contents.tsx
interface TOCItem {
  depth: number;
  value: string;
  id: string;
}

export function TableOfContents({ toc }: { toc: TOCItem[] }) {
  return (
    <nav className="sticky top-24 space-y-2">
      <h4 className="font-semibold text-sm">On this page</h4>
      <ul className="space-y-2 text-sm">
        {toc.map(item => (
          <li key={item.id} style={{ paddingLeft: `${(item.depth - 2) * 0.75}rem` }}>
            <a
              href={`#${item.id}`}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              {item.value}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// app/(public)/blog/[slug]/page.tsx
export default function BlogPost({ params }: { params: { slug: string } }) {
  const post = allPosts.find(p => p.slug === params.slug);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_250px] gap-8">
      <article className="prose dark:prose-invert">
        <h1>{post.title}</h1>
        <div className="mdx">{post.mdx}</div>
      </article>
      <aside>
        <TableOfContents toc={post.tableOfContents} />
      </aside>
    </div>
  );
}
```
**Source:** [Table of Contents for MDX with Next.js](https://www.cyishere.dev/blog/toc-for-mdx-with-nextjs), [How to Set Up TOC in MDX](https://www.nikolailehbr.ink/blog/mdx-table-of-contents/)

### Pattern 5: RSS Feed Generation
**What:** Generate RSS feed at build time with full article content
**When to use:** Always - enables RSS readers and content syndication
**Example:**
```typescript
// app/feed.xml/route.ts
import { Feed } from "feed";
import { allPosts } from "content-collections";

export async function GET() {
  const siteUrl = "https://irm.nearlunar.com";

  const feed = new Feed({
    title: "NearIRM Blog",
    description: "Incident response insights and product updates",
    id: siteUrl,
    link: siteUrl,
    language: "en",
    image: `${siteUrl}/og-image.png`,
    favicon: `${siteUrl}/favicon.ico`,
    copyright: `All rights reserved ${new Date().getFullYear()}, NearIRM`,
    feedLinks: {
      rss: `${siteUrl}/feed.xml`,
      atom: `${siteUrl}/feed.atom`,
      json: `${siteUrl}/feed.json`,
    },
  });

  allPosts
    .filter(p => p.published)
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .forEach(post => {
      feed.addItem({
        title: post.title,
        id: `${siteUrl}/blog/${post.slug}`,
        link: `${siteUrl}/blog/${post.slug}`,
        description: post.description,
        content: post.content, // Full article content (not excerpt-only)
        author: [{ name: post.author }],
        date: post.date,
        category: post.categories.map(cat => ({ name: cat })),
      });
    });

  return new Response(feed.rss2(), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
}
```
**Source:** [Next.js RSS Feed Generation](https://www.davegray.codes/posts/nextjs-how-to-build-an-rss-feed), [Adding RSS to Next.js App](https://blog.logrocket.com/adding-rss-feed-next-js-app/)

### Pattern 6: Related Posts by Category
**What:** Show 3-4 related posts at bottom based on shared categories
**When to use:** Individual post pages - increases engagement and session time
**Example:**
```typescript
// lib/blog/calculate-related.ts
export function getRelatedPosts(currentPost: Post, allPosts: Post[], limit = 3) {
  return allPosts
    .filter(p => p.slug !== currentPost.slug && p.published)
    .map(post => ({
      post,
      // Relevance score: count of shared categories
      relevance: post.categories.filter(cat =>
        currentPost.categories.includes(cat)
      ).length,
    }))
    .filter(item => item.relevance > 0) // Only posts with shared categories
    .sort((a, b) => {
      // Sort by relevance, then by date
      if (b.relevance !== a.relevance) return b.relevance - a.relevance;
      return b.post.date.getTime() - a.post.date.getTime();
    })
    .slice(0, limit)
    .map(item => item.post);
}
```
**Source:** [How to Build Related Posts Component](https://mxd.codes/articles/how-to-build-a-related-posts-component-for-your-react-blog)

### Pattern 7: Pagination with Query Params
**What:** Traditional page numbers via `?page=2` query parameter
**When to use:** Blog index - bookmarkable, SEO-friendly pagination
**Example:**
```typescript
// app/(public)/blog/page.tsx
const POSTS_PER_PAGE = 9; // Recommended: 6-12 posts per page

export default async function BlogPage({
  searchParams,
}: {
  searchParams?: { page?: string };
}) {
  const currentPage = Number(searchParams?.page) || 1;
  const totalPages = Math.ceil(allPosts.length / POSTS_PER_PAGE);

  const paginatedPosts = allPosts
    .filter(p => p.published)
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice((currentPage - 1) * POSTS_PER_PAGE, currentPage * POSTS_PER_PAGE);

  return (
    <div>
      <BlogGrid posts={paginatedPosts} />
      <Pagination currentPage={currentPage} totalPages={totalPages} />
    </div>
  );
}

// _components/pagination.tsx
export function Pagination({ currentPage, totalPages }: Props) {
  return (
    <div className="flex gap-2">
      {currentPage > 1 && (
        <Link href={`/blog?page=${currentPage - 1}`}>Previous</Link>
      )}
      {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
        <Link
          key={page}
          href={`/blog?page=${page}`}
          className={page === currentPage ? "font-bold" : ""}
        >
          {page}
        </Link>
      ))}
      {currentPage < totalPages && (
        <Link href={`/blog?page=${currentPage + 1}`}>Next</Link>
      )}
    </div>
  );
}
```
**Source:** [Next.js Search and Pagination](https://nextjs.org/learn/dashboard-app/adding-search-and-pagination), [Epic Next.js 15 Pagination](https://dev.to/strapi/epic-next-js-15-tutorial-part-8-search-and-pagination-in-nextjs-5449)

### Anti-Patterns to Avoid
- **URL-based category filtering:** Adds complexity (dynamic routes, SSG params) without benefit since filtering is instant client-side
- **Manual reading time in frontmatter:** Becomes stale when content edited, auto-calculation during build is more reliable
- **Separate author content files:** Overkill for simple attribution - config file sufficient unless building author archives
- **Inline TOC in content:** TOC should be in sidebar, not injected into article body
- **Excerpt-only RSS feeds:** Reduces subscriber value, full content preferred unless high bandwidth concern

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Reading time calculation | Custom word counter | `reading-time` npm package | Handles edge cases: code blocks, frontmatter removal, non-Latin scripts, customizable WPM |
| RSS feed XML generation | String templates | `feed` package | Handles escaping, validation, multiple formats (RSS/Atom/JSON), proper date formatting |
| TOC extraction from MDX | Regex parsing of MDX | `@stefanprobst/rehype-extract-toc` | Works at AST level, handles nested headings, provides proper structure, avoids brittle regex |
| Heading ID generation | Manual slugify function | `rehype-slug` | Handles duplicates, special characters, ensures unique IDs, integrates with TOC |
| MDX prose styling | Custom CSS per element | `@tailwindcss/typography` | Professional defaults, dark mode support, already configured in project |
| Category color coding | Hardcoded if/else | Category config with Tailwind variants | Maintainable, allows category additions without code changes |

**Key insight:** MDX content processing has mature rehype/remark plugin ecosystem. Use plugins for AST manipulation - they handle edge cases that regex-based solutions miss.

## Common Pitfalls

### Pitfall 1: Client Component Page Breaks Metadata Export
**What goes wrong:** Blog index or post pages need "use client" for filtering/interactivity, but `metadata` export is silently ignored. SEO metadata missing from HTML source. Google Search Console shows "Title not found."

**Why it happens:** Next.js `metadata` object can only be exported from Server Components. Adding "use client" to a page makes metadata exports invalid - no error shown, just silently ignored.

**How to avoid:**
1. Keep page.tsx as Server Component - pass data to client components as props
2. Structure blog index as:
   ```typescript
   // page.tsx (Server Component - exports metadata)
   export const metadata = { title: "Blog", description: "..." };

   export default function BlogPage() {
     return <BlogPageClient posts={allPosts} />;
   }

   // _components/blog-page-client.tsx
   "use client";
   export function BlogPageClient({ posts }) {
     const [filter, setFilter] = useState(null);
     // Client-side filtering logic
   }
   ```
3. For dynamic post pages, use `generateMetadata` function (works with Server Components)

**Warning signs:** View source shows no `<title>` or Open Graph tags, social previews broken, Google Search Console errors

**Source:** [PITFALLS.md - Pitfall 3](file:///Users/thomasburridge/Projects/Personal/near-irm/.planning/research/PITFALLS.md)

### Pitfall 2: Missing mdx-components.tsx Breaks Rendering
**What goes wrong:** MDX content doesn't render. Blank pages. Cryptic "Add 'use client' directive" errors that don't actually fix the problem.

**Why it happens:** `mdx-components.tsx` is **required** at project root (or `src/` root) for App Router MDX. Not optional - mandatory. Error messages don't mention the missing file.

**How to avoid:**
1. Create `src/mdx-components.tsx` immediately when setting up Content Collections:
   ```typescript
   import type { MDXComponents } from "mdx/types";

   export function useMDXComponents(components: MDXComponents): MDXComponents {
     return {
       // Add custom components here if needed
       ...components,
     };
   }
   ```
2. Test with a simple MDX file before building full blog
3. This applies to Content Collections too, not just @next/mdx

**Warning signs:** MDX files not rendering, "use client" errors on pages that shouldn't need client

**Source:** [PITFALLS.md - Pitfall 2](file:///Users/thomasburridge/Projects/Personal/near-irm/.planning/research/PITFALLS.md)

### Pitfall 3: Blog Posts Without Dates Break Trust and SEO
**What goes wrong:** Posts missing publication dates. Readers can't tell if content is current. Google values freshness signals - missing dates hurt rankings.

**Why it happens:** Frontmatter schema doesn't enforce required fields. Developers forget to add dates. Date formatting inconsistent.

**How to avoid:**
1. Make `date` required in Content Collections schema (see Pattern 1)
2. Use `z.coerce.date()` for automatic date parsing
3. Fail build if date missing - Zod validation prevents this
4. Display dates prominently on blog cards and post pages
5. Include `datePublished` and `dateModified` in JSON-LD structured data
6. Use `lastModified` in sitemap entries

**Warning signs:** Build succeeds with posts missing dates, schema doesn't validate required fields

**Source:** [PITFALLS.md - Pitfall 12](file:///Users/thomasburridge/Projects/Personal/near-irm/.planning/research/PITFALLS.md)

### Pitfall 4: Pagination Combined with Client Filtering Creates Confusion
**What goes wrong:** User filters to "Engineering" category on page 2, sees "No posts" because filtering and pagination state aren't coordinated. Or filtering shows 50 posts but pagination only shows 9.

**Why it happens:** Client-side filtering and server-side pagination state are independent. Filtering doesn't reset page number. Pagination count doesn't update based on filtered results.

**How to avoid:**
1. **Option A (Recommended):** Client-side filtering WITHOUT pagination - show all filtered results, or implement client-side pagination too
2. **Option B:** When category filter changes, reset to page 1 and recalculate pagination
3. Make filtering and pagination both client-side OR both server-side - don't mix
4. For v1.2, recommend: client-side filtering, no pagination (or show "Load more" instead)

**Warning signs:** Empty pages after filtering, pagination controls showing wrong numbers

### Pitfall 5: Featured Images Breaking OG Image Generation
**What goes wrong:** Some posts have `image` frontmatter, some don't. OG image generation fails for posts with images, or manual images aren't optimized for social sharing (wrong dimensions, file size).

**Why it happens:** Inconsistent handling of optional featured images. No validation of image paths or dimensions.

**How to avoid:**
1. Make `image` optional in schema (as shown in Pattern 1)
2. Dynamic OG image generation should check: if `image` exists and is valid, use it; otherwise generate text-based OG image
3. Validate image paths at build time (file exists check)
4. Document image requirements: 1200x630, under 1MB, .jpg or .png
5. Consider: always generate OG images from title, ignore `image` field for consistency

**Warning signs:** Some social previews work, others broken; 404s on OG images in production

### Pitfall 6: Category Color Coding Hardcoded in Components
**What goes wrong:** Adding new category requires updating components, Tailwind config, and multiple places in code. Color choices conflict. Inconsistent styling across blog cards, tags, and category tabs.

**Why it happens:** Colors defined inline with if/else or switch statements. No single source of truth for category metadata.

**How to avoid:**
1. Define categories in config file with colors, icons, descriptions:
   ```typescript
   // config/blog-categories.ts
   export const BLOG_CATEGORIES = {
     engineering: {
       label: "Engineering",
       color: "blue",
       bgClass: "bg-blue-100 dark:bg-blue-900",
       textClass: "text-blue-700 dark:text-blue-300",
     },
     product: {
       label: "Product",
       color: "green",
       bgClass: "bg-green-100 dark:bg-green-900",
       textClass: "text-green-700 dark:text-green-300",
     },
     // ...
   } as const;
   ```
2. Reference config in components - single source of truth
3. Use Content Collections schema to validate category names against config keys
4. Document: adding new category = update config file only

**Warning signs:** Adding category requires changes in 3+ files, inconsistent colors

## Code Examples

Verified patterns from official sources and documentation:

### Blog Post Frontmatter Example
```yaml
---
title: "5 Incident Response Mistakes That Cost Teams Hours"
description: "Learn how to avoid common pitfalls that slow down your incident response time and frustrate your on-call engineers."
date: 2026-02-15
author: "Jane Smith"
categories: ["incident-response", "engineering"]
image: "/blog/incident-mistakes.jpg"
published: true
---

Your MDX content here...
```

### Author Configuration
```typescript
// config/authors.ts
export const AUTHORS = {
  "jane-smith": {
    name: "Jane Smith",
    avatar: "/team/jane.jpg",
    bio: "Principal Engineer with 10 years in incident response",
    twitter: "@janesmith",
  },
  "john-doe": {
    name: "John Doe",
    avatar: "/team/john.jpg",
    bio: "Product Manager focused on developer experience",
  },
} as const;

export type AuthorId = keyof typeof AUTHORS;
```

### Dynamic OG Image Generation
```typescript
// app/(public)/blog/[slug]/opengraph-image.tsx
import { ImageResponse } from "@takumi-rs/image-response"; // Project uses this
import { allPosts } from "content-collections";

export const runtime = "edge";
export const alt = "Blog post";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: { slug: string } }) {
  const post = allPosts.find(p => p.slug === params.slug);
  if (!post) return new Response("Not found", { status: 404 });

  // If post has featured image, could use that instead
  // For consistency, generate from title
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          backgroundColor: "#0a0a0a",
          padding: 80,
        }}
      >
        <div style={{ color: "#10b981", fontSize: 24, marginBottom: 20 }}>
          NearIRM Blog
        </div>
        <div style={{ color: "#ffffff", fontSize: 56, fontWeight: 700, lineHeight: 1.2 }}>
          {post.title}
        </div>
        <div style={{ color: "#888", fontSize: 20, marginTop: 20 }}>
          {post.description}
        </div>
      </div>
    ),
    { ...size }
  );
}
```
**Source:** [Next.js ImageResponse](https://nextjs.org/docs/app/api-reference/functions/image-response)

### Blog Post Structured Data (JSON-LD)
```typescript
// app/(public)/blog/[slug]/page.tsx
import { AUTHORS } from "@/config/authors";
import type { BlogPosting, WithContext } from "schema-dts";

export default function BlogPost({ params }: { params: { slug: string } }) {
  const post = allPosts.find(p => p.slug === params.slug);
  const author = AUTHORS[post.author];

  const jsonLd: WithContext<BlogPosting> = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    image: post.image || `https://irm.nearlunar.com/blog/${post.slug}/opengraph-image`,
    datePublished: post.date.toISOString(),
    author: {
      "@type": "Person",
      name: author.name,
    },
    publisher: {
      "@type": "Organization",
      name: "NearIRM",
      logo: {
        "@type": "ImageObject",
        url: "https://irm.nearlunar.com/logo.png",
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Post content */}
    </>
  );
}
```
**Source:** [Next.js JSON-LD Guide](https://nextjs.org/docs/app/guides/json-ld)

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Contentlayer | Content Collections | 2024 | Contentlayer abandoned after Stackbit acquisition, Content Collections is active fork |
| next-seo package | Built-in Metadata API | Next.js 13+ | Zero dependencies, type-safe, no package to maintain |
| next-sitemap package | Built-in sitemap.ts | Next.js 13+ | No post-build step, dynamic generation supported |
| Manual RSS XML strings | feed package | Always standard | Handles escaping, multiple formats, validation |
| Inline TOC generation | Rehype plugins | 2020+ | AST-based extraction more reliable than regex |
| remark-reading-time | reading-time package | Recent preference | Simpler API, no remark dependency needed |
| Gray-matter + MDX | Content Collections | 2024+ | Type safety with Zod, build-time validation, computed fields |

**Deprecated/outdated:**
- **Contentlayer**: Abandoned after Netlify acquired Stackbit, no updates since 2023 - use Content Collections
- **next-seo**: Replaced by Next.js built-in Metadata API in App Router
- **Manual frontmatter parsing**: Content Collections handles with type safety

## Open Questions

Things that couldn't be fully resolved:

1. **Optimal posts per page for pagination**
   - What we know: Common range is 6-12 posts per page, 9 is a nice grid (3x3)
   - What's unclear: Whether magazine layout with featured post works well with pagination
   - Recommendation: Start with 9 posts per page (featured + 8 cards), adjust based on analytics

2. **Category color coding strategy**
   - What we know: Tailwind color classes work well, need dark mode support
   - What's unclear: Should use Tailwind arbitrary values or predefined theme colors
   - Recommendation: Use theme colors (already defined in Tailwind config for consistency with brand)

3. **Related posts threshold**
   - What we know: Show 3-4 related posts is standard
   - What's unclear: What to show if no posts share categories
   - Recommendation: Show latest posts as fallback, or hide section entirely if no matches (to be decided during implementation)

4. **Featured image fallback strategy**
   - What we know: Context decision says "use post image if provided, otherwise generate OG-style image from title"
   - What's unclear: Should generated images for non-featured posts differ from featured posts
   - Recommendation: Use consistent OG image generation for all posts regardless of featured status for visual consistency

## Sources

### Primary (HIGH confidence)
- [Content Collections Documentation](https://www.content-collections.dev/docs) - Content processing and schema
- [Content Collections MDX Sample](https://www.content-collections.dev/samples/mdx) - MDX integration
- [Dub: Migrating Contentlayer to Content Collections](https://dub.co/blog/content-collections) - Migration guide showing real-world usage
- [Next.js Search and Pagination](https://nextjs.org/learn/dashboard-app/adding-search-and-pagination) - Official pagination pattern
- [Next.js Metadata API](https://nextjs.org/docs/app/guides/metadata-and-og-images) - SEO metadata
- [Next.js ImageResponse](https://nextjs.org/docs/app/api-reference/functions/image-response) - OG images
- [reading-time npm](https://www.npmjs.com/package/reading-time) - Package documentation
- [feed npm](https://www.npmjs.com/package/feed) - RSS generation package
- [rehype-slug npm](https://www.npmjs.com/package/rehype-slug) - Heading ID generation
- [@stefanprobst/rehype-extract-toc](https://www.npmjs.com/package/@stefanprobst/rehype-extract-toc) - TOC extraction

### Secondary (MEDIUM confidence)
- [Tailwind CSS Grid Magazine Layouts](https://tryhoverify.com/blog/tailwind-css-grid-creating-complex-magazine-style-layouts/) - Layout patterns (2024)
- [Dave Gray: Add Reading Time to Next.js Blog](https://www.davegray.codes/posts/add-reading-estimates-nextjs-blog) - Reading time implementation
- [Dave Gray: Next.js RSS Feed](https://www.davegray.codes/posts/nextjs-how-to-build-an-rss-feed) - RSS feed tutorial
- [LogRocket: Adding RSS to Next.js](https://blog.logrocket.com/adding-rss-feed-next-js-app/) - RSS implementation guide
- [How to Build Related Posts Component](https://mxd.codes/articles/how-to-build-a-related-posts-component-for-your-react-blog) - Related posts logic
- [Nikolai Lehbrink: MDX Table of Contents](https://www.nikolailehbr.ink/blog/mdx-table-of-contents/) - TOC setup
- [React Filter by Category](https://reacthustle.com/blog/react-filter-by-category) - Client-side filtering
- [MDN React Filtering](https://developer.mozilla.org/en-US/docs/Learn/Tools_and_testing/Client-side_JavaScript_frameworks/React_interactivity_filtering_conditional_rendering) - Filtering patterns

### Tertiary (LOW confidence)
- [Pagedone Tailwind Blog Sections](https://pagedone.io/blocks/marketing/blogs-news) - Component examples (no verification of code quality)
- [Epic Next.js 15 Pagination](https://dev.to/strapi/epic-next-js-15-tutorial-part-8-search-and-pagination-in-nextjs-5449) - Tutorial (DEV Community, not official)

### Internal Project Sources
- [v1.2 Stack Research](file:///Users/thomasburridge/Projects/Personal/near-irm/.planning/research/v1.2-STACK.md) - Content Collections already planned
- [Pitfalls Research](file:///Users/thomasburridge/Projects/Personal/near-irm/.planning/research/PITFALLS.md) - Marketing/docs pitfalls

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Content Collections verified as active Contentlayer replacement, feed package standard for RSS
- Architecture: HIGH - Patterns verified from official Next.js docs and multiple tutorials
- Pitfalls: HIGH - Drawn from project's own pitfalls research and official documentation warnings
- Magazine layout specifics: MEDIUM - CSS Grid patterns established but exact proportions are implementation choice
- Related posts logic: MEDIUM - Pattern is standard but threshold values (how many to show) are conventional wisdom

**Research date:** 2026-02-01
**Valid until:** ~30 days (content collections stable, patterns mature, low churn expected)
