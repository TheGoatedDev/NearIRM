---
phase: 15-blog
plan: 01
subsystem: content
tags: [mdx, fumadocs, zod, blog, content-collections]

# Dependency graph
requires:
  - phase: 14-documentation
    provides: fumadocs-mdx setup and @/.source path alias
provides:
  - Blog collection with Zod schema validation
  - Author and category config files
  - Blog query helpers (getAllPosts, getPostBySlug, etc.)
  - Sample blog post for testing
affects: [15-02 (blog pages), 15-03 (blog UI), 15-04 (RSS feed)]

# Tech tracking
tech-stack:
  added: [feed, reading-time]
  patterns: [defineCollections for custom MDX collections, config-based content metadata]

key-files:
  created:
    - src/config/authors.ts
    - src/config/blog-categories.ts
    - src/lib/blog/get-posts.ts
    - content/blog/welcome-to-nearirm.mdx
  modified:
    - source.config.ts
    - package.json

key-decisions:
  - "Used fumadocs-mdx defineCollections (not separate content-collections package) for consistency with docs"
  - "Reading time calculated at runtime via getRawText() instead of at build time (fumadocs-mdx limitation)"
  - "Fixed DocsLayout links prop location (fumadocs-ui API changed in recent version)"

patterns-established:
  - "Blog config pattern: centralized author/category definitions in src/config/"
  - "Blog query pattern: helper functions in src/lib/blog/ import from @/.source/server"

# Metrics
duration: 24min
completed: 2026-02-01
---

# Phase 15 Plan 01: Blog Infrastructure Summary

**Blog MDX schema with fumadocs-mdx defineCollections, author/category configs, and query helpers for type-safe blog posts**

## Performance

- **Duration:** 24 min
- **Started:** 2026-02-01T23:46:43Z
- **Completed:** 2026-02-02T00:10:33Z
- **Tasks:** 3
- **Files modified:** 7

## Accomplishments
- Blog collection schema with strict Zod validation (title, description, date, author, categories, image, published)
- Author registry with 3 sample authors (team, jane-doe, john-smith)
- Category config with 4 categories and Tailwind styling classes (engineering, product, incident-response, company)
- Query helpers: getAllPosts, getPostBySlug, getPostsByCategory, getAllCategories
- Sample blog post successfully processed by fumadocs-mdx

## Task Commits

Each task was committed atomically:

1. **Task 1: Install dependencies and create config files** - `2cc1fe8` (feat)
2. **Task 2: Extend source.config.ts with blog collection** - `768894a` (feat)
3. **Task 3: Create sample blog post** - `9ab085d` (content)

## Files Created/Modified
- `package.json` - Added feed and reading-time dependencies
- `src/config/authors.ts` - Author registry with name, avatar, bio
- `src/config/blog-categories.ts` - Category definitions with Tailwind styling classes
- `source.config.ts` - Extended with blog collection using defineCollections
- `src/lib/blog/get-posts.ts` - Query helpers importing from @/.source/server
- `content/blog/welcome-to-nearirm.mdx` - Sample blog post with valid frontmatter
- `src/app/docs/layout.tsx` - Fixed links prop location for fumadocs-ui

## Decisions Made
- **fumadocs-mdx over content-collections:** Used fumadocs-mdx's defineCollections instead of separate @content-collections package for consistency with existing docs setup
- **Runtime reading time:** Since fumadocs-mdx doesn't support transform hooks, reading time will be calculated at runtime via getRawText() in blog page components
- **links prop fix:** fumadocs-ui API changed - links now at root level of DocsLayoutProps, not nested in nav

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed DocsLayout links prop location**
- **Found during:** Task 1 (typecheck verification)
- **Issue:** fumadocs-ui v16 moved links from nav.links to root-level links prop, causing type error
- **Fix:** Moved links array to root level, changed label/href to text/url per new API
- **Files modified:** src/app/docs/layout.tsx
- **Verification:** pnpm typecheck passes
- **Committed in:** 2cc1fe8 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Pre-existing type error blocked typecheck verification. Fix necessary for build to succeed.

## Issues Encountered
- **fumadocs-mdx API differs from content-collections:** The plan referenced content-collections patterns (transform hooks, _raw property) but fumadocs-mdx uses different API (DocCollectionEntry with body, toc, getText). Adapted get-posts.ts to use correct API.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Blog collection generates successfully with sample post
- Query helpers ready for use in blog pages
- Author/category configs ready for UI components
- Ready for 15-02: Blog page routes

---
*Phase: 15-blog*
*Completed: 2026-02-01*
