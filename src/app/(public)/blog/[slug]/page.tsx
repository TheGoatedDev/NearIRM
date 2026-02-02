import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import defaultMdxComponents from "fumadocs-ui/mdx";
import type { BlogPosting, WithContext } from "schema-dts";

import { getAllPosts, getPostBySlug } from "@/lib/blog/get-posts";
import { getRelatedPosts } from "@/lib/blog/calculate-related";
import { getAuthor } from "@/config/authors";
import { getCategoryConfig } from "@/config/blog-categories";
import { TableOfContents } from "../_components/table-of-contents";
import { RelatedPosts } from "../_components/related-posts";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Generate static params for all blog posts.
 */
export async function generateStaticParams() {
  const posts = getAllPosts();
  return posts.map((post) => ({
    slug: post.slug,
  }));
}

/**
 * Generate metadata for the blog post.
 */
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    return {
      title: "Post Not Found",
    };
  }

  const siteUrl = "https://irm.nearlunar.com";

  return {
    title: post.title,
    description: post.description,
    alternates: {
      canonical: `/blog/${slug}`,
    },
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      publishedTime: post.date.toISOString(),
      url: `${siteUrl}/blog/${slug}`,
      images: [
        {
          url: `/blog/${slug}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
    },
  };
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
 * Calculate reading time from raw text.
 * Assumes 200 words per minute average reading speed.
 */
async function calculateReadingTime(
  getRawText: () => Promise<string>
): Promise<string> {
  const text = await getRawText();
  const wordCount = text.split(/\s+/).length;
  const minutes = Math.ceil(wordCount / 200);
  return `${minutes} min read`;
}

/**
 * Individual blog post page.
 *
 * Layout: Two-column grid on desktop
 * - Left: Author byline, title, categories, MDX content, related posts
 * - Right: Sticky table of contents (desktop only)
 */
export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const allPosts = getAllPosts();
  const relatedPosts = getRelatedPosts(slug, allPosts, 3);
  const author = getAuthor(post.author);
  const readingTime = await calculateReadingTime(post.getRawText);

  const siteUrl = "https://irm.nearlunar.com";

  // JSON-LD structured data for SEO
  const jsonLd: WithContext<BlogPosting> = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    image: post.image || `${siteUrl}/blog/${slug}/opengraph-image`,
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
        url: `${siteUrl}/logo.png`,
      },
    },
  };

  const MDX = post.body;

  return (
    <>
      {/* JSON-LD structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_250px]">
          {/* Main content column */}
          <article className="min-w-0">
            {/* Author byline */}
            <div className="mb-6 flex items-center gap-3">
              <div className="relative h-8 w-8 overflow-hidden rounded-full bg-muted">
                <Image
                  src={author.avatar}
                  alt={author.name}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-sm">
                <span className="font-medium text-foreground">
                  {author.name}
                </span>
                <span aria-hidden="true">·</span>
                <time dateTime={post.date.toISOString()}>
                  {formatDate(post.date)}
                </time>
                <span aria-hidden="true">·</span>
                <span>{readingTime}</span>
              </div>
            </div>

            {/* Post title */}
            <h1 className="mb-4 font-bold text-3xl leading-tight tracking-tight sm:text-4xl">
              {post.title}
            </h1>

            {/* Category pills */}
            <div className="mb-8 flex flex-wrap gap-2">
              {post.categories.map((categorySlug) => {
                const config = getCategoryConfig(categorySlug);
                if (!config) return null;
                return (
                  <Link
                    key={categorySlug}
                    href={`/blog?category=${categorySlug}`}
                    className={`rounded-full px-3 py-1 font-medium text-sm transition-opacity hover:opacity-80 ${config.bgClass} ${config.textClass}`}
                  >
                    {config.label}
                  </Link>
                );
              })}
            </div>

            {/* MDX content with prose styling */}
            <div className="prose prose-slate dark:prose-invert max-w-none">
              <MDX components={{ ...defaultMdxComponents }} />
            </div>

            {/* Related posts section */}
            <RelatedPosts posts={relatedPosts} />
          </article>

          {/* Sidebar column - TOC (desktop only) */}
          <aside className="hidden lg:block">
            <TableOfContents toc={post.toc} />
          </aside>
        </div>
      </div>
    </>
  );
}
