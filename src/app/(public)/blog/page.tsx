import type { Metadata } from "next";
import { FadeIn } from "@/components/marketing/fade-in";
import { getAllCategories, getAllPostPreviews } from "@/lib/blog/get-posts";
import { BlogGrid } from "./_components/blog-grid";

export const metadata: Metadata = {
	title: "Blog - Incident Response & On-Call Best Practices",
	description:
		"Insights on incident response, product updates, and engineering best practices from the NearIRM team.",
	alternates: {
		canonical: "/blog",
	},
	openGraph: {
		title: "Blog | NearIRM",
		description:
			"Insights on incident response, product updates, and engineering best practices from the NearIRM team.",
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
						Blog
					</h1>
					<p className="mx-auto max-w-2xl text-muted-foreground text-xl">
						Insights on incident response, product updates, and engineering best
						practices from the NearIRM team.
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
