---
phase: quick
plan: 009
subsystem: linting
tags: [biome, lint, code-quality]

# Dependency graph
requires:
  - phase: none
    provides: none
provides:
  - Clean lint baseline with zero errors/warnings
  - All biome-ignore comments properly placed and documented
affects: [all-future-development]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - biome-ignore comments on same line as linted prop
    - Justification required for all lint suppressions

key-files:
  created: []
  modified:
    - drizzle.config.ts
    - src/app/(dashboard)/dashboard/schedules/[id]/_components/day-detail-panel.tsx
    - src/app/(dashboard)/dashboard/schedules/[id]/_components/monthly-calendar.tsx
    - src/app/(dashboard)/dashboard/schedules/_components/schedule-columns.tsx
    - src/app/(dashboard)/dashboard/teams/_components/team-columns.tsx
    - src/app/(public)/blog/_components/mdx-components.tsx
    - src/components/ui/sidebar.tsx
    - src/app/(public)/blog/[slug]/page.tsx
    - src/lib/json-ld.tsx
    - src/app/(dashboard)/dashboard/policies/[id]/_components/matching-rules-input.tsx
    - src/components/ui/breadcrumb.tsx
    - src/app/(dashboard)/dashboard/policies/[id]/_components/escalation-timeline.tsx
    - src/app/(public)/blog/_components/pagination.tsx
    - src/app/(public)/page.tsx
    - src/app/_components/alerts-section.tsx
    - src/app/_components/deliveries-section.tsx
    - src/app/_components/stats-cards.tsx
    - src/app/_components/targets-section.tsx

key-decisions:
  - "Replace non-null assertions with nullish coalescing for safer fallbacks"
  - "Prefix unused parameters with underscore instead of removing (needed for future features)"
  - "biome-ignore comments must be on same line as linted property"

patterns-established:
  - "All lint suppressions require justification comment"
  - "Loading skeletons and static arrays can use index keys with documentation"

# Metrics
duration: 4min
completed: 2026-02-02
---

# Quick Task 009: Fix All Lint Issues Summary

**Zero lint errors/warnings achieved via non-null assertion fixes, biome-ignore comments for intentional patterns, and array index key justifications**

## Performance

- **Duration:** 4 min
- **Started:** 2026-02-02T20:42:16Z
- **Completed:** 2026-02-02T20:46:02Z
- **Tasks:** 3
- **Files modified:** 18

## Accomplishments
- Fixed 5 code issues: 3 noNonNullAssertion, 2 noUnusedFunctionParameters
- Added 6 biome-ignore comments for intentional patterns (JSON-LD, cookies, accessibility)
- Added 8 biome-ignore comments for static/skeleton array index keys
- Achieved zero lint errors and warnings from `pnpm check --unsafe`

## Task Commits

Each task was committed atomically:

1. **Task 1: Fix non-null assertions and unused parameters** - `77f710d` (fix)
   - Replaced `process.env.DATABASE_URL!` with `?? ""`
   - Replaced `TEAM_COLORS[0]!` with `?? "#3B82F6"`
   - Prefixed unused `scheduleId` and `teamId` params with underscore

2. **Task 2: Fix biome-ignore paths and add ignores for intentional patterns** - `8c08f44` (fix)
   - Updated noImgElement path from nursery to performance
   - Added noDocumentCookie ignore for sync sidebar state persistence
   - Added noDangerouslySetInnerHtml ignores for JSON-LD structured data
   - Added useSemanticElements ignore for custom multi-select wrapper
   - Added useFocusableInteractive/useSemanticElements ignores for breadcrumb

3. **Task 3: Fix noArrayIndexKey warnings for static arrays** - `3a80a8b` (fix)
   - Escalation timeline: dnd-kit requires stable index-based ids
   - Pagination: static ellipsis markers never reorder
   - Landing page: static placeholder skeletons
   - Dashboard sections: loading skeleton placeholders

## Files Created/Modified

### Code Fixes (Task 1)
- `drizzle.config.ts` - Safe fallback for DATABASE_URL
- `src/app/(dashboard)/dashboard/schedules/[id]/_components/day-detail-panel.tsx` - Safe team color fallback
- `src/app/(dashboard)/dashboard/schedules/[id]/_components/monthly-calendar.tsx` - Safe team color fallback
- `src/app/(dashboard)/dashboard/schedules/_components/schedule-columns.tsx` - Prefixed unused scheduleId
- `src/app/(dashboard)/dashboard/teams/_components/team-columns.tsx` - Prefixed unused teamId

### Intentional Pattern Ignores (Task 2)
- `src/app/(public)/blog/_components/mdx-components.tsx` - External images need img tag
- `src/components/ui/sidebar.tsx` - Sync cookie access for state persistence
- `src/app/(public)/blog/[slug]/page.tsx` - JSON-LD structured data
- `src/lib/json-ld.tsx` - JSON-LD with XSS escaping
- `src/app/(dashboard)/dashboard/policies/[id]/_components/matching-rules-input.tsx` - Custom multi-select
- `src/components/ui/breadcrumb.tsx` - shadcn breadcrumb current page pattern

### Static Array Ignores (Task 3)
- `src/app/(dashboard)/dashboard/policies/[id]/_components/escalation-timeline.tsx` - dnd-kit stable ids
- `src/app/(public)/blog/_components/pagination.tsx` - Static ellipsis markers
- `src/app/(public)/page.tsx` - Static placeholder skeletons
- `src/app/_components/alerts-section.tsx` - Loading skeletons
- `src/app/_components/deliveries-section.tsx` - Loading skeletons
- `src/app/_components/stats-cards.tsx` - Loading skeletons
- `src/app/_components/targets-section.tsx` - Loading skeletons

## Decisions Made

1. **Non-null assertion replacement:** Used nullish coalescing (`??`) instead of non-null assertions (`!`) for safer fallbacks
2. **Unused parameter prefixing:** Prefixed with underscore instead of removing - parameters needed for future edit/delete actions
3. **biome-ignore placement:** Comments must be on same line as linted property (not before element) for biome to recognize them
4. **Index key justifications:** All array index keys require justification comment explaining why safe (static, never reorder, or dnd-kit requirement)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

**biome-ignore comment placement:**
- Initial attempts placed comments before elements (React/JSX pattern)
- biome requires comments on same line as linted property
- Fixed by moving comments to property lines (e.g., `key={value}` line)

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Clean lint baseline established
- Ready for v1.2 milestone archive
- All code follows consistent lint standards with documented suppressions

---
*Quick Task: 009-pnpm-check-unsafe-and-fix-all-issues*
*Completed: 2026-02-02*
