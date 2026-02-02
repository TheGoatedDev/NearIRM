# Marketing Site & Documentation Pitfalls

**Domain:** Adding marketing site, documentation, and SEO to existing Next.js SaaS app
**Researched:** 2026-01-31
**Confidence:** HIGH
**Context:** NearIRM v1.2 — marketing site, docs, blog, SEO for PagerDuty alternative positioning

## Critical Pitfalls

Mistakes that cause rewrites, significant delays, or SEO damage.

---

### Pitfall 1: Route Group Collision Between Marketing and App

**What goes wrong:**
Marketing pages and authenticated app pages conflict in the URL namespace. Creating `(marketing)/pricing/page.tsx` and having an authenticated `(authenticated)/pricing/page.tsx` (unlikely but illustrative) would cause a build error. More commonly, developers forget that route groups don't create URL isolation—they just organize code. A marketing `/about` page could conflict with a future app feature using the same path.

**Why it happens:**
Next.js route groups `(marketing)` and `(authenticated)` share the same URL hierarchy. The folders in parenthesis are omitted from the URL. Developers unfamiliar with this expect path isolation and are surprised when builds fail or routes conflict.

**Warning signs:**
- Build error: "Conflicting app routes"
- URL paths that feel awkward to avoid collisions (e.g., `/product/pricing` instead of `/pricing`)
- No clear convention for which paths belong to marketing vs. app
- Root layout doesn't exist, causing home page to be unreachable

**Prevention:**
1. Document URL namespace ownership before building:
   - Marketing owns: `/`, `/pricing`, `/features`, `/about`, `/blog/*`, `/docs/*`, `/why-nearirm`
   - App owns: `/alerts/*`, `/schedules/*`, `/policies/*`, `/teams/*`, `/settings/*`
   - Auth owns: `/auth/*`
2. Use existing route group structure—NearIRM already has `(authenticated)` and `(app)` groups
3. Add marketing pages to a new `(marketing)` route group
4. Ensure root `layout.tsx` remains and home `page.tsx` is in one group (e.g., `(marketing)/page.tsx`)
5. Test that navigation between root layouts triggers full page reload (expected behavior)

**Phase to address:**
Phase 1 (Project Structure) — Route organization must be established before any marketing pages are created.

---

### Pitfall 2: Missing mdx-components.tsx Breaking MDX Entirely

**What goes wrong:**
MDX files fail to render. Developer sees cryptic error: "Add the 'use client' directive at the top of the file." Pages appear blank. Hours wasted debugging what seems like a React Server Component issue.

**Why it happens:**
The `mdx-components.tsx` file is **required** when using `@next/mdx` with App Router—"will not work without it." This is easy to miss because the official docs mention it but don't emphasize how absolutely mandatory it is. The error message doesn't mention the missing file.

**Warning signs:**
- MDX content not rendering
- "use client" directive errors on pages that shouldn't need client components
- MDX setup "worked before" with Pages Router but fails with App Router
- No `mdx-components.tsx` file at project root or `src/` root

**Prevention:**
1. Create `mdx-components.tsx` at `/src/mdx-components.tsx` (or project root if no src/) immediately when adding MDX support:
   ```tsx
   import type { MDXComponents } from 'mdx/types'

   export function useMDXComponents(components: MDXComponents): MDXComponents {
     return {
       ...components,
     }
   }
   ```
2. Configure `next.config.js` with `@next/mdx` and `pageExtensions: ["js", "jsx", "mdx", "ts", "tsx"]`
3. Test MDX rendering with a simple page before building the full docs/blog system
4. If using Fumadocs or similar framework, follow their specific setup requirements—they may handle this differently

**Phase to address:**
Phase 2 (Documentation Framework Setup) — Validate MDX renders before writing any content.

---

### Pitfall 3: SEO Metadata Not Rendering Due to Client Components

**What goes wrong:**
Page titles, descriptions, and Open Graph tags don't appear in search results or social previews. Inspection shows metadata is missing from HTML source. Google Search Console shows pages with no title.

**Why it happens:**
The `metadata` object and `generateMetadata` function can only be exported from **Server Components**. If a page uses "use client" (common for interactive marketing pages), metadata exports are silently ignored. Developers see no error—the page just has no SEO metadata.

**Warning signs:**
- View source shows generic or missing `<title>` tags
- Social previews show wrong or missing images/descriptions
- Google Search Console reports "Title not found" or duplicate titles
- Interactive pages (with forms, animations) have no metadata
- Using "use client" at page level instead of component level

**Prevention:**
1. Keep page.tsx files as Server Components—move interactivity into child components
2. Structure interactive pages as:
   ```tsx
   // page.tsx (Server Component - can export metadata)
   export const metadata = { title: 'Pricing', description: '...' }
   export default function Page() {
     return <PricingPageContent /> // Client component
   }

   // _components/pricing-page-content.tsx
   "use client"
   export function PricingPageContent() { /* interactive content */ }
   ```
3. Use `generateMetadata` for dynamic pages (blog posts, docs pages)
4. Test by viewing page source—metadata should be in initial HTML, not hydrated
5. Use Facebook Sharing Debugger and Twitter Card Validator to verify OG tags

**Phase to address:**
Phase 3 (SEO Foundation) — Establish metadata patterns before building pages.

---

### Pitfall 4: Standalone Output Breaking Static Marketing Pages

**What goes wrong:**
Marketing pages that should be fast static HTML are slow because they're server-rendered on every request. Or worse: deployment fails because static assets aren't being served correctly. The `output: "standalone"` configuration optimized for the Docker/Coolify deployment conflicts with static site expectations.

**Why it happens:**
NearIRM uses `output: "standalone"` in `next.config.js` for Docker deployment. This mode optimizes for server-rendered apps and doesn't copy `/public` or `/.next/static` folders by default. Marketing pages that could be static are treated as dynamic. CDN caching becomes complicated.

**Warning signs:**
- Marketing pages have TTFB > 200ms (should be < 50ms for static)
- `x-nextjs-cache: MISS` on every request for marketing pages
- Static assets 404ing in production but working in dev
- Lighthouse performance scores lower than expected for static content

**Prevention:**
1. Use `force-static` for marketing pages that don't need dynamic data:
   ```tsx
   // (marketing)/pricing/page.tsx
   export const dynamic = 'force-static'
   export const revalidate = 3600 // Revalidate every hour
   ```
2. Ensure Dockerfile copies static folders after build:
   ```dockerfile
   COPY --from=builder /app/.next/static ./.next/static
   COPY --from=builder /app/public ./public
   ```
3. Configure CDN/reverse proxy to cache `/` and marketing paths aggressively
4. Consider Incremental Static Regeneration (ISR) for pages that change occasionally (pricing, features)
5. Test production build locally with `pnpm preview` before deploying

**Phase to address:**
Phase 1 (Project Structure) — Verify static generation works with current deployment setup.

---

### Pitfall 5: Documentation Framework Fighting Existing App Patterns

**What goes wrong:**
Installing a docs framework (Fumadocs, Nextra, Docusaurus) causes build errors, conflicting dependencies, or styling conflicts. The framework's opinions about routing, styling, or configuration clash with NearIRM's existing setup.

**Why it happens:**
Docs frameworks are often designed as standalone projects. Integrating into an existing Next.js app requires careful adaptation. Common conflicts:
- Tailwind configuration conflicts (different versions, plugins)
- MDX configuration overwriting existing setup
- Route handling assumptions
- Layout structure incompatibilities
- PostCSS plugin conflicts

**Warning signs:**
- Build errors after installing docs framework
- Styling broken across entire app after docs integration
- TypeScript errors about conflicting module definitions
- "Cannot find module" errors for docs framework components
- Docs routes 404 while app routes work (or vice versa)

**Prevention:**
1. **Evaluate Fumadocs specifically** — it's designed to integrate into existing Next.js apps ("portable to any React.js framework") rather than be standalone
2. Before installing, check compatibility:
   - Fumadocs requires ESM-only config (next.config.mjs)
   - Check Tailwind version compatibility (NearIRM uses v4.1.18)
   - Review source.config.ts requirements
3. Install in isolated branch, test full build before merging
4. Consider `/docs` as a separate route group with its own layout
5. If conflicts persist, consider docs as separate Vercel project with subdomain (`docs.irm.nearlunar.com`)
6. Alternatively: Use simple MDX with `@next/mdx` without a framework—more work but fewer conflicts

**Phase to address:**
Phase 2 (Documentation Framework Setup) — Framework selection and integration testing before content creation.

---

### Pitfall 6: sitemap.xml Excluding Authenticated App Routes (or Including Them)

**What goes wrong:**
Either: Marketing pages missing from sitemap, hurting SEO indexing. Or: Authenticated app routes included in sitemap, wasting crawl budget and confusing search engines with 302 redirects to login.

**Why it happens:**
Sitemap generation needs explicit configuration to know which routes are public marketing pages vs. private app pages. Default sitemap generators often include everything or use heuristics that fail for hybrid apps.

**Warning signs:**
- Google Search Console shows crawl errors for authenticated routes
- Marketing pages not appearing in search results
- Sitemap includes `/settings/*`, `/alerts/*` (should be excluded)
- Sitemap missing `/blog/*`, `/docs/*` (should be included)
- Dynamic blog/docs pages not in sitemap

**Prevention:**
1. Use Next.js built-in sitemap generation (`app/sitemap.ts`):
   ```typescript
   export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
     const staticPages = [
       { url: 'https://irm.nearlunar.com/', lastModified: new Date() },
       { url: 'https://irm.nearlunar.com/pricing', lastModified: new Date() },
       { url: 'https://irm.nearlunar.com/features', lastModified: new Date() },
     ]

     const blogPosts = await getBlogPosts() // Fetch from MDX files
     const blogUrls = blogPosts.map(post => ({
       url: `https://irm.nearlunar.com/blog/${post.slug}`,
       lastModified: post.updatedAt,
     }))

     return [...staticPages, ...blogUrls]
   }
   ```
2. Explicitly exclude authenticated routes—don't use automatic discovery
3. Add `robots.txt` with `Disallow: /alerts/`, `Disallow: /settings/`, etc.
4. Test sitemap manually: `curl https://irm.nearlunar.com/sitemap.xml`
5. Submit sitemap to Google Search Console and monitor crawl status

**Phase to address:**
Phase 3 (SEO Foundation) — Sitemap configuration as part of technical SEO setup.

---

### Pitfall 7: robots.txt Blocking Critical Assets

**What goes wrong:**
CSS, JavaScript, or images blocked by robots.txt. Pages render incorrectly for search engine crawlers. Google Search Console shows "Blocked resources" warnings. Rich results fail because JSON-LD can't be parsed.

**Why it happens:**
Developers add `Disallow` rules too broadly. Blocking `/_next/` or `/static/` breaks how Google renders pages. Next.js serves critical assets from these paths.

**Warning signs:**
- Google Search Console "URL Inspection" shows rendering issues
- "Blocked by robots.txt" errors for `.js` or `.css` files
- Pages look broken in Google's mobile-friendly test
- Core Web Vitals showing worse scores than actual user experience

**Prevention:**
1. **Never block `/_next/` or `/static/`** — these are required for rendering
2. Use specific disallows for app routes only:
   ```typescript
   // app/robots.ts
   export default function robots(): MetadataRoute.Robots {
     return {
       rules: {
         userAgent: '*',
         allow: '/',
         disallow: ['/alerts/', '/settings/', '/teams/', '/schedules/', '/policies/', '/auth/'],
       },
       sitemap: 'https://irm.nearlunar.com/sitemap.xml',
     }
   }
   ```
3. Test with Google Search Console's robots.txt tester
4. Use URL Inspection tool to verify pages render correctly
5. Check that marketing pages allow full crawling

**Phase to address:**
Phase 3 (SEO Foundation) — robots.txt as part of technical SEO setup.

---

## Moderate Pitfalls

Mistakes that cause delays or technical debt but are recoverable.

---

### Pitfall 8: Blog/Docs URLs Without Trailing Slash Consistency

**What goes wrong:**
Some pages accessible at `/blog/post` and `/blog/post/`. Google indexes both as separate pages. Canonical URLs inconsistent. Internal links sometimes include trailing slash, sometimes don't.

**Why it happens:**
Next.js has configurable trailing slash behavior. Without explicit configuration, behavior varies. Different team members create links differently.

**Prevention:**
1. Set explicit `trailingSlash` in `next.config.js`:
   ```js
   const config = {
     trailingSlash: false, // or true, but be consistent
     // ...
   }
   ```
2. Add canonical URLs to all pages via metadata
3. Redirect opposite pattern (if no trailing slash, redirect trailing slash URLs)
4. Lint internal links for consistency
5. Configure CMS or MDX tooling to generate consistent URLs

**Phase to address:**
Phase 3 (SEO Foundation)

---

### Pitfall 9: Pricing Page Without Clear Value Differentiation

**What goes wrong:**
Visitors land on pricing page but can't quickly understand why NearIRM is better than free/cheap alternatives or worth switching from PagerDuty. Conversion rate stays low despite traffic.

**Why it happens:**
Developers list features without explaining outcomes. Pricing tiers are based on technical limitations (API calls, users) rather than customer value. No comparison to competitors. No social proof specific to each tier.

**Warning signs:**
- Pricing page bounce rate > 70%
- Users visiting pricing then not signing up
- Support tickets asking "What's the difference between plans?"
- No conversion tracking on pricing page

**Prevention:**
1. Structure pricing around use cases, not features:
   - "For small teams (1-5 engineers)" not "Basic"
   - "For growing teams (5-20 engineers)" not "Pro"
2. Include PagerDuty comparison directly: "NearIRM vs PagerDuty" row
3. Show specific metrics: "Used by 50+ teams to reduce MTTR by 40%" not "Trusted by many"
4. Highlight the key differentiator: Simplicity vs. PagerDuty's complexity
5. Add testimonials from teams who switched from PagerDuty
6. Include FAQ addressing common objections

**Phase to address:**
Phase 4 (Landing Page & Pricing)

---

### Pitfall 10: Competitor Comparison Page That Invites Lawsuits

**What goes wrong:**
"NearIRM vs PagerDuty" page makes claims that are false, misleading, or trademark-infringing. PagerDuty sends cease-and-desist. Page must be taken down, damaging SEO and credibility.

**Why it happens:**
Developers write comparison content without legal review. Using competitor logos without permission. Making claims about competitor pricing or features that are outdated or false.

**Warning signs:**
- Using competitor logos prominently
- Making claims about competitor pricing without citation
- Claiming features competitor "doesn't have" (may be false)
- No disclaimers about information accuracy
- Competitor's trademark used in URLs without "vs" or "alternative" framing

**Prevention:**
1. Use "Alternative to PagerDuty" framing, not direct comparisons
2. Never use competitor logos without permission—describe with text
3. Cite sources for all competitor information (public pricing pages, feature docs)
4. Add disclaimer: "Information accurate as of [date]. Verify current features on official sites."
5. Focus on your strengths, not competitor weaknesses
6. URL pattern: `/alternative-to-pagerduty` or `/vs/pagerduty`, not `/pagerduty-sucks`
7. Consider legal review before publishing

**Phase to address:**
Phase 5 (Competitor Pages)

---

### Pitfall 11: Documentation Search Not Working or Too Slow

**What goes wrong:**
Docs search returns irrelevant results, takes too long, or simply doesn't work. Users can't find information, leading to support tickets and frustration.

**Why it happens:**
Client-side search indexes become large (>1MB) causing slow page loads. Server-side search requires infrastructure setup. Search implementations are often afterthoughts.

**Prevention:**
1. If using Fumadocs, leverage built-in search functionality
2. For custom MDX setup:
   - Use FlexSearch or Pagefind for client-side search (< 100 pages)
   - Use Algolia DocSearch (free for open source/documentation) for larger docs
3. Pre-build search index at build time, not runtime
4. Test search performance with realistic content volume
5. Provide fallback navigation (good sidebar, table of contents) when search fails

**Phase to address:**
Phase 2 (Documentation Framework Setup)

---

### Pitfall 12: Blog Posts Without Dates Breaking Trust

**What goes wrong:**
Blog posts have no publication date or show incorrect dates. Readers can't tell if content is current. SEO suffers because Google values freshness signals.

**Why it happens:**
MDX frontmatter doesn't enforce date fields. Developers forget to add dates. Date formatting inconsistent between posts.

**Prevention:**
1. Define strict frontmatter schema with required fields:
   ```typescript
   const postSchema = z.object({
     title: z.string(),
     description: z.string(),
     publishedAt: z.coerce.date(),
     updatedAt: z.coerce.date().optional(),
     author: z.string(),
   })
   ```
2. Validate frontmatter at build time—fail build if missing
3. Display dates prominently on blog posts
4. Include `datePublished` and `dateModified` in JSON-LD structured data
5. Use `lastModified` in sitemap entries

**Phase to address:**
Phase 6 (Blog Setup)

---

## Minor Pitfalls

Annoyances that are easily fixable but worth avoiding.

---

### Pitfall 13: Marketing Page Images Not Optimized

**What goes wrong:**
Landing page loads slowly due to unoptimized hero images. Lighthouse flags image issues. LCP (Largest Contentful Paint) fails Core Web Vitals.

**Prevention:**
1. Always use `next/image` component for marketing images
2. Use `priority` prop for above-the-fold images (hero, logo)
3. Specify `width` and `height` to prevent layout shift
4. Use modern formats (WebP, AVIF) via Next.js automatic optimization
5. Lazy load below-fold images (default behavior)

**Phase to address:**
Phase 4 (Landing Page & Pricing)

---

### Pitfall 14: Social Share Images Not Rendering

**What goes wrong:**
Sharing NearIRM links on Twitter/LinkedIn shows generic or broken preview. OG images return 404 or are wrong dimensions.

**Prevention:**
1. Create OG images at correct dimensions (1200x630 for Open Graph)
2. Use absolute URLs for OG images (not relative paths)
3. Test with social platform debuggers before launch:
   - https://developers.facebook.com/tools/debug/
   - https://cards-dev.twitter.com/validator
4. Consider dynamic OG images with `@vercel/og` for blog posts/docs
5. Verify OG images work in production, not just development

**Phase to address:**
Phase 3 (SEO Foundation)

---

### Pitfall 15: No 404 Page for Marketing Routes

**What goes wrong:**
Invalid marketing URLs show the app's authenticated 404 page or a generic error. Users who mistype URLs get confused. SEO crawlers see inconsistent error handling.

**Prevention:**
1. Create marketing-specific `not-found.tsx` in `(marketing)` route group
2. Ensure it matches marketing site design, not app design
3. Include helpful navigation: search, popular pages, contact
4. Return proper 404 status code (Next.js handles automatically with not-found.tsx)

**Phase to address:**
Phase 4 (Landing Page & Pricing)

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| Project Structure | Route group conflicts | Document URL ownership, use existing group patterns |
| Documentation Framework | Integration conflicts | Test Fumadocs in isolation, consider simpler MDX-only approach |
| SEO Foundation | Metadata on client components | Keep pages as Server Components, move interactivity to children |
| SEO Foundation | robots.txt blocking assets | Never block `/_next/`, test with Google tools |
| Landing Page | Poor performance with standalone output | Use `force-static`, verify static generation |
| Pricing Page | Feature lists instead of value props | Focus on outcomes, include competitor comparison |
| Competitor Pages | Legal issues with claims | Use "alternative to" framing, cite sources, add disclaimers |
| Blog Setup | Missing dates and metadata | Enforce schema validation, fail build on missing fields |

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **MDX rendering:** Often missing mdx-components.tsx — verify file exists and MDX renders
- [ ] **Metadata export:** Often on client components — verify metadata appears in HTML source
- [ ] **Sitemap:** Often includes authenticated routes — verify only public pages listed
- [ ] **robots.txt:** Often blocks assets — test with Google Search Console tools
- [ ] **Static generation:** Often dynamic when should be static — check response headers for cache status
- [ ] **OG images:** Often relative URLs or wrong size — test with social platform debuggers
- [ ] **Canonical URLs:** Often missing or inconsistent — verify every page has canonical
- [ ] **Trailing slashes:** Often inconsistent — verify redirects work correctly
- [ ] **Mobile responsiveness:** Often broken on marketing pages — test hero images, pricing tables
- [ ] **Analytics tracking:** Often missing on marketing pages — verify events fire on conversions

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Route group conflicts | LOW | 1. Rename conflicting routes 2. Update internal links 3. Add redirects for any indexed URLs |
| Missing mdx-components.tsx | LOW | 1. Create file 2. Rebuild — instant fix |
| Metadata not rendering | LOW | 1. Refactor to Server Components 2. Move interactivity to child components |
| Assets blocked by robots.txt | LOW | 1. Update robots.txt 2. Wait for re-crawl (or request via Search Console) |
| Standalone output issues | MEDIUM | 1. Configure force-static 2. Update Dockerfile 3. Test deployment thoroughly |
| Sitemap wrong routes | LOW | 1. Fix sitemap.ts 2. Resubmit to Search Console |
| Competitor page legal issues | HIGH | 1. Remove problematic content immediately 2. Rewrite with safe framing 3. Consider legal consultation |
| Docs framework conflicts | MEDIUM | 1. Remove framework 2. Fix conflicts 3. Consider simpler MDX-only approach |

## Sources

### Next.js & MDX Documentation
- [Next.js MDX Guide](https://nextjs.org/docs/app/guides/mdx) — official MDX configuration
- [mdx-components.js File Convention](https://nextjs.org/docs/app/api-reference/file-conventions/mdx-components) — required file for App Router
- [Route Groups](https://nextjs.org/docs/app/api-reference/file-conventions/route-groups) — organizing without affecting URLs
- [generateMetadata](https://nextjs.org/docs/app/api-reference/functions/generate-metadata) — dynamic metadata generation
- [Static Site Generation](https://nextjs.org/docs/pages/building-your-application/rendering/static-site-generation) — SSG patterns
- [output: standalone](https://nextjs.org/docs/pages/api-reference/config/next-config-js/output) — Docker deployment mode

### SEO Best Practices
- [How to Configure SEO in Next.js 16](https://jsdevspace.substack.com/p/how-to-configure-seo-in-nextjs-16) — comprehensive SEO guide
- [12 Common SaaS SEO Mistakes to Avoid](https://wiserank.co.uk/12-common-saas-seo-mistakes-to-avoid/) — SaaS-specific pitfalls
- [Technical SEO Mistakes to Avoid in 2026](https://whitehat-seo.co.uk/blog/technical-seo-mistakes-to-avoid) — Core Web Vitals, crawling, indexing

### Documentation Frameworks
- [Fumadocs](https://www.fumadocs.dev/) — React.js docs framework with Next.js support
- [Fumadocs Tips for Existing Next.js Projects](https://www.vinzius.com/post/fumadocs-tips-converting-existing-nextjs-project/) — integration guidance

### Landing Page & Conversion
- [Best Next.js Landing Page Layouts for High SaaS Conversions](https://www.zignuts.com/blog/nextjs-landing-page-layouts) — layout patterns
- [Conversion Rate Optimization for SaaS](https://www.postdigitalist.xyz/blog/conversion-rate-optimization-saas) — common CRO mistakes
- [SaaS Pricing Page Best Practices](https://www.designstudiouiux.com/blog/saas-pricing-page-design-best-practices/) — pricing design patterns

### Competitor Analysis
- [Top 10 PagerDuty Alternatives 2026](https://www.g2.com/products/pagerduty/competitors/alternatives) — market landscape
- [5 Best PagerDuty Alternatives](https://betterstack.com/community/comparisons/pagerduty-alternatives/) — competitor positioning examples

### Architecture Patterns
- [Next.js Architecture in 2026](https://www.yogijs.tech/blog/nextjs-project-architecture-app-router) — server-first, client-islands patterns
- [MDX Blog Gotcha](https://www.appadiem.com/blog/nextjs-app-router-mdx-gotcha) — common MDX errors

---
*Pitfalls research for: Marketing Site, Documentation, and SEO*
*Project: NearIRM v1.2*
*Researched: 2026-01-31*
