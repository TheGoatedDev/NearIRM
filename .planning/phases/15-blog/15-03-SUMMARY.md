---
phase: 15-blog
plan: 03
subsystem: ui
tags: [mdx, next-app-router, og-image, seo, json-ld, blog]

# Dependency graph
requires:
  - phase: 15-01
    provides: Blog collection, author/category configs, query helpers
provides:
  - Individual blog post page with MDX rendering
  - TOC sidebar navigation component
  - Related posts section with category-based scoring
  - Dynamic OG image generation per post
  - JSON-LD BlogPosting structured data
affects: [15-04 (RSS feed), blog-maintenance]

# Tech tracking
tech-stack:
  added: []
  patterns: [fumadocs MDX rendering, ImageResponse OG generation, related posts scoring]

key-files:
  created:
    - src/app/(public)/blog/[slug]/page.tsx
    - src/app/(public)/blog/[slug]/opengraph-image.tsx
    - src/app/(public)/blog/_components/table-of-contents.tsx
    - src/app/(public)/blog/_components/related-posts.tsx
    - src/lib/blog/calculate-related.ts
  modified: []

key-decisions:
  - "Used fumadocs-core TOCItemType for TOC structure (consistent with docs)"
  - "Related posts scored by shared category count, sorted by score then date"
  - "OG image matches existing /api/og design with NearIRM Blog branding"

patterns-established:
  - "Blog post layout: two-column grid (content + TOC sidebar)"
  - "Related posts pattern: getRelatedPosts() with category scoring algorithm"
  - "Dynamic OG images: opengraph-image.tsx files in route directories"

# Metrics
duration: 4min
completed: 2026-02-02
---

# Phase 15 Plan 03: Blog Post Page Summary

**Individual blog post pages with MDX rendering, sticky TOC sidebar, author byline, related posts section, and dynamic OG images with JSON-LD structured data**

## Performance

- **Duration:** 4 min
- **Started:** 2026-02-02T00:14:12Z
- **Completed:** 2026-02-02T00:18:15Z
- **Tasks:** 3
- **Files created:** 5

## Accomplishments
- Blog post route with generateStaticParams and generateMetadata
- Sticky table of contents sidebar with indentation by heading depth
- Related posts section with category-based scoring algorithm
- Dynamic OG image generation with post title, description, author, date
- JSON-LD BlogPosting structured data for SEO

## Task Commits

Each task was committed atomically:

1. **Task 1: Create TOC, related posts components, and calculation logic** - `c7e29ee` (feat)
2. **Task 2: Create blog post page with metadata and layout** - `23a646c` (feat)
3. **Task 3: Create dynamic OG image for blog posts** - `f872f60` (feat)

## Files Created/Modified
- `src/lib/blog/calculate-related.ts` - Related posts calculation with category scoring
- `src/app/(public)/blog/_components/table-of-contents.tsx` - Sticky sidebar TOC component
- `src/app/(public)/blog/_components/related-posts.tsx` - Related posts section component
- `src/app/(public)/blog/[slug]/page.tsx` - Blog post page with MDX, metadata, JSON-LD
- `src/app/(public)/blog/[slug]/opengraph-image.tsx` - Dynamic OG image generation

## Decisions Made
- **TOC structure:** Used fumadocs-core TOCItemType for consistency with docs infrastructure
- **Related posts scoring:** Shared category count as primary score, date as tiebreaker
- **OG image design:** Matched existing /api/og pattern with dark gradient and purple accents

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- **OG image 404 in dev mode:** Turbopack caching issue caused opengraph-image route to return 404 initially. Build confirmed route works correctly. Dev server caching expected to resolve on next restart.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Blog post pages fully functional with SEO optimization
- TOC and related posts enhance content discovery
- Dynamic OG images ready for social sharing
- Ready for 15-04: RSS feed generation

---
*Phase: 15-blog*
*Completed: 2026-02-02*
