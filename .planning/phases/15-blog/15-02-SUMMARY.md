---
phase: 15-blog
plan: 02
subsystem: ui
tags: [blog, magazine-layout, filtering, pagination, next.js, client-components]

# Dependency graph
requires:
  - phase: 15-01
    provides: Blog collection schema, author/category configs, query helpers
provides:
  - Blog index page at /blog with SEO metadata
  - BlogCard component for post previews
  - CategoryTabs for client-side filtering
  - BlogGrid with pagination state management
  - Pagination component with page numbers
  - BlogPostPreview serializable type for Server/Client boundary
affects: [15-03 (blog post page), 15-04 (RSS feed)]

# Tech tracking
tech-stack:
  added: []
  patterns: [BlogPostPreview for Server/Client serialization, client-side filtering with useState]

key-files:
  created:
    - src/app/(public)/blog/page.tsx
    - src/app/(public)/blog/_components/blog-card.tsx
    - src/app/(public)/blog/_components/category-tabs.tsx
    - src/app/(public)/blog/_components/blog-grid.tsx
    - src/app/(public)/blog/_components/pagination.tsx
  modified:
    - src/lib/blog/get-posts.ts

key-decisions:
  - "BlogPostPreview type excludes functions (body, getRawText) for Server/Client Component boundary serialization"
  - "Date serialized as ISO string for client transport, parsed back in BlogCard"
  - "Featured variant for first post spans 2 columns on desktop"
  - "9 posts per page with ellipsis pagination for large counts"

patterns-established:
  - "Server/Client serialization: Create Preview types excluding functions for client components"
  - "Magazine layout: First post featured with lg:col-span-2, rest in 2-column grid"

# Metrics
duration: 4min
completed: 2026-02-02
---

# Phase 15 Plan 02: Blog Index Page Summary

**Blog index page with magazine layout, client-side category filtering, and numbered pagination**

## Performance

- **Duration:** 4 min
- **Started:** 2026-02-02T00:13:07Z
- **Completed:** 2026-02-02T00:17:34Z
- **Tasks:** 3
- **Files modified:** 6

## Accomplishments
- Blog index at /blog with magazine-style layout and featured first post
- Client-side category filtering with instant updates (no page reload)
- Numbered pagination with Previous/Next buttons and ellipsis for many pages
- SEO metadata with OpenGraph and canonical URL

## Task Commits

Each task was committed atomically:

1. **Task 1: Create blog card and category tabs components** - `3820d78` (feat)
2. **Task 2: Create blog grid with filtering and pagination** - `b3cfe3f` (feat)
3. **Task 3: Create blog index page with metadata** - `ccca33a` (feat)

## Files Created/Modified
- `src/app/(public)/blog/page.tsx` - Blog index page with metadata and hero section
- `src/app/(public)/blog/_components/blog-card.tsx` - Post preview card with author, date, categories
- `src/app/(public)/blog/_components/category-tabs.tsx` - Client-side filter tabs
- `src/app/(public)/blog/_components/blog-grid.tsx` - Grid with filtering and pagination state
- `src/app/(public)/blog/_components/pagination.tsx` - Page numbers with ellipsis
- `src/lib/blog/get-posts.ts` - Added BlogPostPreview type and getAllPostPreviews()

## Decisions Made
- **BlogPostPreview type:** Created separate serializable type excluding functions (body, getRawText) to cross Server/Client Component boundary without errors
- **ISO date strings:** Date serialized as ISO string for JSON transport, parsed in BlogCard for display
- **Featured first post:** Magazine layout with first post spanning 2 columns on desktop
- **9 posts per page:** Balance between content density and page load

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Created BlogPostPreview serializable type**
- **Found during:** Task 3 (blog page build verification)
- **Issue:** BlogPost type contains functions (body, getRawText) which can't be passed to Client Components - build failed with "Functions cannot be passed directly to Client Components"
- **Fix:** Created BlogPostPreview interface with only serializable data, added getAllPostPreviews() helper, updated components to use preview type
- **Files modified:** src/lib/blog/get-posts.ts, blog-card.tsx, blog-grid.tsx, page.tsx
- **Verification:** pnpm build completes successfully
- **Committed in:** ccca33a (Task 3 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Required fix for Next.js Server/Client Component boundary. Standard pattern for passing MDX data to client components.

## Issues Encountered
- Environment variable NEXT_PUBLIC_APP_URL not set - used inline env var for build verification (existing project setup issue, not plan-related)

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Blog index page complete and functional
- BlogPostPreview pattern established for client components
- Ready for 15-03: Blog post page (individual [slug] route)

---
*Phase: 15-blog*
*Completed: 2026-02-02*
