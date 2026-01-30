# Phase 6: Foundation Pages - Context

**Gathered:** 2026-01-30
**Status:** Ready for planning

<domain>
## Phase Boundary

UI pages for team management and navigation infrastructure. Users can view/create/manage teams, navigate between pages via sidebar, and see responsive layouts on mobile. This phase establishes the foundational UI patterns (tables, forms, navigation) that later phases build upon.

</domain>

<decisions>
## Implementation Decisions

### Team List Design
- Table rows layout (not cards) — dense, scannable, sortable
- Detailed columns: name, member avatars, admin, created date, last activity
- Empty state: friendly illustration with "Create your first team" CTA button
- Quick actions menu per row: Edit, Archive, Delete (dangerous actions require modal confirmation)
- Row click navigates to team detail page

### Member Management UX
- Add members via both search (existing org users) and invite (email for new users) in same flow
- Modal confirmation for member removal (shows member name, explicit confirm button)
- Role displayed as badge with inline dropdown to change
- Full member detail: avatar, name, email, role badge, join date, last active

### Navigation Behavior
- Mobile: drawer overlay (hamburger opens sidebar as overlay, tap outside to close)
- Breadcrumbs on all pages (Dashboard > Teams > Team Name)
- No page transition animations (instant, snappy feel)
- Sidebar collapsible to icon-only mode on desktop, expands on hover
- Organization switcher at top of sidebar (name/logo, dropdown to switch)
- Active nav item: colored background + left border accent
- Persistent header bar with page title, breadcrumbs, and page-level actions

### Form Feedback Patterns
- Validation on blur (validate each field when user leaves it)
- Button spinner during submission (button shows spinner, form disabled)
- Success: navigate to result page with toast confirmation
- Errors displayed below field (red text directly under invalid field)

### Claude's Discretion
- Sidebar item organization (flat list vs grouped sections)
- Exact spacing, typography, and color values
- Loading skeleton designs
- Animation timing for drawer/collapse
- Search typeahead debounce timing

</decisions>

<specifics>
## Specific Ideas

- Table should feel scannable for 20+ teams without pagination initially
- Member avatars in team list should stack/overlap if >3 members
- Organization switcher should show current org logo/initial prominently
- Quick actions menu should use standard three-dot icon pattern

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 06-foundation-pages*
*Context gathered: 2026-01-30*
