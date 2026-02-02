# Phase 12: SEO Foundation - Research

**Researched:** 2026-02-01
**Domain:** Next.js 16 SEO infrastructure, meta tags, structured data, OG images
**Confidence:** HIGH

## Summary

Next.js 16 provides one of the most complete SEO toolsets available in any modern framework through its Metadata API, file-based conventions for sitemap and robots.txt, and native JSON-LD support. The framework handles metadata generation, streaming, and optimization automatically with zero external packages needed for core SEO functionality.

The standard approach uses static `metadata` objects for fixed content and `generateMetadata` functions for dynamic content. Takumi (the user's chosen OG image generator) integrates as a faster alternative to @vercel/og with 2-10x performance improvements, using Rust-based rendering. All structured data is implemented as inline `<script type="application/ld+json">` tags with XSS protection.

Critical pitfalls include forgetting canonical URLs (causes duplicate content penalties), using client-side rendering for SEO content (AI search bots won't see it), and missing metadataBase configuration (breaks relative URLs in OG images and canonicals).

**Primary recommendation:** Use Next.js 16's built-in Metadata API with metadataBase in root layout, implement Takumi for OG images via route handlers, add JSON-LD as sanitized script tags in page components, and generate sitemap/robots.txt using file conventions.

## Standard Stack

The established libraries/tools for this domain:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js Metadata API | 16.1.3+ | Meta tags, OG tags, canonical URLs | Built into framework, type-safe, streaming support |
| @takumi-rs/image-response | Latest | Dynamic OG image generation | 2-10x faster than @vercel/og, Rust-based, Next.js compatible API |
| schema-dts | Latest | TypeScript types for JSON-LD | Google-maintained, 100k+ weekly downloads, compile-time type safety |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| serialize-javascript | Latest | XSS-safe JSON serialization | Alternative to manual `replace(/</g, '\\u003c')` for JSON-LD |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Takumi | @vercel/og | Vercel's official package but 2-10x slower, SVG intermediate step |
| Takumi | Satori | Lower-level library, manual rasterization needed, more complex setup |
| schema-dts | Manual typing | No compile-time validation, more error-prone |

**Installation:**
```bash
npm install @takumi-rs/image-response schema-dts
```

Note: Takumi requires `serverExternalPackages` configuration in next.config.js to prevent bundling the native Rust binary.

## Architecture Patterns

### Recommended Project Structure
```
src/app/
├── layout.tsx                    # Root metadata (metadataBase, default title)
├── (public)/
│   ├── layout.tsx               # Marketing metadata template
│   ├── page.tsx                 # Home: metadata + Organization/SoftwareApplication JSON-LD
│   ├── pricing/
│   │   └── page.tsx            # Pricing: metadata + Product JSON-LD with offers
│   └── blog/
│       └── [slug]/
│           └── page.tsx        # Dynamic metadata + Article JSON-LD
├── api/
│   └── og/
│       └── route.tsx           # Takumi OG image generation endpoint
├── sitemap.ts                   # Dynamic sitemap generation
└── robots.ts                    # Robots.txt configuration
```

### Pattern 1: Static Metadata Object
**What:** Export a static `metadata` object for pages with fixed SEO content
**When to use:** Marketing pages with unchanging titles/descriptions (home, about, pricing)
**Example:**
```typescript
// Source: https://nextjs.org/docs/app/api-reference/functions/generate-metadata
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Pricing',
  description: 'Simple, transparent pricing for incident response teams',
  alternates: {
    canonical: './pricing',
  },
  openGraph: {
    title: 'Pricing | NearIRM',
    description: 'Simple, transparent pricing for incident response teams',
    images: ['/api/og?title=Pricing'],
  },
}
```

### Pattern 2: Dynamic generateMetadata
**What:** Async function that fetches data and returns Metadata object
**When to use:** Blog posts, docs, or any page with dynamic content from database/CMS
**Example:**
```typescript
// Source: https://nextjs.org/docs/app/api-reference/functions/generate-metadata
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug)

  return {
    title: post.title,
    description: post.excerpt,
    alternates: {
      canonical: `./blog/${slug}`,
    },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      images: [`/api/og?title=${encodeURIComponent(post.title)}`],
    },
  }
}
```

### Pattern 3: Takumi OG Image Route Handler
**What:** Route handler that generates dynamic OG images using Takumi
**When to use:** All OG images (marketing pages and dynamic content)
**Example:**
```tsx
// Source: https://takumi.kane.tw/docs/
import { ImageResponse } from '@takumi-rs/image-response'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const title = searchParams.get('title') || 'NearIRM'

  return new ImageResponse(
    <div tw="bg-white w-full h-full flex items-center justify-center">
      <h1 tw="text-4xl font-bold">{title}</h1>
    </div>,
    { width: 1200, height: 630, format: 'webp' }
  )
}
```

### Pattern 4: JSON-LD Structured Data
**What:** Inline script tags with type="application/ld+json" containing structured data
**When to use:** Home (Organization), pricing (Product), blog posts (Article)
**Example:**
```typescript
// Source: https://nextjs.org/docs/app/guides/json-ld
import { Product, WithContext } from 'schema-dts'

export default function PricingPage() {
  const jsonLd: WithContext<Product> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'NearIRM',
    description: 'Alert routing for incident response teams',
    offers: {
      '@type': 'Offer',
      price: '29.00',
      priceCurrency: 'USD',
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      {/* Page content */}
    </>
  )
}
```

### Pattern 5: Dynamic Sitemap with Database Integration
**What:** sitemap.ts file that fetches URLs from database/file system
**When to use:** Sites with dynamic content (blog, docs) that should appear in sitemap
**Example:**
```typescript
// Source: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap
import type { MetadataRoute } from 'next'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getBlogPosts()

  const blogUrls = posts.map((post) => ({
    url: `https://irm.nearlunar.com/blog/${post.slug}`,
    lastModified: post.updatedAt,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }))

  const staticUrls = [
    {
      url: 'https://irm.nearlunar.com',
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 1,
    },
    {
      url: 'https://irm.nearlunar.com/pricing',
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
  ]

  return [...staticUrls, ...blogUrls]
}
```

### Anti-Patterns to Avoid
- **Mixing next-seo with Metadata API:** Next.js 16's Metadata API replaces next-seo entirely, using both causes duplicate tags
- **Missing canonical URLs:** Causes Google duplicate content penalties, especially with trailing slash variants
- **Client-side metadata:** Using `useEffect` or client components for meta tags means search bots never see them
- **Absolute URLs without metadataBase:** Relative OG image paths like `/og-image.png` break on social platforms without metadataBase
- **Blocking metadata generation:** Fetching in `generateMetadata` doesn't block UI rendering (Next.js streams), so don't avoid async calls
- **Unescaped JSON-LD:** Always escape `<` characters to prevent XSS: `.replace(/</g, '\\u003c')`

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Meta tag management | Custom `<Head>` components, manual meta tags | Next.js Metadata API | Type safety, streaming, automatic merging, prevents duplicates |
| OG image generation | Canvas API, sharp, manual image composition | Takumi or @vercel/og | Edge runtime support, JSX syntax, font handling, 2-10x faster |
| Sitemap generation | Build scripts, XML string templates | Next.js sitemap.ts | Auto-generates during build, type-safe, fetches from DB |
| Robots.txt | Static file with find-replace | Next.js robots.ts | Dynamic rules per environment, type-safe configuration |
| JSON-LD typing | Manual object shapes | schema-dts | 100k+ weekly downloads, Google-maintained, catches errors at compile time |
| Canonical URL normalization | String manipulation for trailing slashes | Next.js alternates.canonical | Handles metadataBase merging, prevents double slashes |

**Key insight:** Next.js 16 has battle-tested solutions for every SEO primitive. Custom implementations introduce edge cases (trailing slashes, URL merging, XSS in JSON-LD, OG image caching) that framework solutions already solve.

## Common Pitfalls

### Pitfall 1: Missing metadataBase Configuration
**What goes wrong:** Relative URLs in OG images (`/api/og`) and canonicals (`./`) don't resolve, social platforms can't fetch images, Google sees invalid canonicals
**Why it happens:** metadataBase is optional, but required for relative URL resolution in metadata fields
**How to avoid:** Always set metadataBase in root `app/layout.tsx`:
```typescript
export const metadata: Metadata = {
  metadataBase: new URL('https://irm.nearlunar.com'),
}
```
**Warning signs:** Social media preview debuggers show broken images, Google Search Console reports invalid canonical URLs

### Pitfall 2: Forgetting Canonical URLs on Every Page
**What goes wrong:** Google treats `/page` and `/page/` as duplicates, chooses different canonical than intended, dilutes SEO value across URL variants
**Why it happens:** Canonical tags seem optional, developers forget they prevent duplicate content penalties
**How to avoid:** Set `alternates.canonical` on every page using relative path `'./'` which auto-populates from route pathname:
```typescript
export const metadata: Metadata = {
  alternates: {
    canonical: './',  // Becomes current page's canonical URL
  },
}
```
**Warning signs:** Google Search Console shows "Duplicate, Google chose different canonical than user" errors

### Pitfall 3: Client-Side Rendering for SEO Content
**What goes wrong:** AI search agents (ChatGPT, Perplexity, Gemini) and Googlebot see empty page, content invisible to search engines
**Why it happens:** Using `'use client'` on pages with SEO content, accessing `window` object, fetching in `useEffect`
**How to avoid:** Keep SEO-critical pages as Server Components, use `generateMetadata` for async data needs, move client interactions to child components
**Warning signs:** View source shows no meta tags, Google Search Console shows low indexed pages, AI search tools can't find your content

### Pitfall 4: XSS Vulnerability in JSON-LD
**What goes wrong:** User-generated content in JSON-LD can inject scripts via `</script>` tags, critical security vulnerability
**Why it happens:** JSON.stringify doesn't escape `<` characters, attackers can close script tag early
**How to avoid:** Always escape angle brackets:
```typescript
dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
```
Or use `serialize-javascript` library
**Warning signs:** Security scanners flag XSS, malicious content appears in structured data test tools

### Pitfall 5: Incorrect OG Image Dimensions
**What goes wrong:** Social platforms crop images unpredictably, text gets cut off, brand looks unprofessional
**Why it happens:** Using arbitrary dimensions instead of platform standards
**How to avoid:** Use standard 1200x630px (1.91:1 aspect ratio) for all OG images, center important content
**Warning signs:** Twitter/LinkedIn preview shows cropped text, images look zoomed in

### Pitfall 6: Takumi Configuration Missing serverExternalPackages
**What goes wrong:** Build fails with "Cannot find module" for @takumi-rs/core native binary
**Why it happens:** Next.js tries to bundle the Rust native binary which requires Node.js `require` resolution
**How to avoid:** Add to next.config.js:
```typescript
experimental: {
  serverExternalPackages: ['@takumi-rs/core'],
}
```
**Warning signs:** Build errors mentioning native modules, deployment failures on Vercel

### Pitfall 7: Trailing Slash Inconsistency
**What goes wrong:** Google indexes both `/page` and `/page/` as separate pages, duplicate content penalty, canonical conflicts
**Why it happens:** Next.js default is no trailing slash, but some links include it, creates URL variants
**How to avoid:** Set consistent `trailingSlash` config in next.config.js AND ensure canonical URLs match:
```typescript
// next.config.js
module.exports = {
  trailingSlash: false,  // or true, but be consistent
}
```
**Warning signs:** Sitemap has duplicate URLs, Google Search Console shows both variants indexed

### Pitfall 8: Sitemap Exceeding 50,000 URLs
**What goes wrong:** Google rejects sitemap, only indexes first 50k URLs
**Why it happens:** Large blog/docs sites exceed Google's per-file limit
**How to avoid:** Use `generateSitemaps()` to split into multiple files when approaching limit
**Warning signs:** Google Search Console shows sitemap warnings, not all pages indexed

## Code Examples

Verified patterns from official sources:

### Root Layout with metadataBase
```typescript
// Source: https://nextjs.org/docs/app/api-reference/functions/generate-metadata
// app/layout.tsx
import type { Metadata } from 'next'

export const metadata: Metadata = {
  metadataBase: new URL('https://irm.nearlunar.com'),
  title: {
    default: 'NearIRM',
    template: '%s | NearIRM',
  },
  description: 'Simple, reliable alert routing for incident response teams',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'NearIRM',
  },
  twitter: {
    card: 'summary_large_image',
  },
}
```

### Marketing Page with Static Metadata
```typescript
// Source: https://nextjs.org/docs/app/api-reference/functions/generate-metadata
// app/(public)/pricing/page.tsx
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Pricing',
  description: 'Simple, transparent pricing for incident response teams',
  alternates: {
    canonical: './pricing',
  },
  openGraph: {
    title: 'Pricing | NearIRM',
    description: 'Simple, transparent pricing for incident response teams',
    url: '/pricing',
    images: [{
      url: '/api/og?title=Pricing',
      width: 1200,
      height: 630,
      alt: 'NearIRM Pricing',
    }],
  },
}
```

### Robots.txt Configuration
```typescript
// Source: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/robots
// app/robots.ts
import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/dashboard/', '/api/'],
      },
    ],
    sitemap: 'https://irm.nearlunar.com/sitemap.xml',
  }
}
```

### Dynamic Sitemap with Priority and Change Frequency
```typescript
// Source: https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap
// app/sitemap.ts
import type { MetadataRoute } from 'next'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://irm.nearlunar.com'

  // Static marketing pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/pricing`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/features`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
  ]

  // Legal pages (lower priority)
  const legalPages: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ]

  // Future: Add blog posts and docs dynamically
  // const posts = await getBlogPosts()
  // const blogPages = posts.map(post => ({
  //   url: `${baseUrl}/blog/${post.slug}`,
  //   lastModified: post.updatedAt,
  //   changeFrequency: 'monthly' as const,
  //   priority: 0.7,
  // }))

  return [...staticPages, ...legalPages]
}
```

### Organization + SoftwareApplication JSON-LD (Home Page)
```typescript
// Source: https://nextjs.org/docs/app/guides/json-ld + https://schema.org/Organization
// app/(public)/page.tsx
import { Organization, SoftwareApplication, WithContext } from 'schema-dts'

export default function HomePage() {
  const organizationLd: WithContext<Organization> = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'NearIRM',
    url: 'https://irm.nearlunar.com',
    logo: 'https://irm.nearlunar.com/logo.png',
    sameAs: [
      'https://twitter.com/nearirm',
      'https://github.com/nearirm',
    ],
  }

  const softwareAppLd: WithContext<SoftwareApplication> = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'NearIRM',
    applicationCategory: 'BusinessApplication',
    offers: {
      '@type': 'Offer',
      price: '29.00',
      priceCurrency: 'USD',
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationLd).replace(/</g, '\\u003c'),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(softwareAppLd).replace(/</g, '\\u003c'),
        }}
      />
      {/* Page content */}
    </>
  )
}
```

### Product JSON-LD with Offers (Pricing Page)
```typescript
// Source: https://schema.org/Product
// app/(public)/pricing/page.tsx
import { Product, WithContext } from 'schema-dts'

export default function PricingPage() {
  const productLd: WithContext<Product> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'NearIRM',
    description: 'Simple, reliable alert routing for incident response teams',
    brand: {
      '@type': 'Organization',
      name: 'NearIRM',
    },
    offers: {
      '@type': 'Offer',
      url: 'https://irm.nearlunar.com/pricing',
      priceCurrency: 'USD',
      price: '29.00',
      priceValidUntil: '2026-12-31',
      availability: 'https://schema.org/InStock',
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productLd).replace(/</g, '\\u003c'),
        }}
      />
      {/* Pricing content */}
    </>
  )
}
```

### Article JSON-LD (Blog Post - Future)
```typescript
// Source: https://schema.org/Article
// app/(public)/blog/[slug]/page.tsx
import { Article, WithContext } from 'schema-dts'

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getPost(slug)

  const articleLd: WithContext<Article> = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    image: `https://irm.nearlunar.com/api/og?title=${encodeURIComponent(post.title)}`,
    datePublished: post.publishedAt.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    author: {
      '@type': 'Person',
      name: post.author.name,
    },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleLd).replace(/</g, '\\u003c'),
        }}
      />
      {/* Blog post content */}
    </>
  )
}
```

### Takumi OG Image Route Handler
```tsx
// Source: https://takumi.kane.tw/docs/
// app/api/og/route.tsx
import { ImageResponse } from '@takumi-rs/image-response'

export const runtime = 'edge'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const title = searchParams.get('title') || 'NearIRM'
  const description = searchParams.get('description') || 'Simple, reliable alert routing'

  return new ImageResponse(
    (
      <div
        tw="bg-white w-full h-full flex flex-col items-center justify-center p-20"
        style={{
          background: 'linear-gradient(to bottom right, #ffffff, #f3f4f6)',
        }}
      >
        <div tw="flex items-center mb-8">
          {/* Logo placeholder - replace with actual logo */}
          <div tw="w-16 h-16 bg-purple-600 rounded-lg mr-4" />
          <h2 tw="text-3xl font-bold text-gray-800">NearIRM</h2>
        </div>
        <h1 tw="text-6xl font-bold text-center mb-6 text-gray-900 max-w-4xl">
          {title}
        </h1>
        <p tw="text-2xl text-center text-gray-600 max-w-3xl">
          {description}
        </p>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      format: 'webp',
    }
  )
}
```

### next.config.js for Takumi
```javascript
// Source: https://github.com/kane50613/takumi
// next.config.js
module.exports = {
  experimental: {
    serverExternalPackages: ['@takumi-rs/core'],
  },
  trailingSlash: false,  // Consistent URL structure
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| next-seo package | Next.js Metadata API | Next.js 13+ (2023) | Zero external dependencies, type-safe, streaming metadata |
| pages/api for sitemap.xml | app/sitemap.ts | Next.js 13+ (2023) | Auto-generated during build, type-safe, simpler |
| Custom robots.txt file | app/robots.ts | Next.js 13+ (2023) | Dynamic per environment, type-safe configuration |
| Manual `<Head>` components | generateMetadata | Next.js 13+ (2023) | Prevents duplicate tags, streaming support |
| @vercel/og (Satori-based) | Takumi (optional) | Takumi 2024 | 2-10x faster, direct rasterization, variable fonts |
| Manual JSON parsing | schema-dts | 2021+ (1.0 release) | Compile-time type safety for structured data |
| SSR only | Streaming metadata | Next.js 15.2+ (2024) | Metadata streams separately, doesn't block UI |

**Deprecated/outdated:**
- **next-seo**: Replaced by Next.js Metadata API, causes duplicate tags if used together
- **Sitemap generation scripts**: Next.js sitemap.ts convention handles this natively
- **Static robots.txt**: robots.ts provides dynamic configuration per environment
- **Satori directly**: Lower-level than needed, Takumi or @vercel/og provide better DX

## Open Questions

Things that couldn't be fully resolved:

1. **Takumi production stability**
   - What we know: GitHub shows active development, 2-10x performance claims verified by Image Bench
   - What's unclear: Real-world production usage statistics, edge case handling compared to @vercel/og
   - Recommendation: Start with Takumi as decided, but monitor error rates and have @vercel/og as fallback plan if issues arise

2. **Next.js trailing slash + metadataBase interaction**
   - What we know: GitHub issues show trailing slash handling with metadataBase has quirks, may not respect trailingSlash config in all cases
   - What's unclear: Whether Next.js 16.1.3 has resolved these issues (issues from 14.x/15.x)
   - Recommendation: Test canonical URL generation in development, verify trailing slash consistency matches config

3. **Dynamic OG image caching strategy**
   - What we know: Takumi renders images at request time, can be cached at CDN level
   - What's unclear: Optimal cache headers for balance between freshness and performance
   - Recommendation: Start with standard CDN caching (Cache-Control: public, max-age=31536000, immutable) since query params make URLs unique

## Sources

### Primary (HIGH confidence)
- [Next.js Metadata API - generateMetadata](https://nextjs.org/docs/app/api-reference/functions/generate-metadata) - Complete metadata capabilities
- [Next.js Robots.txt Convention](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/robots) - robots.ts implementation
- [Next.js Sitemap Convention](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap) - sitemap.ts implementation
- [Next.js JSON-LD Guide](https://nextjs.org/docs/app/guides/json-ld) - Official structured data guide
- [Takumi Documentation](https://takumi.kane.tw/docs/) - Quick start and API
- [Takumi GitHub Repository](https://github.com/kane50613/takumi) - Features and setup
- [Schema.org Organization](https://schema.org/Organization) - Official Organization schema
- [Schema.org SoftwareApplication](https://schema.org/SoftwareApplication) - Official SoftwareApplication schema
- [Schema.org Product](https://schema.org/Product) - Official Product schema
- [schema-dts npm](https://www.npmjs.com/package/schema-dts) - TypeScript types for JSON-LD

### Secondary (MEDIUM confidence)
- [How to Configure SEO in Next.js 16 (the Right Way)](https://jsdevspace.substack.com/p/how-to-configure-seo-in-nextjs-16) - SEO best practices
- [Next.js SEO Best Practices Guide](https://medium.com/@alokkumar41558/next-js-seo-best-practices-guide-027325bf9339) - Configuration patterns
- [The Ultimate Guide to OG Image Dimensions (2024 Update)](https://www.ogimage.gallery/libary/the-ultimate-guide-to-og-image-dimensions-2024-update) - OG image standards
- [JSON-LD Best Practices](https://w3c.github.io/json-ld-bp/) - W3C official best practices
- [Google Structured Data Intro](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data) - Google's official guide

### Tertiary (LOW confidence)
- [JavaScript SEO In 2026: 7 Mistakes Killing Your Rankings](https://zumeirah.com/javascript-seo-in-2026/) - AI search bot considerations
- [Typical Next.js SEO Pitfalls to Avoid in 2024](https://focusreactive.com/typical-next-js-seo-pitfalls-to-avoid-in-2024/) - Common mistakes

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Official Next.js docs, verified Takumi performance claims, Google-maintained schema-dts
- Architecture: HIGH - All patterns from official Next.js documentation and Takumi docs
- Pitfalls: HIGH - Verified through official GitHub issues, Google Search Central docs, and real-world reports

**Research date:** 2026-02-01
**Valid until:** ~30 days (Next.js is stable, unlikely breaking changes)
