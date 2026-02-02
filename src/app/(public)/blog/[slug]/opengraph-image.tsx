import { ImageResponse } from "@takumi-rs/image-response";
import { getPostBySlug } from "@/lib/blog/get-posts";
import { getAuthor } from "@/config/authors";

// Use Node.js runtime (not Edge) - Takumi requirement
export const runtime = undefined;

export const alt = "Blog post";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

interface ImageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Format a date for display in OG image.
 */
function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * Dynamic OG image generation for blog posts.
 *
 * Design matches existing /api/og pattern:
 * - Dark gradient background (slate-900 to purple/indigo tones)
 * - "NearIRM Blog" label at top with purple accent
 * - Post title (large, white)
 * - Post description (smaller, slate-400)
 * - Author name and date at bottom
 */
export default async function Image({ params }: ImageProps) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  // Fallback for not found posts
  if (!post) {
    return new ImageResponse(
      (
        <div
          tw="bg-slate-900 w-full h-full flex flex-col items-center justify-center p-16"
          style={{
            background:
              "linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)",
          }}
        >
          {/* Logo area */}
          <div tw="flex items-center mb-8">
            <div tw="w-16 h-16 bg-purple-500 rounded-xl mr-4 flex items-center justify-center">
              <span tw="text-white text-3xl font-bold">N</span>
            </div>
            <span tw="text-purple-400 text-3xl font-semibold">NearIRM Blog</span>
          </div>

          {/* Title */}
          <h1 tw="text-5xl font-bold text-center text-white max-w-4xl leading-tight">
            Blog Post
          </h1>

          {/* Description */}
          <p tw="text-xl text-center text-slate-400 max-w-3xl mt-6">
            Insights on incident response, product updates, and engineering best
            practices.
          </p>
        </div>
      ),
      { ...size }
    );
  }

  const author = getAuthor(post.author);

  return new ImageResponse(
    (
      <div
        tw="bg-slate-900 w-full h-full flex flex-col justify-between p-16"
        style={{
          background:
            "linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)",
        }}
      >
        {/* Top section: Logo */}
        <div tw="flex items-center">
          <div tw="w-12 h-12 bg-purple-500 rounded-xl mr-3 flex items-center justify-center">
            <span tw="text-white text-2xl font-bold">N</span>
          </div>
          <span tw="text-purple-400 text-2xl font-semibold">NearIRM Blog</span>
        </div>

        {/* Middle section: Title and description */}
        <div tw="flex flex-col flex-1 justify-center">
          <h1 tw="text-5xl font-bold text-white leading-tight max-w-5xl">
            {post.title}
          </h1>
          <p tw="text-xl text-slate-400 mt-6 max-w-4xl leading-relaxed">
            {post.description}
          </p>
        </div>

        {/* Bottom section: Author and date */}
        <div tw="flex items-center justify-between">
          <div tw="flex items-center">
            <span tw="text-slate-300 text-lg font-medium">{author.name}</span>
          </div>
          <span tw="text-slate-400 text-lg">{formatDate(post.date)}</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
