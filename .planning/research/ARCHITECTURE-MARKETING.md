# Architecture Patterns: Marketing Site Integration

**Project:** NearIRM v1.2 Marketing Site
**Domain:** Marketing site, docs, and blog integration with existing Next.js 16 App Router
**Researched:** 2026-01-31

## Executive Summary

The existing NearIRM application uses Next.js 16 with App Router, route groups for authenticated pages `(authenticated)`, and a comprehensive shadcn/ui component library. Adding a marketing site requires introducing a new `(marketing)` route group with a separate layout while preserving the existing authenticated experience.

**Key architectural decision:** Use route groups to separate marketing and authenticated concerns, with a shared root layout for common providers (tRPC, Theme) and separate sub-layouts for distinct navigation patterns.

## Current Architecture Analysis

### Existing Route Structure

```
src/app/
├── layout.tsx              # Root layout (html, body, providers)
├── (authenticated)/        # Protected dashboard pages
│   ├── layout.tsx          # Auth check + sidebar layout
│   ├── page.tsx            # Dashboard (/)
│   ├── alerts/
│   ├── policies/
│   ├── schedules/
│   ├── settings/
│   └── teams/
├── (app)/                  # Empty route group (unused)
├── auth/                   # Auth pages (login, signup)
│   ├── page.tsx
│   ├── forgot-password/
│   ├── reset-password/
│   └── verify-email/
├── api/                    # API routes (tRPC, webhooks)
├── _components/            # Dashboard-specific components
├── serwist/                # PWA service worker
└── ~offline/               # Offline fallback
```

### Key Observations

1. **Root layout** provides: Poppins font, dark mode, TRPCReactProvider, TooltipProvider, SerwistProvider, Toaster
2. **Authenticated layout** checks session and redirects to `/auth` if not logged in
3. **Current behavior:** Root `/` is the dashboard (inside `(authenticated)`)
4. **No public root page exists** - visitors must authenticate first

### Current Component Architecture

```
src/components/
├── app-sidebar.tsx         # Dashboard sidebar (authenticated only)
├── billing/                # Billing components
└── ui/                     # shadcn/ui primitives (25+ components)
```

## Recommended Architecture

### Route Group Strategy

**Recommended approach:** Parallel route groups with shared root layout.

```
src/app/
├── layout.tsx              # KEEP: Root layout (providers only)
├── (marketing)/            # NEW: Public pages
│   ├── layout.tsx          # Marketing layout (header, footer)
│   ├── page.tsx            # Home page (/)
│   ├── features/
│   │   └── page.tsx
│   ├── pricing/
│   │   └── page.tsx
│   ├── why-nearirm/
│   │   └── page.tsx
│   ├── contact/
│   │   └── page.tsx
│   ├── blog/
│   │   ├── page.tsx        # Blog index
│   │   └── [slug]/
│   │       └── page.tsx    # Blog post
│   └── docs/
│       ├── page.tsx        # Docs index
│       └── [...slug]/
│           └── page.tsx    # Docs pages (catch-all)
├── (authenticated)/        # KEEP: Protected dashboard
│   ├── layout.tsx          # MODIFY: Remove redirect from page.tsx
│   ├── dashboard/          # NEW: Move dashboard here
│   │   └── page.tsx
│   ├── alerts/
│   ├── policies/
│   ├── schedules/
│   ├── settings/
│   └── teams/
├── auth/                   # KEEP: Auth pages
├── api/                    # KEEP: API routes
└── ...
```

### Why This Approach

| Consideration | Decision | Rationale |
|--------------|----------|-----------|
| Multiple root layouts? | NO | Would cause full page reloads on navigation between marketing and auth |
| Shared providers? | YES | Keep TRPCReactProvider, TooltipProvider in root for consistency |
| Separate nav layouts? | YES | Marketing has header/footer; dashboard has sidebar |
| Path conflicts? | Avoided | Marketing gets `/`, dashboard moves to `/dashboard` |

### Layout Hierarchy

```
layout.tsx (root)
├── Providers: TRPCReactProvider, TooltipProvider, SerwistProvider
├── Font: Poppins
└── Theme: dark (later: light mode for marketing)

(marketing)/layout.tsx
├── MarketingHeader (logo, nav, CTA button)
└── MarketingFooter (links, legal, social)

(authenticated)/layout.tsx
├── Auth check (redirect if not logged in)
├── AppSidebar
└── SidebarInset (header, main content)
```

### Breaking Change Consideration

**Current:** `/` is the authenticated dashboard
**Proposed:** `/` is the marketing home page, `/dashboard` is the authenticated dashboard

**Impact:**
- Existing bookmarks to `/` will show marketing page (intended)
- Auth redirects currently go to `/` - must update to `/dashboard`
- Any hardcoded `/` links in dashboard must update

**Migration path:**
1. Move dashboard from `(authenticated)/page.tsx` to `(authenticated)/dashboard/page.tsx`
2. Update auth redirect target from `/` to `/dashboard`
3. Update any internal links referencing `/`

## Component Architecture

### New Component Structure

```
src/components/
├── marketing/              # NEW: Marketing-specific
│   ├── header.tsx          # Marketing header with nav
│   ├── footer.tsx          # Marketing footer
│   ├── hero.tsx            # Hero section component
│   ├── feature-grid.tsx    # Features display
│   ├── pricing-table.tsx   # Pricing component
│   ├── testimonials.tsx    # Testimonials section
│   ├── cta-section.tsx     # Call-to-action blocks
│   └── blog/
│       ├── post-card.tsx   # Blog post preview card
│       └── post-layout.tsx # Full post layout
├── docs/                   # NEW: Documentation-specific
│   ├── sidebar.tsx         # Docs navigation sidebar
│   ├── toc.tsx             # Table of contents
│   └── mdx-components.tsx  # MDX component overrides
├── shared/                 # NEW: Shared across contexts
│   ├── logo.tsx            # Logo component
│   └── theme-toggle.tsx    # Light/dark mode (future)
├── app-sidebar.tsx         # KEEP: Dashboard sidebar
├── billing/                # KEEP: Billing components
└── ui/                     # KEEP: shadcn/ui primitives
```

### Component Sharing Strategy

| Component Type | Marketing | Dashboard | Docs | Blog |
|---------------|-----------|-----------|------|------|
| shadcn/ui primitives | YES | YES | YES | YES |
| Button, Card, etc. | YES | YES | YES | YES |
| Logo | YES | YES | NO | NO |
| Marketing Header | YES | NO | NO | YES |
| Marketing Footer | YES | NO | NO | YES |
| Docs Sidebar | NO | NO | YES | NO |
| App Sidebar | NO | YES | NO | NO |

### shadcn/ui Reuse

Existing shadcn/ui components to reuse in marketing:
- `Button` - CTAs, navigation
- `Card` - Feature cards, pricing cards, testimonials
- `Badge` - Labels, tags
- `Separator` - Section dividers
- `Tabs` - Feature toggles, pricing toggle (monthly/annual)
- `Dialog` - Contact form modal (optional)
- `Tooltip` - Feature explanations

New shadcn/ui components to add:
- `Accordion` - FAQ section
- `NavigationMenu` - Marketing header nav (dropdown menus)

## MDX Integration Strategy

### Recommended Approach: @next/mdx with contentlayer2

**Decision:** Use `@next/mdx` for simple MDX pages + `contentlayer2` for blog/docs content management.

| Tool | Purpose | Why |
|------|---------|-----|
| @next/mdx | MDX file support in pages | Official, minimal overhead |
| contentlayer2 | Content management, type safety | Auto-generated types, frontmatter, maintained fork |

**Why not alternatives:**
- `next-mdx-remote`: Better for CMS content; overkill for local files
- Original `contentlayer`: Unmaintained since Netlify acquisition
- Pure `@next/mdx`: Lacks frontmatter parsing, content enumeration

### contentlayer2 Configuration

```typescript
// contentlayer.config.ts
import { defineDocumentType, makeSource } from 'contentlayer2/source-files';

export const Post = defineDocumentType(() => ({
  name: 'Post',
  filePathPattern: 'blog/**/*.mdx',
  contentType: 'mdx',
  fields: {
    title: { type: 'string', required: true },
    date: { type: 'date', required: true },
    description: { type: 'string', required: true },
    author: { type: 'string', required: true },
    image: { type: 'string' },
    tags: { type: 'list', of: { type: 'string' } },
  },
  computedFields: {
    slug: {
      type: 'string',
      resolve: (post) => post._raw.flattenedPath.replace('blog/', ''),
    },
    url: {
      type: 'string',
      resolve: (post) => `/blog/${post._raw.flattenedPath.replace('blog/', '')}`,
    },
  },
}));

export const Doc = defineDocumentType(() => ({
  name: 'Doc',
  filePathPattern: 'docs/**/*.mdx',
  contentType: 'mdx',
  fields: {
    title: { type: 'string', required: true },
    description: { type: 'string', required: true },
    order: { type: 'number', default: 999 },
  },
  computedFields: {
    slug: {
      type: 'string',
      resolve: (doc) => doc._raw.flattenedPath.replace('docs/', ''),
    },
  },
}));

export default makeSource({
  contentDirPath: 'content',
  documentTypes: [Post, Doc],
});
```

### Content Directory Structure

```
content/
├── blog/
│   ├── introducing-nearirm.mdx
│   ├── on-call-best-practices.mdx
│   └── ...
└── docs/
    ├── getting-started/
    │   ├── index.mdx
    │   ├── quick-start.mdx
    │   └── concepts.mdx
    ├── integrations/
    │   ├── grafana.mdx
    │   ├── prometheus.mdx
    │   └── webhooks.mdx
    ├── api/
    │   └── reference.mdx
    └── guides/
        ├── scheduling.mdx
        └── policies.mdx
```

### MDX Components

```typescript
// src/components/docs/mdx-components.tsx
import type { MDXComponents } from 'mdx/types';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    h1: ({ children }) => <h1 className="scroll-m-20 text-4xl font-bold">{children}</h1>,
    h2: ({ children }) => <h2 className="scroll-m-20 text-3xl font-semibold border-b pb-2">{children}</h2>,
    // ... other heading styles
    code: ({ children }) => <code className="bg-muted px-1 py-0.5 rounded">{children}</code>,
    pre: ({ children }) => <pre className="bg-muted p-4 rounded-lg overflow-x-auto">{children}</pre>,
    // Custom components
    Alert,
    Card,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
    ...components,
  };
}
```

## SEO Infrastructure

### Metadata Architecture

```typescript
// src/app/(marketing)/layout.tsx
import type { Metadata } from 'next';

export const metadata: Metadata = {
  metadataBase: new URL('https://irm.nearlunar.com'),
  title: {
    default: 'NearIRM - Incident Response Management',
    template: '%s | NearIRM',
  },
  description: 'Multi-tenant incident response management. Alerts reach the right person, reliably, every time.',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://irm.nearlunar.com',
    siteName: 'NearIRM',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@nearirm',
  },
  robots: {
    index: true,
    follow: true,
  },
};
```

### Page-Specific Metadata

```typescript
// src/app/(marketing)/pricing/page.tsx
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pricing',
  description: 'Simple, transparent pricing for teams of all sizes.',
  openGraph: {
    title: 'Pricing | NearIRM',
    description: 'Simple, transparent pricing for teams of all sizes.',
  },
};
```

### Dynamic Metadata for Blog/Docs

```typescript
// src/app/(marketing)/blog/[slug]/page.tsx
import { allPosts } from 'contentlayer/generated';
import type { Metadata } from 'next';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = allPosts.find((p) => p.slug === slug);

  if (!post) return { title: 'Post Not Found' };

  return {
    title: post.title,
    description: post.description,
    openGraph: {
      title: post.title,
      description: post.description,
      type: 'article',
      publishedTime: post.date,
      authors: [post.author],
      images: post.image ? [{ url: post.image }] : undefined,
    },
  };
}

export async function generateStaticParams() {
  return allPosts.map((post) => ({ slug: post.slug }));
}
```

### Sitemap Generation

```typescript
// src/app/sitemap.ts
import { allPosts, allDocs } from 'contentlayer/generated';
import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://irm.nearlunar.com';

  // Static marketing pages
  const staticPages = [
    { url: baseUrl, lastModified: new Date(), priority: 1.0 },
    { url: `${baseUrl}/features`, lastModified: new Date(), priority: 0.9 },
    { url: `${baseUrl}/pricing`, lastModified: new Date(), priority: 0.9 },
    { url: `${baseUrl}/why-nearirm`, lastModified: new Date(), priority: 0.8 },
    { url: `${baseUrl}/contact`, lastModified: new Date(), priority: 0.7 },
    { url: `${baseUrl}/blog`, lastModified: new Date(), priority: 0.8 },
    { url: `${baseUrl}/docs`, lastModified: new Date(), priority: 0.8 },
  ];

  // Blog posts
  const blogPages = allPosts.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: new Date(post.date),
    priority: 0.6,
  }));

  // Doc pages
  const docPages = allDocs.map((doc) => ({
    url: `${baseUrl}/docs/${doc.slug}`,
    lastModified: new Date(),
    priority: 0.7,
  }));

  return [...staticPages, ...blogPages, ...docPages];
}
```

### robots.txt

```typescript
// src/app/robots.ts
import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/dashboard/', '/auth/', '/_next/'],
      },
    ],
    sitemap: 'https://irm.nearlunar.com/sitemap.xml',
  };
}
```

### Structured Data (JSON-LD)

```typescript
// src/components/marketing/structured-data.tsx
interface OrganizationSchemaProps {
  name: string;
  url: string;
  logo: string;
}

export function OrganizationSchema({ name, url, logo }: OrganizationSchemaProps) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name,
    url,
    logo,
    sameAs: [
      'https://twitter.com/nearirm',
      'https://github.com/nearirm',
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

interface BlogPostSchemaProps {
  title: string;
  description: string;
  datePublished: string;
  author: string;
  url: string;
  image?: string;
}

export function BlogPostSchema(props: BlogPostSchemaProps) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: props.title,
    description: props.description,
    datePublished: props.datePublished,
    author: {
      '@type': 'Person',
      name: props.author,
    },
    url: props.url,
    image: props.image,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
```

## Rendering Strategy

### Per-Page Decisions

| Page | Rendering | Rationale |
|------|-----------|-----------|
| Home `/` | Static | Rarely changes, SSG for fast TTFB |
| Features | Static | Rarely changes |
| Pricing | Static | Update when pricing changes |
| Why NearIRM | Static | Rarely changes |
| Contact | Static | Form submission handled client-side |
| Blog index | ISR (1 hour) | Updates when new posts added |
| Blog posts | Static | Pre-rendered at build time |
| Docs index | ISR (1 hour) | Updates when docs change |
| Doc pages | Static | Pre-rendered at build time |
| Dashboard | Dynamic | User-specific, real-time data |

### ISR Configuration

```typescript
// src/app/(marketing)/blog/page.tsx
export const revalidate = 3600; // Revalidate every hour

// For individual blog posts (already static via generateStaticParams)
// No revalidate needed - they're generated at build time
```

## Build Order Recommendations

Based on dependencies and architectural patterns, recommend this phase structure:

### Phase 1: Route Structure Foundation

**Scope:** Create route groups, move dashboard, update redirects

1. Create `(marketing)` route group with minimal layout
2. Move dashboard from `(authenticated)/page.tsx` to `(authenticated)/dashboard/page.tsx`
3. Update auth redirects to `/dashboard`
4. Create placeholder marketing home page at `(marketing)/page.tsx`
5. Verify no path conflicts

**Why first:** All subsequent work depends on correct routing.

### Phase 2: Marketing Layout and Components

**Scope:** Header, footer, shared marketing components

1. Create `MarketingHeader` component
2. Create `MarketingFooter` component
3. Create `(marketing)/layout.tsx` using these
4. Add `NavigationMenu` from shadcn/ui
5. Create shared `Logo` component
6. Create basic marketing section components (Hero, FeatureGrid, etc.)

**Why second:** Layout provides structure for all marketing pages.

### Phase 3: Static Marketing Pages

**Scope:** Core marketing pages (home, features, pricing, contact)

1. Build home page with Hero, features overview, CTA
2. Build features page with detailed feature sections
3. Build pricing page with pricing table
4. Build "Why NearIRM" page
5. Build contact page with form

**Why third:** Core marketing content before content-heavy blog/docs.

### Phase 4: MDX Infrastructure

**Scope:** Set up contentlayer2, MDX components

1. Install and configure contentlayer2
2. Create `content/` directory structure
3. Configure `mdx-components.tsx`
4. Create sample blog post and doc page
5. Verify MDX rendering works

**Why fourth:** Enables blog and docs development.

### Phase 5: Blog

**Scope:** Blog index and post pages

1. Create blog index page with post listing
2. Create blog post page template
3. Create `PostCard` component
4. Add blog to sitemap
5. Add blog post structured data

**Why fifth:** Blog is simpler than docs (no sidebar nav).

### Phase 6: Documentation

**Scope:** Docs with sidebar navigation

1. Create docs sidebar component
2. Create docs layout with sidebar
3. Create docs index page
4. Create catch-all docs route `[...slug]`
5. Add table of contents component
6. Add docs to sitemap

**Why sixth:** Most complex content structure, benefits from blog learnings.

### Phase 7: SEO Finalization

**Scope:** Complete SEO infrastructure

1. Configure root metadata with metadataBase
2. Add page-specific metadata to all pages
3. Create sitemap.ts
4. Create robots.ts
5. Add structured data components
6. Add OG image generation (optional)
7. Validate with Google Rich Results Test

**Why last:** SEO is cross-cutting, easier once content exists.

## Theme Considerations

### Current State

- App is dark mode only (`html className="dark"`)
- No theme toggle exists
- All components styled for dark mode

### Recommendation for Marketing

**Option A (Recommended):** Marketing pages support light mode

- More conventional for marketing/landing pages
- Better for readability of long-form content (docs, blog)
- Can use `next-themes` (already installed as dependency)
- Dashboard stays dark-only (or gets toggle later)

**Option B:** Keep dark mode everywhere

- Simpler, no theme switching complexity
- Consistent brand identity
- May feel unusual for marketing pages

**Implementation if Option A:**

```typescript
// src/app/(marketing)/layout.tsx
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="light"> {/* Override dark mode for marketing */}
      <MarketingHeader />
      <main>{children}</main>
      <MarketingFooter />
    </div>
  );
}
```

Or with theme provider:

```typescript
// Use next-themes ThemeProvider with specific context for marketing
```

## Anti-Patterns to Avoid

### Anti-Pattern 1: Separate Root Layouts

**Problem:** Creating truly separate root layouts (removing app/layout.tsx) causes:
- Full page reloads when navigating between marketing and auth
- Need to duplicate providers in each root layout
- Harder to share state across the app

**Instead:** Keep single root layout with providers; use route group layouts for visual differences.

### Anti-Pattern 2: MDX Pages in route.ts

**Problem:** Trying to use MDX files directly as route handlers.

**Instead:** Use contentlayer2 to process MDX files, import content in page.tsx components.

### Anti-Pattern 3: Mixing Auth in Marketing Layout

**Problem:** Adding auth checks to marketing layout.

**Instead:** Marketing layout should be purely public. Auth-gated content belongs in `(authenticated)`.

### Anti-Pattern 4: Inline Metadata in Components

**Problem:** Defining metadata inside client components or nested deeply.

**Instead:** Export metadata from page.tsx or layout.tsx files at the route level.

### Anti-Pattern 5: Over-Engineering the First Version

**Problem:** Building complex features (dark/light toggle, animations, etc.) before core content exists.

**Instead:** Start with static content, add polish later.

## Integration Points Summary

| Integration Point | Files Affected | Change Type |
|------------------|----------------|-------------|
| Root layout | `src/app/layout.tsx` | Minimal (metadata update) |
| Authenticated layout | `src/app/(authenticated)/layout.tsx` | Update redirect target |
| Dashboard page | `src/app/(authenticated)/page.tsx` | Move to `/dashboard` |
| Auth flow | `src/app/auth/_components/auth-form.tsx` | Update success redirect |
| Next.js config | `next.config.js` | Add contentlayer plugin |
| Package.json | `package.json` | Add contentlayer2, @next/mdx deps |
| New marketing layout | `src/app/(marketing)/layout.tsx` | Create new |
| Marketing components | `src/components/marketing/*` | Create new |
| MDX components | `src/components/docs/mdx-components.tsx` | Create new |
| Sitemap | `src/app/sitemap.ts` | Create new |
| Robots | `src/app/robots.ts` | Create new |
| Content directory | `content/**/*.mdx` | Create new |
| Contentlayer config | `contentlayer.config.ts` | Create new |

## Confidence Assessment

| Area | Confidence | Rationale |
|------|------------|-----------|
| Route group structure | HIGH | Official Next.js documentation, well-established pattern |
| Layout separation | HIGH | Current codebase follows this pattern already |
| contentlayer2 | MEDIUM | Active maintained fork, but still in development |
| MDX integration | HIGH | Official @next/mdx + well-documented contentlayer2 |
| SEO (metadata, sitemap) | HIGH | Next.js 15/16 built-in APIs |
| shadcn/ui marketing components | HIGH | Extensive ecosystem of templates |
| Theme toggle | MEDIUM | next-themes installed, but adds complexity |

## Sources

**Route Groups and Layouts:**
- [Next.js Route Groups Documentation](https://nextjs.org/docs/app/api-reference/file-conventions/route-groups)
- [Multiple Root Layouts in Next.js](https://www.nico.fyi/blog/next-js-multiple-root-layout)
- [Next.js 15 App Router Guide](https://medium.com/@livenapps/next-js-15-app-router-a-complete-senior-level-guide-0554a2b820f7)

**MDX Integration:**
- [Next.js MDX Guide](https://nextjs.org/docs/app/guides/mdx)
- [Getting started with Next.js 15 and MDX](https://dev.to/ptpaterson/getting-started-with-nextjs-15-and-mdx-305k)
- [contentlayer2 GitHub](https://github.com/timlrx/contentlayer2)
- [Contentlayer Comparison](https://contentlayer.dev/docs/concepts/comparison-d7093dfb)

**SEO:**
- [Next.js generateMetadata](https://nextjs.org/docs/app/api-reference/functions/generate-metadata)
- [Next.js Sitemap](https://nextjs.org/docs/app/api-reference/functions/generate-sitemaps)
- [How to Configure SEO in Next.js 16](https://jsdevspace.substack.com/p/how-to-configure-seo-in-nextjs-16)
- [Complete Next.js SEO Guide](https://www.adeelhere.com/blog/2025-12-09-complete-nextjs-seo-guide-from-zero-to-hero)

**Component Ecosystem:**
- [Launch UI](https://www.launchuicomponents.com/)
- [Page UI](https://pageui.shipixen.com/)
- [Shadcn Landing Page Templates](https://www.shadcn.io/template/category/landing-page)

**Rendering Strategies:**
- [When to Use SSR, SSG, or ISR](https://bitskingdom.com/blog/nextjs-when-to-use-ssr-vs-ssg-vs-isr/)
- [Hybrid Next.js Rendering Playbook](https://medium.com/@Nexumo_/hybrid-next-js-rendering-the-real-world-playbook-d5a264369436)

---
*Architecture researched: 2026-01-31*
*For: NearIRM v1.2 Marketing Site Milestone*
