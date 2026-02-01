# Phase 12: SEO Foundation - Context

**Gathered:** 2026-02-01
**Status:** Ready for planning

<domain>
## Phase Boundary

SEO infrastructure for search engine visibility and social sharing. Every marketing page gets proper meta tags, social sharing works correctly, sitemap and robots.txt are configured, and key pages have JSON-LD structured data. Dynamic OG images for all content.

</domain>

<decisions>
## Implementation Decisions

### Meta tag management
- Title format: "Page Name | NearIRM" (page-specific first, brand suffix)
- Descriptions: Template-based with auto-generation fallback, manual override available
- Canonical URLs: Always set on every page (prevents duplicate content issues)
- Keywords/terminology: Claude varies per page context

### OG image generation
- Use Takumi for dynamic OG image generation (not @vercel/og)
- Visual style: Purple accent brand colors + clean typography, minimal design
- Content on images: Title + description + NearIRM logo
- Blog posts: Same treatment as marketing pages (no author info on OG)

### Structured data schemas
- Home page: Organization + WebSite + SoftwareApplication schemas
- Pricing page: Full Product schema with offers (price, currency, availability)
- Blog posts: Article schema with author Person schema
- FAQ sections: FAQPage schema wherever FAQs appear

### Sitemap strategy
- Generation: Dynamic at build time (Next.js generates during build)
- Content: All public content — marketing pages, docs, blog, legal pages
- Priority/changefreq hints: Yes, with sensible defaults (home high, blog medium, etc.)
- Format: Single sitemap.xml (not split)
- lastmod: Real dates for blog/docs, static date for marketing pages

### robots.txt
- Allow all public content (marketing, docs, blog)
- Block /dashboard/* from crawlers
- Auth pages: Not explicitly blocked (implied by route structure)

### Claude's Discretion
- Sitemap exclusions (thank-you pages, etc.)
- Whether to add sitemap reference to robots.txt
- Specific priority values for different page types

</decisions>

<specifics>
## Specific Ideas

- "I'd like to use Takumi as the OG image generator instead of the built-in Vercel one"
- Brand colors (purple accent from Phase 11) should carry through to OG images
- Product structured data on pricing should show actual pricing in search results

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 12-seo-foundation*
*Context gathered: 2026-02-01*
