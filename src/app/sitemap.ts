import type { MetadataRoute } from "next";
import { source } from "@/app/docs/source";
import { env } from "@/env";
import { getAllPosts } from "@/lib/blog/get-posts";
import { tools } from "@/lib/constants/tools";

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
		{
			url: `${baseUrl}/alternative/pagerduty`,
			lastModified: new Date(),
			changeFrequency: "monthly",
			priority: 0.9,
		},
		{
			url: `${baseUrl}/alternative/opsgenie`,
			lastModified: new Date(),
			changeFrequency: "monthly",
			priority: 0.9,
		},
		{
			url: `${baseUrl}/alternative/grafana-oncall`,
			lastModified: new Date(),
			changeFrequency: "monthly",
			priority: 0.8,
		},
		{
			url: `${baseUrl}/privacy`,
			lastModified: new Date(),
			changeFrequency: "yearly",
			priority: 0.3,
		},
		{
			url: `${baseUrl}/terms`,
			lastModified: new Date(),
			changeFrequency: "yearly",
			priority: 0.3,
		},
		{
			url: `${baseUrl}/security`,
			lastModified: new Date(),
			changeFrequency: "yearly",
			priority: 0.4,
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

	// Blog index page
	const blogIndex: MetadataRoute.Sitemap = [
		{
			url: `${baseUrl}/blog`,
			lastModified: new Date(),
			changeFrequency: "weekly",
			priority: 0.9,
		},
	];

	// Blog post pages
	const blogPosts: MetadataRoute.Sitemap = getAllPosts()
		.filter((post) => post.published)
		.map((post) => ({
			url: `${baseUrl}/blog/${post.slug}`,
			lastModified: post.date,
			changeFrequency: "monthly" as const,
			priority: 0.7,
		}));

	// Tools pages
	const toolsIndex: MetadataRoute.Sitemap = [
		{
			url: `${baseUrl}/tools`,
			lastModified: new Date(),
			changeFrequency: "monthly",
			priority: 0.9,
		},
	];

	const toolsPages: MetadataRoute.Sitemap = tools.map((tool) => ({
		url: `${baseUrl}${tool.href}`,
		lastModified: new Date(),
		changeFrequency: "monthly" as const,
		priority: 0.8,
	}));

	return [
		...staticPages,
		...toolsIndex,
		...toolsPages,
		...docsIndex,
		...docsPages,
		...blogIndex,
		...blogPosts,
	];
}
