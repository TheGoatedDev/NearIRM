import type { StructuredData } from "fumadocs-core/mdx-plugins/remark-structure";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { BlogPosting, BreadcrumbList, WithContext } from "schema-dts";
import { getAuthor } from "@/config/authors";
import { getCategoryConfig } from "@/config/blog-categories";
import { env } from "@/env";
import { getRelatedPosts } from "@/lib/blog/calculate-related";
import { getAllPosts, getPostBySlug } from "@/lib/blog/get-posts";
import { JsonLd } from "@/lib/json-ld";
import { mdxComponents } from "../_components/mdx-components";
import { RelatedPosts } from "../_components/related-posts";
import { TableOfContents } from "../_components/table-of-contents";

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

	const siteUrl = env.NEXT_PUBLIC_APP_URL;

	return {
		title: post.title,
		description: post.description,
		alternates: {
			canonical: `/blog/${slug}`,
		},
		openGraph: {
			type: "article",
			locale: "en_US",
			siteName: "NearIRM",
			title: post.title,
			description: post.description,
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
 * Calculate reading time from structured data.
 * Assumes 200 words per minute average reading speed.
 */
function calculateReadingTime(structuredData: StructuredData): string {
	const allText = [
		...structuredData.headings.map((h) => h.content),
		...structuredData.contents.map((c) => c.content),
	].join(" ");
	const wordCount = allText.split(/\s+/).filter(Boolean).length;
	const minutes = Math.max(1, Math.ceil(wordCount / 200));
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
	const readingTime = calculateReadingTime(post.structuredData);

	const siteUrl = env.NEXT_PUBLIC_APP_URL;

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

	const breadcrumbLd: WithContext<BreadcrumbList> = {
		"@context": "https://schema.org",
		"@type": "BreadcrumbList",
		itemListElement: [
			{
				"@type": "ListItem",
				position: 1,
				name: "Home",
				item: siteUrl,
			},
			{
				"@type": "ListItem",
				position: 2,
				name: "Blog",
				item: `${siteUrl}/blog`,
			},
			{
				"@type": "ListItem",
				position: 3,
				name: post.title,
				item: `${siteUrl}/blog/${slug}`,
			},
		],
	};

	const MDX = post.body;

	return (
		<>
			<JsonLd data={jsonLd} />
			<JsonLd data={breadcrumbLd} />

			<div className="mx-auto max-w-6xl px-4 py-12">
				<div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_250px]">
					{/* Main content column */}
					<article className="min-w-0">
						{/* Author byline */}
						<div className="mb-6 flex items-center gap-3">
							<div className="relative h-8 w-8 overflow-hidden rounded-full bg-muted">
								<Image
									alt={author.name}
									className="object-cover"
									fill
									sizes="32px"
									src={author.avatar}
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
										className={`rounded-full px-3 py-1 font-medium text-sm transition-opacity hover:opacity-80 ${config.bgClass} ${config.textClass}`}
										href={`/blog?category=${categorySlug}`}
										key={categorySlug}
									>
										{config.label}
									</Link>
								);
							})}
						</div>

						{/* MDX content with prose styling */}
						<div className="prose prose-slate dark:prose-invert max-w-none">
							<MDX components={mdxComponents} />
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
