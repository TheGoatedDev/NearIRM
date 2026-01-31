---
phase: 07-complex-configuration
plan: 03
subsystem: ui
tags: [dnd-kit, tag-input, policies, escalation, drag-and-drop, react]

# Dependency graph
requires:
  - phase: 07-01
    provides: dnd-kit patterns for drag-and-drop reordering
  - phase: 06-foundation-pages
    provides: Authenticated layout, breadcrumbs, page-header-context
provides:
  - Policy detail/edit page at /policies/[id]
  - Policy create page at /policies/new
  - Matching rules input with tag-style chips (severity, source, labels)
  - Escalation timeline with drag-and-drop reordering
  - Escalation step card with target configuration
affects: [07-04, 07-05, policy-editing, escalation-configuration]

# Tech tracking
tech-stack:
  added: [popover (shadcn/ui)]
  patterns: [MatchingRulesInput tag component, EscalationTimeline sortable list]

key-files:
  created:
    - src/app/(authenticated)/policies/new/page.tsx
    - src/app/(authenticated)/policies/[id]/page.tsx
    - src/app/(authenticated)/policies/[id]/_components/policy-detail-content.tsx
    - src/app/(authenticated)/policies/[id]/_components/policy-form.tsx
    - src/app/(authenticated)/policies/[id]/_components/matching-rules-input.tsx
    - src/app/(authenticated)/policies/[id]/_components/escalation-timeline.tsx
    - src/app/(authenticated)/policies/[id]/_components/escalation-step-card.tsx
    - src/components/ui/popover.tsx
  modified: []

key-decisions:
  - "Controlled state over React Hook Form: simpler for form with dynamic arrays (per 06-02 decision)"
  - "Label format key:value and key:* for exists operator: matches backend schema"
  - "Severity-only predefined options: prevents invalid values in matching rules"
  - "Source allows custom values: enables arbitrary integration sources"
  - "Index-based sortable IDs: step-0, step-1 pattern for simple drag tracking"

patterns-established:
  - "MatchingRulesInput: Popover-based tag input with typed suggestions and keyboard navigation"
  - "EscalationTimeline: DndContext wrapper with vertical timeline visual and sortable step cards"
  - "StepData type: normalized step format for form state (targetType + targetId vs separate FK fields)"

# Metrics
duration: 6min
completed: 2026-01-31
---

# Phase 7 Plan 03: Policy Detail Page with Escalation Timeline Summary

**Policy detail/edit pages with tag-style matching rules input and vertical drag-and-drop escalation timeline**

## Performance

- **Duration:** 6 min
- **Started:** 2026-01-31T14:36:03Z
- **Completed:** 2026-01-31T14:42:20Z
- **Tasks:** 3
- **Files modified:** 8

## Accomplishments

- Created policy detail pages for create and edit modes
- Built tag-style matching rules input for severity, source, and labels
- Implemented vertical escalation timeline with drag-and-drop reordering
- Full form with create and update mutations

## Task Commits

Each task was committed atomically:

1. **Task 1: Create policy detail page structure** - `2453f4c` (feat)
2. **Task 2: Create policy form with matching rules input** - `5fbe36c` (feat)
3. **Task 3: Create escalation timeline with drag-and-drop steps** - `96417f8` (feat)

## Files Created/Modified

- `src/app/(authenticated)/policies/new/page.tsx` - Server component for create policy page
- `src/app/(authenticated)/policies/[id]/page.tsx` - Server component for edit policy page
- `src/app/(authenticated)/policies/[id]/_components/policy-detail-content.tsx` - Client component with org context, breadcrumbs, data fetching
- `src/app/(authenticated)/policies/[id]/_components/policy-form.tsx` - Form with name, description, matching rules, escalation steps
- `src/app/(authenticated)/policies/[id]/_components/matching-rules-input.tsx` - Tag input with Popover for severity/source/labels
- `src/app/(authenticated)/policies/[id]/_components/escalation-timeline.tsx` - DndContext wrapper with vertical timeline
- `src/app/(authenticated)/policies/[id]/_components/escalation-step-card.tsx` - Sortable step card with target/timeout/tier config
- `src/components/ui/popover.tsx` - Popover component from shadcn/ui

## Decisions Made

- **Controlled state pattern:** Used useState over React Hook Form since escalation steps array needs manual management with drag-and-drop
- **Label format:** key:value for equals, key:* for exists - matches backend labelMatcherSchema
- **Severity restrictions:** Only allows predefined values (critical/high/medium/low/info) to match backend enum
- **Source flexibility:** Allows custom values via Enter key for arbitrary integration sources
- **Normalization:** StepData interface normalizes targetId (vs targetTeamId/targetScheduleId/targetUserId) for simpler form state

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None - execution proceeded as planned.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Policy create and edit pages fully functional
- Matching rules use visual chip interface (not JSON editing)
- Escalation steps display as vertical timeline with connecting line
- Steps are reorderable via drag-and-drop with touch support
- Ready for schedule detail page (Plan 04)

---
*Phase: 07-complex-configuration*
*Completed: 2026-01-31*
