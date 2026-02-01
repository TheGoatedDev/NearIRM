---
phase: 12-seo-foundation
plan: 02
subsystem: seo
tags: [sitemap, robots.txt, og-images, takumi, next.js-metadata]

# Dependency graph
requires:
  - phase: 12-01
    provides: metadataBase URL, SEO package infrastructure
provides:
  - Dynamic sitemap generation for marketing pages
  - Robots.txt blocking dashboard and API routes
  - OG image generation endpoint with Takumi
affects: [13-marketing-pages, 14-documentation, 15-blog]

# Tech tracking
tech-stack:
  added: []
  patterns: [Next.js file-based sitemap.ts, Next.js file-based robots.ts, Takumi OG image generation]

key-files:
  created:
    - src/app/sitemap.ts
    - src/app/robots.ts
    - src/app/api/og/route.tsx
  modified: []

key-decisions:
  - "Use Node.js runtime for OG images (Takumi native bindings incompatible with Edge runtime in Turbopack)"
  - "Sitemap includes home/login/signup only (marketing pages added in Phase 13)"

patterns-established:
  - "OG images via /api/og?title=X&description=Y pattern for all pages"
  - "Sitemap expansion pattern: add pages to staticPages array"

# Metrics
duration: 4min
completed: 2026-02-01
---

# Phase 12 Plan 02: Sitemap, Robots, and OG Images Summary

**Dynamic sitemap with marketing pages, robots.txt blocking authenticated routes, and Takumi OG image endpoint with dark gradient theme**

## Performance

- **Duration:** 4 min
- **Started:** 2026-02-01T12:44:33Z
- **Completed:** 2026-02-01T12:48:27Z
- **Tasks:** 3
- **Files created:** 3

## Accomplishments
- Sitemap.ts with home (1.0), signup (0.5), and login (0.3) priority pages
- Robots.txt allowing root path, blocking /dashboard/, /api/, /auth/ routes
- OG image endpoint accepting title and description query parameters
- 1200x630 dark gradient images with purple accent colors matching brand

## Task Commits

Each task was committed atomically:

1. **Task 1: Create sitemap.ts with marketing pages** - `c9e6e1c` (feat)
2. **Task 2: Create robots.ts configuration** - `0b506cc` (feat)
3. **Task 3: Create Takumi OG image route handler** - `a684409` (feat)

## Files Created/Modified
- `src/app/sitemap.ts` - Dynamic sitemap generation with MetadataRoute.Sitemap type
- `src/app/robots.ts` - Robots.txt with allow/disallow rules and sitemap reference
- `src/app/api/og/route.tsx` - OG image generation with Takumi, dark gradient theme

## Decisions Made
- **Node.js runtime for OG images:** Takumi's native bindings don't work with Edge runtime in Next.js 16 Turbopack. Using Node.js runtime instead works correctly.
- **Sitemap starts minimal:** Only home/login/signup pages included. Marketing pages (pricing, features) will be added in Phase 13 when they exist.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Changed from Edge runtime to Node.js runtime for OG images**
- **Found during:** Task 3 (OG image route)
- **Issue:** Plan specified `runtime = "edge"` but Takumi's native bindings require Node.js modules not available in Edge runtime. Build failed with "Native module not found: node:module"
- **Fix:** Removed `export const runtime = "edge"` to use default Node.js runtime
- **Files modified:** src/app/api/og/route.tsx
- **Verification:** Build succeeds, /api/og route renders images correctly
- **Committed in:** a684409 (Task 3 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Runtime change necessary for build to succeed. Node.js runtime works well for image generation. No functional impact.

## Issues Encountered
- Takumi WASM backend requires module configuration and Next.js helper not resolved correctly by Turbopack - Node.js backend is simpler and works out of the box

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- SEO infrastructure complete for current pages
- Ready for Phase 12-03: Page-specific SEO metadata
- OG endpoint ready for use via metadata openGraph.images
- Sitemap ready for expansion when marketing pages added in Phase 13

---
*Phase: 12-seo-foundation*
*Completed: 2026-02-01*
