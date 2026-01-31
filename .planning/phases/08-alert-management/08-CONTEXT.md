# Phase 8: Alert Management - Context

**Gathered:** 2026-01-31
**Status:** Ready for planning

<domain>
## Phase Boundary

Users can view, filter, search, acknowledge, and resolve alerts through the UI. This covers the alert list page, alert detail page, filtering/search, and real-time updates. Creating alerts, modifying policies, or changing notification settings are handled in other phases.

</domain>

<decisions>
## Implementation Decisions

### Alert List Layout
- Table rows using TanStack React Table (consistent with teams list pattern)
- Default columns: Status, Severity, Title, Source, Time
- Severity displayed as colored badge (red for critical, gray for info)
- Status displayed as colored dot + text (red dot for firing, yellow for ack'd, green for resolved)
- Row click navigates to detail page

### Filter & Search UX
- Inline filter bar above table (horizontal, always visible)
- Status tabs: All | Firing | Acknowledged | Resolved — one-click status filter
- Instant search filtering (results update as you type)
- Search matches against title + labels

### Alert Detail View
- Full page at /alerts/[id] (URL shareable, consistent with team detail)
- Vertical timeline for events (newest at top, like policy escalation steps)
- Action buttons (Acknowledge, Resolve) in top header area — always visible
- Optional comment field when resolving (not required, but available for notes)

### Real-time Updates
- Poll every 30 seconds for new alerts
- "X new alerts" banner notification at top — click to refresh (like post feed pattern)
- Status changes update inline (no banner, just row updates)
- Polling pauses when browser tab is hidden, resumes on focus

### Claude's Discretion
- Exact color palette for severity badges
- Loading skeleton design
- Empty state illustration/message
- Mobile responsive breakpoints
- Error state handling
- Pagination vs infinite scroll for large alert counts

</decisions>

<specifics>
## Specific Ideas

- Status tabs pattern similar to GitHub Issues (All | Open | Closed)
- "New alerts" banner like Twitter's "X new posts" indicator — doesn't disrupt scroll position
- Vertical timeline similar to the policy escalation step builder from Phase 7

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 08-alert-management*
*Context gathered: 2026-01-31*
