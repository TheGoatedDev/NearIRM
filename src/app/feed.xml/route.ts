import { Feed } from "feed";
import { env } from "@/env";
import { getAllPosts } from "@/lib/blog/get-posts";
import { AUTHORS } from "@/config/authors";

export async function GET(): Promise<Response> {
  const siteUrl = env.NEXT_PUBLIC_APP_URL;

  const feed = new Feed({
    title: "NearIRM Blog",
    description:
      "Incident response insights and product updates from NearIRM",
    id: siteUrl,
    link: siteUrl,
    language: "en",
    image: `${siteUrl}/api/og?title=NearIRM%20Blog`,
    favicon: `${siteUrl}/favicon.ico`,
    copyright: `All rights reserved ${new Date().getFullYear()}, NearIRM`,
    feedLinks: {
      rss: `${siteUrl}/feed.xml`,
    },
  });

  // Get all published posts sorted by date (newest first)
  const posts = getAllPosts();

  // Add each post to the feed
  for (const post of posts) {
    // Get raw text content for RSS (MDX source)
    const rawContent = await post.getRawText();

    const authorName = AUTHORS[post.author as keyof typeof AUTHORS]?.name ?? post.author;

    feed.addItem({
      title: post.title,
      id: `${siteUrl}/blog/${post.slug}`,
      link: `${siteUrl}/blog/${post.slug}`,
      description: post.description,
      content: rawContent,
      author: [{ name: authorName }],
      date: post.date,
      category: post.categories.map((cat) => ({ name: cat })),
    });
  }

  return new Response(feed.rss2(), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
}
