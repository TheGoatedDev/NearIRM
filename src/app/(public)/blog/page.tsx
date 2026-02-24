import type { Metadata } from "next";
import { FadeIn } from "@/components/marketing/fade-in";
import { getAllCategories, getAllPostPreviews } from "@/lib/blog/get-posts";
import { BlogGrid } from "./_components/blog-grid";

export const metadata: Metadata = {
	title: "Blog — On-Call and Incident Response | NearIRM",
	description:
		"Product updates, on-call practices, and what we've learned building alert routing from scratch.",
	alternates: {
		canonical: "/blog",
	},
	openGraph: {
		title: "Blog | NearIRM",
		description:
			"Product updates, on-call practices, and what we've learned building alert routing from scratch.",
		url: "/blog",
		images: [
			{
				url: "/api/og?title=Blog&description=Insights%20on%20incident%20response%20and%20engineering%20best%20practices",
				width: 1200,
				height: 630,
				alt: "NearIRM Blog",
			},
		],
	},
};

/**
 * Blog index page.
 *
 * Server Component that fetches all posts and categories,
 * then renders a client-side BlogGrid for filtering and pagination.
 */
export default function BlogPage() {
	const posts = getAllPostPreviews();
	const categories = getAllCategories();

	return (
		<div className="flex flex-col">
			{/* Hero Section */}
			<section className="px-4 py-20 text-center">
				<div className="mx-auto max-w-4xl space-y-6">
					<h1 className="font-bold text-5xl tracking-tight md:text-6xl">
						From the NearIRM team
					</h1>
					<p className="mx-auto max-w-2xl text-muted-foreground text-xl">
						Product updates, on-call war stories, and what we&apos;ve learned
						building alert routing from scratch.
					</p>
				</div>
			</section>

			{/* Blog Grid */}
			<section className="px-4 pb-20">
				<FadeIn>
					<div className="mx-auto max-w-6xl">
						<BlogGrid categories={categories} posts={posts} />
					</div>
				</FadeIn>
			</section>
		</div>
	);
}
