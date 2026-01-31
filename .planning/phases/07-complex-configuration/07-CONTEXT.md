# Phase 7: Complex Configuration - Context

**Gathered:** 2026-01-31
**Status:** Ready for planning

<domain>
## Phase Boundary

Users configure notification policies and on-call schedules through visual builders. This includes policy creation with escalation steps, schedule creation with weekly rotations, calendar visualization, priority reordering, and a dashboard widget showing current on-call status. Suppression windows are also configurable from this phase.

</domain>

<decisions>
## Implementation Decisions

### Policy builder UX
- Step creation method: Claude's discretion (inline form vs modal based on established patterns)
- Steps displayed as vertical timeline with connecting lines showing escalation flow
- Each step card shows full details at a glance: target (team/schedule/user), timeout duration, tier level
- Matching rules configured via tag-style chips with autocomplete (e.g., "severity: critical", "source: grafana")

### Schedule calendar display
- Default view is monthly (full month grid showing rotation patterns)
- Team colors are system-assigned from a consistent palette (no user customization)
- Shift overrides visually distinguished with distinct border/pattern vs regular rotation blocks
- Clicking a day opens a detail panel showing who's on-call with option to create override

### Drag-and-drop interactions
- Policy priority reordered via drag-and-drop only (no position number input)
- Visual feedback: drop zone highlight line appears between items during drag
- Escalation steps within a policy are also reorderable via drag-and-drop
- Must work on tablet (touch device support required)

### On-call widget behavior
- Widget lives as a card on the main dashboard page
- Shows: on-call team name, member names with avatars, countdown to next rotation
- Countdown format: relative time only ("Rotates in 2 days")
- Shows primary schedule only; link to schedules page to see others

### Claude's Discretion
- Step creation UX pattern (inline vs modal)
- Specific color palette for team assignments
- Calendar navigation controls (arrows, date picker, etc.)
- Detail panel layout and styling
- Chip autocomplete behavior and suggestions

</decisions>

<specifics>
## Specific Ideas

- Vertical timeline for escalation steps evokes the flow of "if not acknowledged, escalate to next"
- Drop zone highlight (line between items) rather than items shifting during drag
- Relative countdown format keeps widget clean ("2 days" vs full timestamp)

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 07-complex-configuration*
*Context gathered: 2026-01-31*
