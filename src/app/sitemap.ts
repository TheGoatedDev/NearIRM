import type { MetadataRoute } from "next";
import { env } from "@/env";
import { source } from "@/app/docs/source";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const baseUrl = env.NEXT_PUBLIC_APP_URL;

	// Static marketing pages
	const staticPages: MetadataRoute.Sitemap = [
		{
			url: baseUrl,
			lastModified: new Date(),
			changeFrequency: "monthly",
			priority: 1.0,
		},
		{
			url: `${baseUrl}/login`,
			lastModified: new Date(),
			changeFrequency: "yearly",
			priority: 0.3,
		},
		{
			url: `${baseUrl}/signup`,
			lastModified: new Date(),
			changeFrequency: "yearly",
			priority: 0.5,
		},
		{
			url: `${baseUrl}/features`,
			lastModified: new Date(),
			changeFrequency: "monthly",
			priority: 0.8,
		},
		{
			url: `${baseUrl}/pricing`,
			lastModified: new Date(),
			changeFrequency: "monthly",
			priority: 0.8,
		},
		{
			url: `${baseUrl}/why-nearirm`,
			lastModified: new Date(),
			changeFrequency: "monthly",
			priority: 0.7,
		},
		{
			url: `${baseUrl}/contact`,
			lastModified: new Date(),
			changeFrequency: "yearly",
			priority: 0.5,
		},
	];

	// Documentation index page
	const docsIndex: MetadataRoute.Sitemap = [
		{
			url: `${baseUrl}/docs`,
			lastModified: new Date(),
			changeFrequency: "weekly",
			priority: 0.9,
		},
	];

	// Documentation pages from Fumadocs source
	const docsPages: MetadataRoute.Sitemap = source.getPages().map((page) => ({
		url: `${baseUrl}/docs/${page.slugs.join("/")}`,
		lastModified: new Date(),
		changeFrequency: "weekly" as const,
		priority: 0.8,
	}));

	// Future: Add blog posts dynamically when Phase 15 complete
	// const posts = await getBlogPosts()
	// const blogPages = posts.map(post => ({
	//   url: `${baseUrl}/blog/${post.slug}`,
	//   lastModified: post.updatedAt,
	//   changeFrequency: 'monthly' as const,
	//   priority: 0.7,
	// }))

	return [...staticPages, ...docsIndex, ...docsPages];
}
