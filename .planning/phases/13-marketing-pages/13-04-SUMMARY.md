---
phase: 13-marketing-pages
plan: 04
subsystem: ui
tags: [nextjs, marketing, comparison, static-page]

# Dependency graph
requires:
  - phase: 11-marketing-layout
    provides: Marketing header/footer layout in (public) route group
  - phase: 12-seo-foundation
    provides: OG image endpoint and metadata patterns
provides:
  - Why NearIRM comparison page at /why-nearirm
  - Pain-focused narrative structure (tried -> need -> solution)
  - Comparison table NearIRM vs Traditional Tools
  - Migration guide teaser section
affects: [14-documentation, sitemap-updates]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Pain point cards with destructive border styling
    - Comparison table with alternating row colors
    - Narrative flow sections with generous whitespace

key-files:
  created:
    - src/app/(public)/why-nearirm/page.tsx
  modified: []

key-decisions:
  - "Used destructive color for pain point card borders (border-l-destructive/50) for visual impact"
  - "Comparison table uses alternating row colors for readability"
  - "Migration guide links to /docs placeholder (will work after Phase 14)"
  - "Benefits section uses purple hover like home page features"

patterns-established:
  - "Narrative marketing pages: Hero -> Problem -> Solution -> CTA"
  - "Comparison tables with Check/X icons and alternating rows"

# Metrics
duration: 2min
completed: 2026-02-01
---

# Phase 13 Plan 04: Why NearIRM Comparison Page Summary

**Pain-focused comparison page with narrative structure showing problems with enterprise tools vs NearIRM benefits**

## Performance

- **Duration:** 2min
- **Started:** 2026-02-01T14:43:00Z
- **Completed:** 2026-02-01T14:45:01Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- Why NearIRM page accessible at /why-nearirm (COMPARE-01)
- Pain points section with 4 cards (pricing, setup, bloat, sales)
- Comparison table with 7 feature rows (COMPARE-02)
- Migration guide teaser with docs link (COMPARE-03)
- Bottom CTA linking to /signup

## Task Commits

Each task was committed atomically:

1. **Task 1: Create Why NearIRM page with narrative and comparison** - `b8cbe6f` (feat)

## Files Created/Modified
- `src/app/(public)/why-nearirm/page.tsx` - Comparison page with narrative structure, pain points, comparison table, and CTAs (293 lines)

## Decisions Made
- Used destructive color theme for pain point cards to emphasize problems with traditional tools
- Comparison table uses Check/X icons with green/red colors for quick scanning
- Migration guide section links to /docs (placeholder until Phase 14)
- Consistent styling with existing marketing pages (purple hover states, generous whitespace)

## Deviations from Plan
None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Why NearIRM page complete and accessible
- Ready for Phase 13-05 (Contact page) or Phase 14 (Documentation)
- Note: Migration guide link to /docs will 404 until docs exist

---
*Phase: 13-marketing-pages*
*Completed: 2026-02-01*
