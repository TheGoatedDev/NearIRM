# Project Research Summary: v1.1 Frontend UI Integration

**Project:** NIR-IRM v1.1 Frontend UI Integration
**Domain:** Incident Response Management (IRM) / On-Call Alerting - Dashboard UI
**Researched:** 2026-01-30
**Confidence:** HIGH

## Executive Summary

NIR-IRM v1.1 builds frontend dashboard UI to expose all backend functionality of an incident response management system. The v1.0 backend (alert ingestion, notification policies, on-call schedules, escalation orchestration) is complete and operational. This milestone delivers the user interface for configuration, monitoring, and incident response.

The existing tech stack (Next.js 16 App Router, React 19, tRPC v11, React Query v5, shadcn/ui, Tailwind CSS v4, Zod v4, date-fns) is 95% complete for frontend needs. Research identified only THREE targeted additions: react-hook-form for complex policy/schedule configuration forms with nested arrays, @tanstack/react-table for alert list filtering and sorting, and continued use of existing date-fns (no additional date libraries needed). Everything else—real-time updates, form validation, component primitives, icons, notifications—already exists in the stack or can be built with current tools.

The recommended architecture follows Next.js App Router best practices with route groups for clean URLs, Server Components for initial data fetching with Client Component hydration for interactivity, and component colocation using `_components` folders. Frontend development should proceed in dependency order: foundation pages first (Teams, Targets, Deliveries establish base patterns), complex configuration next (Policies and Schedules require react-hook-form's useFieldArray for nested forms), then detail views with cross-references (Alert detail shows full context), and finally Settings hub (applies learned patterns). This natural ordering matches backend data dependencies, allows early pattern validation, and minimizes rework.

Critical risks identified through domain research center on UX pitfalls specific to IRM dashboards: alert overload without filtering (users can't find critical alerts during outages), no real-time updates (stale data causes duplicate work and race conditions), complex policy configuration UIs (users give up or create overly broad policies), and poor mobile experience (on-call responders can't acknowledge alerts from phones at 2am). Technical risks include multi-tenant data isolation (organization_id filtering must be applied to ALL queries), optimistic update race conditions with tRPC mutations, and performance degradation from over-fetching or client-side filtering. All identified pitfalls have proven prevention strategies documented in research.

## Key Findings

### Recommended Stack

The existing stack is exceptionally well-suited for IRM dashboard development. Next.js 16 with App Router provides Server Components for optimal initial load performance, tRPC v11 enables type-safe API calls with excellent DX, React Query v5 handles server state with built-in real-time strategies (polling, window focus refetching, mutation invalidation), and shadcn/ui provides battle-tested accessible components that work seamlessly with the stack. Research confirms these are the right choices for 2026 IRM dashboards.

**Core additions needed:**

- **react-hook-form (7.71.1)**: Complex policy and schedule configuration forms with dynamic arrays — Official shadcn/ui recommendation, `useFieldArray` hook handles escalation steps and team member arrays elegantly, minimal re-renders critical for complex forms, already uses Zod for validation (same approach as tRPC schemas)

- **@hookform/resolvers (5.2.2)**: Zod schema validation integration for react-hook-form — Connects to existing Zod v4.3.6 infrastructure, proven shadcn/ui pattern

- **@tanstack/react-table (8.21.3)**: Alert list filtering, sorting, pagination — Headless design matches shadcn/ui philosophy, built-in column filtering and global search, server-side data integration via controlled state + React Query, same TanStack ecosystem as existing React Query v5, lightweight core (33KB) with tree-shakable features

**Existing capabilities to leverage (no additional libraries):**

- **date-fns/date-fns-tz (already installed)**: All date/time handling covered — Schedule rotations, timestamp display, timezone-aware calculations, "3 minutes ago" formatting — shadcn/ui Calendar component already uses react-day-picker internally, time inputs can be built with existing Input component

- **React Query v5 real-time strategies**: Three approaches for live updates — (1) Polling with refetchInterval for active alerts (30s), (2) Window focus refetching when user returns to tab (default behavior), (3) Manual invalidation on mutations for immediate updates after user actions — No WebSocket/SSE needed for IRM domain until customer demand proves otherwise (PagerDuty itself uses polling for web dashboard)

- **shadcn/ui component extensions**: Badge variants for alert severity (critical=red, warning=yellow, info=blue), Alert component for empty states, Table primitives work with @tanstack/react-table, Form components integrate with react-hook-form, Sonner for toast notifications

- **Existing validation and state management**: Zod schemas for tRPC routes reusable in forms, React Query for server state (no Redux/Zustand needed), React Context sufficient for UI state (sidebar collapse, theme), no global client state required

**Explicitly rejected to avoid bloat:**

- State management libraries (Redux, Zustand, Jotai) — React Query already manages server state
- Animation libraries (Framer Motion, React Spring) — Tailwind CSS animations sufficient for IRM clarity-first UX
- Charting libraries (Recharts, Chart.js, Victory) — v1.1 scope is CRUD not analytics, defer to v2
- Additional date libraries (moment.js, dayjs, luxon) — date-fns already installed and covers all use cases
- Toast alternatives (react-hot-toast) — Sonner already installed and working
- Icon alternatives (react-icons, heroicons) — Lucide has 1000+ icons, maintain consistency

### Expected Features

Research into IRM domain patterns from PagerDuty, Grafana OnCall, Opsgenie, and Better Stack reveals clear feature tiers based on user expectations (table stakes), competitive differentiation, and anti-features to avoid.

**Must have (table stakes) — users expect these from any IRM dashboard:**

- **Alert management UI**: List view with status/severity filters, sortable columns, search across alert content, real-time updates without manual refresh, detail view with automatic chronological timeline, quick action buttons (acknowledge, resolve, reassign), attachment support

- **Notification policies UI**: Visual policy builder (not JSON editor), severity-based routing configuration, escalation step editor with timeout configuration, drag-and-drop step reordering, test/preview mode to validate policies before saving

- **On-call schedules UI**: Calendar visualization (day/week/month views), color-coded rotations, "Who's on call now" widget prominently placed, current on-call person clearly highlighted, timezone-aware display, upcoming shifts visible at a glance

- **Schedule overrides & shift swaps**: Simple workflow to create one-time override (vacation, appointment), override appears immediately in calendar with visual distinction, shift swap request workflow (requester → approver → auto calendar update), list view of pending/approved overrides

- **Teams management UI**: List of team members with roles, add/remove members with standard CRUD pattern, role/permission assignment (Admin, Manager, Responder, Observer), filter/search team member list, quick actions for bulk operations

- **Integrations UI**: List of available integrations (Grafana, Prometheus, generic webhook), webhook URL generation with copy button, authentication method display (secret token, signature verification), test notification button (send sample alert), recent alerts received from integration

- **Settings pages**: User profile configuration, notification preferences (channels per escalation tier, test notification buttons, quiet hours/DND), organization settings, integration configuration

- **Notification delivery tracking**: For each notification sent show timestamp, channel used (Email/SMS/Phone/Slack), delivery status (Sent/Delivered/Read/Failed), failure reason if applicable, visible in alert timeline, retry mechanism

**Should have (competitive advantages):**

- **Streamlined UX over enterprise complexity**: Focus on 80% use case, template-based policy creation for common scenarios, progressive disclosure (simple → advanced), reduce cognitive load during high-stress incidents (main complaint about PagerDuty is complexity)

- **Transparent escalation visibility**: Show full escalation chain directly in alert detail, "next step: notify backup team in 5 minutes" indicator, reduces MTTA without requiring users to navigate to policy page

- **Calendar sync capabilities**: Export schedule to Google Calendar/Outlook via iCal, helps with personal planning, high value low effort feature

- **Bulk operations**: Multi-select checkboxes on alert list, bulk acknowledge (critical when 10 alerts fire simultaneously), bulk resolve, bulk reassign, clear visual feedback on selection count, confirmation modals for destructive actions

- **Real-time collaboration indicators**: "Currently viewing: Sarah, Tom" on alert detail, automatic notification "Tom acknowledged this while you were viewing", reduces duplicate effort during incidents

**Defer to v2+ (outside v1.1 scope):**

- **Mobile native app (iOS/Android)**: Table stakes but HIGH complexity, defer until user base > 100, responsive web sufficient for MVP

- **Smart alert grouping UI**: ML-based grouping configuration, complex algorithm development, defer for velocity (basic manual grouping in v1.1)

- **Analytics dashboard**: Metrics (MTTA, MTTR, incident volume) can be shown as numbers in cards, full charting deferred to v2, export CSV for now

- **AI-powered features**: Alert summarization, post-mortem generation, root cause suggestions — emerging features not yet expected in 2026

- **Advanced scheduling patterns**: Daily rotations (start with weekly only), follow-the-sun coverage, multi-schedule layering — add complexity after simple patterns validated

- **Status page integration**: Outside core IRM value proposition, separate product concern

### Architecture Approach

Frontend architecture uses Next.js App Router with route groups `(dashboard)` for shared layout while maintaining clean URLs (no `/dashboard` prefix). The recommended pattern is Server Component pages that fetch initial data via `api.resourceName.method()` from `@/trpc/server`, passing to Client Components for interactive features with React Query `useQuery` hydration. This approach provides SSR benefits, fast initial loads, and seamless client-side reactivity with optimistic updates.

**Route structure recommendation:**
```
src/app/(dashboard)/
  ├── layout.tsx                  # Shared SidebarProvider + auth check
  ├── page.tsx                    # Dashboard home: /
  ├── teams/[teamId]/             # Teams list → detail
  ├── policies/[policyId]/        # Policies list → detail
  ├── schedules/[scheduleId]/     # Schedules list → detail
  ├── alerts/[alertId]/           # Alerts list → detail
  ├── targets/                    # Targets standalone
  ├── deliveries/                 # Deliveries standalone
  └── settings/                   # Nested layout with tabs
      ├── profile/
      ├── notifications/
      ├── integrations/
      └── organization/
```

**Major architectural patterns and component responsibilities:**

1. **Data fetching pattern — Server Component with Client hydration**: Server Component page calls `api.teams.list()` directly for SSR, passes `initialData` to Client Component which uses `api.teams.list.useQuery({ organizationId }, { initialData })` for interactive features. Mutations use `onSuccess` callbacks to invalidate queries via `utils.teams.list.invalidate()`. This is the RECOMMENDED pattern demonstrated in existing codebase.

2. **Form management pattern — react-hook-form with Zod resolver**: Policy configuration requires nested arrays (escalation steps, each with conditions and timeouts). Schedule configuration requires dynamic team member arrays. Use `useForm({ resolver: zodResolver(schema) })` with `useFieldArray({ control, name: "steps" })` for dynamic arrays. Integration with existing shadcn/ui primitives (Input, Select, Label) already documented in official shadcn/ui guides.

3. **Table management pattern — @tanstack/react-table headless mode**: Server-side filtering/sorting via tRPC queries with controlled state. Alert list sends `{ sorting, filters, pagination }` to backend, TanStack Table manages UI state only. Render with existing shadcn/ui Table components. Prevents client-side filtering performance issues at scale.

4. **Real-time update strategy — React Query polling + optimistic updates**: Active alerts polling (`refetchInterval: 30000` for 30s refresh), window focus refetching (default behavior, 30s staleTime from existing config), manual invalidation on mutations for immediate feedback. Optimistic updates for acknowledge action: update cache on mutation start with `onMutate`, rollback on error with `onError`, refetch authoritative data on `onSettled`. No WebSocket needed until customer demand proves sub-second updates necessary.

5. **Multi-tenant isolation pattern — organization_id everywhere**: Extract `organization_id` from `authClient.useActiveOrganization()` in Client Components or `getSession()` in Server Components. Pass to ALL tRPC queries as parameter. Backend validates organization_id matches authenticated session and includes in ALL database WHERE clauses. This pattern already established in existing codebase (see dashboard-content.tsx).

6. **Component colocation pattern — `_components` folders**: Page-specific components in `[page]/_components/` directory, shared components in `src/components/`, prevents route collision (underscore prefix makes directory non-routable). Example: `src/app/(dashboard)/teams/_components/teams-table.tsx` for teams-specific table.

**Anti-patterns to explicitly avoid:**

- **Mixing Server/Client data fetching**: Never import `@/trpc/server` in "use client" components, never import `@/trpc/react` in Server Components — cryptic errors result

- **Not using route groups**: `src/app/dashboard/teams/` creates URL `/dashboard/teams` (bad), use `src/app/(dashboard)/teams/` for clean URL `/teams` with shared layout

- **Not invalidating queries after mutations**: Creating team without `onSuccess: () => utils.teams.list.invalidate()` causes stale data, users don't see new team until manual refresh

- **Client-side filtering at scale**: Fetching all org alerts then filtering in browser breaks with > 1000 alerts, use server-side filtering via tRPC with database indexes on (organization_id, created_at, status, severity)

- **No optimistic updates**: Acknowledging alert should show immediate feedback before server confirms, use React Query optimistic updates pattern to update cache on mutation start, rollback on error

### Critical Pitfalls

Based on IRM domain research and frontend-specific UX analysis, these pitfalls require explicit prevention:

1. **Alert overload without filtering ("Wall of Red" Problem)** — Dashboard shows all firing alerts in flat list with no filtering, during outage users see 50+ alerts and can't identify critical ones. **Prevention:** Default filters (show only unacknowledged by default), severity hierarchy (critical alerts first with visual weight), essential filters (status, severity, team, time range), full-text search, saved views, count badges "(12 critical, 45 total)". **Affects:** Alert management page. **Phase to address:** Phase 3 Alert Management.

2. **No real-time updates ("Refresh to See Changes" Problem)** — User A acknowledges alert, User B still sees "firing" until manual refresh, both users work on same incident. **Prevention:** React Query polling (refetchInterval: 5000ms for alert list), optimistic updates for user actions (acknowledge shows immediately, rollback on error), visual feedback ("Updated 3s ago" timestamp, highlight changed rows, toast notification "Alert acknowledged by Sarah"). **Affects:** All pages showing alert lists, on-call status, notification tracking. **Phase to address:** Phase 3 Alert Management.

3. **Complex policy configuration UI ("Can't Configure It" Problem)** — Policy configuration requires understanding nested rules, users see complex form fields and give up. **Prevention:** Template-based approach ("Notify [team] immediately for [critical] alerts from [service]"), step-by-step wizard, visual policy builder with drag-and-drop, test/preview mode ("This policy matched 12 alerts last week"), validation warnings ("No one on-call for this schedule on weekends"). **Affects:** Notification policies page. **Phase to address:** Phase 2 Complex Configuration.

4. **Schedule visualization without context ("Who's On Call?" Problem)** — Schedule page shows calendar but users can't answer "Who's on call RIGHT NOW?", requires mental calculation of shifts and timezones. **Prevention:** "On Call Now" widget everywhere (dashboard home, alert detail, policy page), countdown to next rotation "Sarah (3h 45m remaining)", timeline view for incidents ("Who was on-call when this fired?"), personal schedule at-a-glance ("Your next shift: Wed 9am-9am"), timezone awareness ("Showing times in PST (UTC-8)"). **Affects:** Schedules page, dashboard home, alert detail. **Phase to address:** Phase 2 Complex Configuration.

5. **Overloaded incident timeline ("Noise Drowns Signal" Problem)** — Incident timeline shows 200+ entries for 2-hour incident, critical events buried in notification deliveries and state changes. **Prevention:** Default filtered view (show high-level events: fired, acknowledged, escalated, resolved), grouped related events ("Notified 5 team members" collapsed by default), event hierarchy (Critical always visible, Important visible by default, Debug hidden), user vs system event distinction (avatar vs icon), virtualized timeline for long incidents (don't render 500 DOM nodes). **Affects:** Alert detail page. **Phase to address:** Phase 3 Alert Management.

6. **Form validation mistakes ("Why Can't I Save?" Problem)** — User fills form, clicks Save, backend validation fails, error toast "Invalid policy configuration" with no field indication. **Prevention:** Client-side validation (Zod + React Hook Form), validation timing (format errors during input, required fields on blur, final validation on submit), error display (field-level errors below input, form summary at top, focus first invalid field), backend error mapping to specific fields, loading states (disable button, show spinner, prevent double-submission). **Affects:** All forms. **Phase to address:** Phase 1 Foundation and all subsequent phases.

7. **Slow dashboard loads due to over-fetching ("Spinner of Death" Problem)** — Dashboard takes 5+ seconds loading, each component fetches independently serially, backend queries unoptimized. **Prevention:** Parallel data fetching (useQueries for multiple independent queries), pagination and limits (alert list last 50 by default, infinite scroll for more), backend optimization (organization_id in WHERE not filtered client-side, indexes on (org_id, created_at), SELECT only needed fields), loading strategies (skeleton UI, React Suspense, stale-while-revalidate), performance budgets (initial render < 1s, data loaded < 2s, interactive < 3s). **Affects:** All pages. **Phase to address:** Phase 1 Foundation establishes patterns, validated throughout.

8. **Poor mobile experience ("Can't Acknowledge on Phone" Problem)** — User gets paged at 2am, opens dashboard on phone, text tiny, buttons overlap, forms require horizontal scrolling. **Prevention:** Mobile-first critical actions (acknowledge button 44px minimum height, full-width on mobile, swipe gestures for quick actions), responsive layout patterns (desktop: side-by-side, mobile: single column with modal detail), simplified mobile views (fewer columns, accordion instead of tabs, bottom sheet navigation), mobile-optimized forms (stack vertically, larger inputs 44px, appropriate keyboard types), PWA considerations (works offline, quick actions from push notification). **Affects:** All pages, especially alert list/detail. **Phase to address:** Phase 3 Alert Management validates patterns, Phase 4 Settings applies polish.

**Additional technical pitfalls:**

9. **Multi-tenant data leakage** — Queries filter by alert_id without verifying organization_id, User A sees User B's org alerts (Code Red security incident). **Prevention:** Extract organization_id from authenticated session, include in ALL tRPC queries as parameter, backend adds `WHERE organization_id = ?` to EVERY database query, never trust client-provided org_id. **Phase to address:** Phase 0 Foundation (already established in existing codebase).

10. **tRPC optimistic update race conditions ("Flickering UI")** — User acknowledges alert, optimistic update shows acknowledged, background refetch shows "firing" briefly, then "acknowledged" again. **Prevention:** Cancel outgoing refetches in `onMutate`, snapshot current data, optimistically update cache, rollback on error in `onError`, invalidate queries in `onSettled` (not `onSuccess` to avoid premature refetch). **Affects:** All pages with mutations. **Phase to address:** Phase 3 Alert Management establishes pattern.

11. **Missing error boundaries ("White Screen of Death")** — JavaScript error in alert list component crashes entire dashboard to blank white screen. **Prevention:** Component-level error boundaries wrapping each major section, page-level error boundary (Next.js App Router error.tsx), user-facing error messages with retry option, error reporting to logging service. **Affects:** All pages. **Phase to address:** Phase 1 Foundation.

## Implications for Roadmap

Based on combined research from stack capabilities, feature requirements, architectural patterns, and pitfall prevention, the recommended phase structure follows dependency order (teams before policies before detail views) and complexity gradients (simple standalone pages before complex nested forms before cross-referencing detail views).

### Phase 1: Foundation Pages (Standalone CRUD)

**Rationale:** These pages have minimal dependencies on other features. Teams is foundational (required by Policies and Schedules). Targets and Deliveries are standalone lists that validate base patterns without complex forms or cross-references. This phase establishes tRPC Server Component → Client Component hydration, shadcn/ui table rendering, organization_id filtering, and error handling patterns that all subsequent phases build upon.

**Delivers:**
- Teams list + detail with member management (CRUD operations)
- Targets standalone page (read-only list of notification targets)
- Deliveries standalone page (delivery status tracking)
- Error boundaries and loading states pattern established
- Organization_id filtering pattern validated across all queries

**Addresses:**
- Table stakes features: Teams management UI, notification targets visibility, delivery status tracking
- Establishes base UI patterns: Server Component data fetching, Client Component interactivity, table rendering, form validation

**Avoids:**
- Multi-tenant data leakage (validates organization_id filtering pattern early)
- Mixing Server/Client imports (establishes correct tRPC usage)
- Form validation mistakes (validates Zod + React Hook Form pattern)
- Missing error boundaries (establishes error handling pattern)

**Estimated effort:** 4-6 days
- Teams list + detail: 2-3 days (includes member management CRUD)
- Targets standalone: 1 day (simple list, minimal interaction)
- Deliveries standalone: 1-2 days (includes delivery status display)

**Research needed:** None — standard Next.js patterns with existing stack, existing codebase demonstrates correct approach

**Key validation:** Does Server Component → Client hydration work smoothly? Are error boundaries catching component errors? Is organization_id filtering applied consistently?

---

### Phase 2: Complex Configuration (Forms with Dependencies)

**Rationale:** Policies and Schedules require react-hook-form for complex nested arrays. Both depend on Teams (created in Phase 1). These are the highest-complexity UI components in the entire v1.1 milestone, requiring form state management, dynamic field arrays (escalation steps, team members), validation, and timezone-aware calculations. Must address "complex policy configuration UI" and "schedule visualization without context" pitfalls.

**Delivers:**
- Notification policies CRUD with visual policy builder
- Escalation step editor using react-hook-form useFieldArray
- Policy test/preview mode ("This policy matches X alerts")
- On-call schedules CRUD with rotation configuration
- Schedule calendar visualization (day/week/month views)
- "Who's on call now" widget (dashboard home + alert detail)
- Shift override management with timezone awareness
- Current on-call person highlighted with countdown to next rotation

**Uses:**
- react-hook-form + @hookform/resolvers for dynamic forms
- useFieldArray for escalation steps and team member arrays
- date-fns-tz for timezone-aware scheduling (DST-safe calculations)
- Existing Zod schemas for validation (reuse tRPC schemas)
- shadcn/ui Form components integrated with react-hook-form

**Addresses:**
- Table stakes: Notification policies UI, escalation step configuration, on-call schedules UI, weekly rotations, schedule overrides
- Competitive advantages: Template-based policy creation (reduces complexity), "Who's on call now" widget (reduces context switching)
- Pitfalls: Complex policy configuration UI (wizard + templates), schedule visualization without context (widget everywhere)

**Avoids:**
- Form state complexity without proper tooling (react-hook-form useFieldArray handles nested arrays)
- Schedule timezone handling (date-fns-tz for DST-aware calculations, display in user's timezone)
- Complex policy configuration UI (template-based approach + wizard + visual builder)

**Estimated effort:** 6-8 days
- Policies list + detail + step editor: 3-4 days (most complex forms in v1.1)
- Schedules list + detail + rotation editor: 3-4 days (calendar visualization, timezone handling)

**Research needed:** Possibly `/gsd:research-phase` for react-hook-form nested array patterns if team unfamiliar. However, official shadcn/ui docs and verified sources in STACK.md should be sufficient. Consider if team has not worked with useFieldArray before.

**Key validation:** Can non-technical PM create policy without documentation? Does schedule display answer "Who's on call now?" immediately? Do forms handle validation errors gracefully?

---

### Phase 3: Alert Management (Tables + Detail Views)

**Rationale:** Alert list requires @tanstack/react-table for filtering/sorting. Alert detail cross-references Teams (who's assigned), Policies (which policy matched), Schedules (who was on-call), and Deliveries (notification history). Must come after Phases 1 and 2 to display complete context. This phase implements the core user workflow (view alerts → acknowledge → resolve) and must address alert overload, real-time updates, and incident timeline pitfalls.

**Delivers:**
- Alert list with server-side filtering (severity, status, date range, source)
- @tanstack/react-table in controlled mode (sends filter state to backend)
- Real-time updates via React Query polling (5s refetchInterval for alert list)
- Alert detail with automatic chronological timeline
- Quick action buttons (acknowledge, resolve, reassign)
- Optimistic updates for acknowledge action (immediate UI feedback)
- Escalation chain visibility ("Next: notify backup team in 5 minutes")
- Bulk operations (multi-select, bulk acknowledge/resolve)
- Badge variants for alert severity (critical=red, warning=yellow, info=blue)
- Empty states for "No active alerts"

**Uses:**
- @tanstack/react-table in controlled mode with server-side filtering
- React Query optimistic updates for acknowledge action (onMutate, onError, onSettled)
- React Query polling (refetchInterval: 5000) for real-time updates
- Badge variants for alert severity (extend existing shadcn/ui Badge component)
- Existing Alert component for empty states

**Addresses:**
- Table stakes: Alert management UI, alert acknowledgment flow, alert history/audit log, notification delivery tracking, bulk operations
- Competitive advantages: Transparent escalation visibility (show full chain in detail), bulk operations (acknowledge 20 alerts with one click)
- Pitfalls: Alert overload (filters + search + saved views), no real-time updates (polling + optimistic updates), overloaded timeline (filtered view + grouped events)

**Avoids:**
- Alert table performance at scale (server-side filtering + database indexes, not client-side filtering)
- No optimistic UI updates (React Query optimistic updates pattern)
- Not invalidating queries after mutations (acknowledge triggers refetch)
- tRPC optimistic update race conditions (cancel queries in onMutate, rollback on error)
- Overloaded incident timeline (default filtered view, grouped related events)

**Estimated effort:** 3-4 days
- Alert list with @tanstack/react-table: 1-2 days (table setup, filters, server-side integration)
- Alert detail with timeline: 1-2 days (timeline rendering, escalation chain, cross-references)
- Acknowledge/resolve with optimistic updates: 1 day (mutation pattern, error handling)

**Research needed:** None — TanStack Table v8 has excellent docs, React Query optimistic updates well-documented, patterns well established

**Key validation:** Can user find critical alert during simulated outage with 50+ alerts? Does acknowledge show immediately before server confirms? Does timeline show signal without noise?

---

### Phase 4: Settings Hub (Configuration Pages)

**Rationale:** Settings pages are lower priority than core CRUD (alerts, policies, schedules) but required for user onboarding and self-service configuration. Notification preferences affect delivery behavior. Integrations UI enables webhook configuration for alert ingestion. This phase applies patterns learned in Phases 1-3 (forms, validation, error handling) to settings with lower risk.

**Delivers:**
- Settings layout with nested navigation (sidebar tabs)
- Profile page (user info, display preferences)
- Notification preferences (channel selection per escalation tier, contact verification, test notification buttons, quiet hours/DND settings)
- Integrations page (webhook URLs with copy button, API keys display, test notification, recent alerts from integration)
- Organization settings (org details, billing section placeholder)

**Uses:**
- react-hook-form for settings forms (established pattern from Phase 2)
- Existing Input/Select components (validated in previous phases)
- Nested layouts for settings tabs (Next.js App Router pattern)
- Zod validation for contact methods (email, phone, Slack)

**Addresses:**
- Table stakes: User preferences UI, notification preferences (channels per tier), integrations UI (webhook configuration), settings pages
- Competitive advantages: Test notification functionality (user confidence in delivery), simple integration setup (webhook URL generation)

**Avoids:**
- Form validation mistakes (client-side validation, field-level errors, test buttons)
- Generic error messages (specific validation errors: "Email format invalid")
- Integration configuration without testing (test notification button)

**Estimated effort:** 3-4 days
- Settings layout + profile: 1 day (nested layout setup, basic form)
- Notification preferences: 1 day (channel configuration, test buttons)
- Integrations: 1-2 days (webhook URL generation, test functionality, recent alerts display)
- Organization settings: 1 day (org details form, billing placeholder)

**Research needed:** None — standard form patterns, established by Phase 2

**Key validation:** Can user configure notification preferences without confusion? Does test notification actually work? Can user troubleshoot webhook integration issues?

---

### Phase Ordering Rationale

**Dependency-driven order:**
- Teams must exist before Policies/Schedules can reference them (database foreign keys)
- Policies/Schedules must exist before Alert detail can show complete escalation context
- Settings can be built independently but benefits from established form patterns

**Complexity gradient:**
- Start simple (standalone lists in Phase 1) to validate base patterns without complex forms
- Progress to complex (nested forms with dynamic arrays in Phase 2) after base patterns proven
- Tackle detail views with cross-references (Phase 3) after all referenced entities exist
- Finish with settings (Phase 4) applying learned patterns with lower risk

**Risk mitigation aligned with pitfalls:**
- Phase 1 establishes multi-tenant filtering pattern early (prevents Code Red data leakage)
- Phase 1 validates error boundaries and loading states (prevents white screen of death)
- Phase 2 tackles form complexity with react-hook-form before attempting simpler settings forms
- Phase 3 implements optimistic updates and real-time polling patterns for highest-impact page (alert list)
- Phase 4 applies all learned patterns to settings with lowest risk

**Parallel work opportunities:**
- Phase 1: Targets/Deliveries can be built in parallel with Teams (different developers)
- Phase 2: Policies/Schedules can be built in parallel once Teams complete (different developers, similar patterns)
- Phase 3 and 4 could overlap if different developers (Phase 4 has no hard dependency on Phase 3)

**UX pitfall mitigation per phase:**
- Phase 1: Form validation mistakes (establishes pattern)
- Phase 2: Complex policy UI, schedule visualization without context (addressed with templates, wizard, "on call now" widget)
- Phase 3: Alert overload, no real-time updates, overloaded timeline (addressed with filters, polling, grouped events)
- Phase 4: No testing capability (addressed with test buttons)

### Research Flags

**Phases with standard patterns (skip research-phase):**
- **Phase 1 Foundation:** Well-documented Next.js App Router patterns, existing codebase demonstrates correct approach (dashboard-content.tsx, alerts-section.tsx), tRPC Server/Client usage clear
- **Phase 3 Alert Management:** TanStack Table v8 has excellent documentation with examples, React Query optimistic updates pattern well-documented in official guides, existing codebase shows tRPC mutation patterns
- **Phase 4 Settings Hub:** Standard form patterns established in Phase 2, no new libraries or complex interactions

**Phases that might benefit from targeted research:**
- **Phase 2 Complex Configuration:** If team is unfamiliar with react-hook-form `useFieldArray` for nested arrays (escalation steps, team members), consider quick focused research session on dynamic field array patterns. However, official shadcn/ui documentation has complete examples, Medium articles in STACK.md sources provide real-world patterns, and react-hook-form docs are comprehensive. Likely sufficient without `/gsd:research-phase` but flag for team discussion.

**Overall research needs:** LOW — Stack is mature (Next.js 16, React 19, tRPC v11 all stable), patterns well-documented in official sources, existing codebase demonstrates correct usage, research sources in STACK.md / ARCHITECTURE.md / PITFALLS-FRONTEND-UI.md are high quality and recent (2025-2026).

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All package versions verified on npm as of 2026-01-30 (react-hook-form 7.71.1, @hookform/resolvers 5.2.2, @tanstack/react-table 8.21.3). Official shadcn/ui docs confirm react-hook-form and @tanstack/react-table recommendations. Existing codebase demonstrates solid Next.js 16 + tRPC v11 + React Query v5 patterns. |
| Features | HIGH | Based on official PagerDuty, Opsgenie, Grafana OnCall, Better Stack documentation plus 2026 comparison articles. Table stakes features clearly defined from industry platform research. UI patterns documented in UI-patterns.com, Eleken UX guides, and multiple SaaS dashboard design resources. |
| Architecture | HIGH | Next.js App Router patterns from official Next.js documentation and multiple 2026 guides (DEV Community, Medium, Wisp CMS). tRPC with Server Components well-documented in official tRPC docs and 2026 definitive guides. Existing codebase validates recommended patterns work (SidebarProvider usage, organization context extraction, tRPC Server/Client separation). |
| Pitfalls | HIGH | Domain-specific UX pitfalls from IRM platform user feedback (PagerDuty/Opsgenie complexity complaints), incident management best practices (Atlassian, incident.io engineering blogs), dashboard UX research (Medium Design Bootcamp January 2026 cybersecurity UX article), form validation patterns (shadcn/ui official docs, Newline.co guides), performance patterns (Next.js official docs, Medium performance articles 2026). |

**Overall confidence:** HIGH

All four research dimensions have high-quality sources dating from 2025-2026:
- Stack decisions based on official documentation (shadcn/ui, TanStack, Next.js) with npm version verification
- Feature expectations based on official vendor documentation (PagerDuty, Grafana, Opsgenie) and recent comparison articles
- Architecture patterns from official framework documentation (Next.js App Router, tRPC, React Query) and recent best practice guides
- Pitfalls from domain-specific UX research (IRM platform user complaints), official design system documentation (shadcn/ui forms), and recent SaaS dashboard UX studies

The existing codebase validates that recommended patterns work in this project's context: correct tRPC Server/Client separation, organization context extraction via authClient.useActiveOrganization(), SidebarProvider usage, component architecture with shadcn/ui primitives.

### Gaps to Address

**Real-time update strategy validation:** Research recommends React Query polling (5-10s interval) as sufficient for IRM domain, citing that "PagerDuty itself uses polling for web dashboard" and "IRM is not chat." However, this should be validated with actual users during beta. If users report confusion from stale data or request sub-second updates for collaborative incident response, WebSocket infrastructure can be added in v1.2. For v1.1, proceed with polling (refetchInterval) + window focus refetching + mutation invalidation as three-layer real-time strategy. Monitor user feedback on "data freshness" during beta.

**Alert grouping UI complexity:** FEATURES-FRONTEND-UI.md identifies "alert grouping/deduplication" as a competitive differentiator but complex to implement (requires algorithm development). Phase 3 Alert Management should include basic manual grouping UI ("group similar alerts" button with confirmation) to validate UX patterns before investing in automatic grouping algorithms in v2. This keeps v1.1 scope manageable while preparing for future enhancement. Flag for discussion: is manual grouping sufficient for v1.1 or should we defer grouping entirely to v2?

**Mobile responsiveness priority:** Research focuses on desktop dashboard patterns with mobile as secondary concern (responsive design, simplified views). However, IRM domain research emphasizes on-call responders "frequently respond from mobile" and "all major competitors have mobile apps." Before Phase 1 completion, validate that shadcn/ui responsive patterns work on tablet/mobile viewports (iPhone SE 375px width minimum). Ensure critical actions (acknowledge alert, view alert detail, see who's on call) are usable on mobile without native app. Consider: should Phase 3 include explicit mobile UX validation or is responsive design sufficient?

**Notification channel preferences UI detail:** Settings Phase 4 includes notification preferences, but FEATURES-FRONTEND-UI.md describes complex per-tier channel selection: "Tier 1: Email + Slack, Tier 2: Email + SMS + Phone, Tier 3: All channels." Research doesn't detail how users configure this routing. During Phase 4 planning, review PagerDuty's notification rules UI for inspiration (referenced in sources but not deeply analyzed). This might require extending backend notification policy logic if per-user channel preferences conflict with team-level policies. Flag for backend validation.

**Performance budgets enforcement:** Research identifies performance budgets (initial render < 1s, data loaded < 2s, interactive < 3s) but doesn't specify how to enforce during development. Consider: add Lighthouse CI to PR checks? Monitor Core Web Vitals in staging? Set up performance regression alerts? Recommend adding performance monitoring to Phase 1 so issues caught early.

**Calendar widget library decision:** Research assumes "build calendar with existing primitives" but doesn't specify implementation. shadcn/ui Calendar component (which uses react-day-picker internally) is for date selection not schedule visualization. Phase 2 Schedules may require additional calendar visualization library or custom build. During Phase 2 planning, evaluate: (1) Custom build using CSS Grid + date-fns, (2) FullCalendar.io (heavy but feature-rich), (3) React Big Calendar (medium weight). Flag for early Phase 2 investigation.

## Sources

### Primary Sources (HIGH confidence)

**Official Documentation:**
- [shadcn/ui Form Component](https://ui.shadcn.com/docs/components/form) — Form patterns and react-hook-form integration
- [shadcn/ui React Hook Form Guide](https://ui.shadcn.com/docs/forms/react-hook-form) — Official recommendation for complex forms with useFieldArray examples
- [TanStack Table v8 Documentation](https://tanstack.com/table/latest) — Headless table patterns, server-side filtering, controlled state
- [TanStack Query v5 Documentation](https://tanstack.com/query/latest) — Real-time strategies (polling, window focus), optimistic updates pattern
- [React Hook Form Official Documentation](https://react-hook-form.com/) — useFieldArray patterns, Zod resolver integration
- [React Hook Form useFieldArray](https://react-hook-form.com/docs/usefieldarray) — Dynamic field arrays for escalation steps
- [Next.js App Router Project Structure](https://nextjs.org/docs/app/getting-started/project-structure) — Route groups, component colocation
- [Next.js App Router Layouts and Pages](https://nextjs.org/docs/14/app/building-your-application/routing/pages-and-layouts) — Nested layouts, loading states
- [tRPC Server Components Setup](https://trpc.io/docs/client/tanstack-react-query/server-components) — SSR patterns with Next.js App Router

**IRM Platform Documentation:**
- [PagerDuty Incident Dashboard](https://university.pagerduty.com/incident-dashboard) — Alert list patterns
- [PagerDuty Analytics Dashboard](https://support.pagerduty.com/main/docs/analytics-dashboard) — Metrics visualization
- [Grafana Cloud IRM](https://grafana.com/products/cloud/irm/) — Industry leader feature set
- [Grafana IRM Incident Timeline](https://grafana.com/docs/grafana-cloud/alerting-and-irm/irm/use/incident-management/incident-timeline/) — Timeline UX patterns
- [Grafana IRM Schedules](https://grafana.com/docs/grafana-cloud/alerting-and-irm/irm/manage/on-call-schedules/create-schedules/) — Schedule visualization
- [Grafana IRM Overrides](https://grafana.com/docs/grafana-cloud/alerting-and-irm/irm/manage/on-call-schedules/shift-swaps-overrides/add-overrides/) — Override workflows
- [Grafana IRM Mobile App (2025-04)](https://grafana.com/whats-new/2025-04-28-incident-timeline-and-attachments-in-irm-mobile-app/) — Mobile UX patterns
- [Opsgenie Alert List](https://support.atlassian.com/opsgenie/docs/navigate-the-alerts-list/) — Filter patterns
- [Better Stack Incident Management](https://betterstack.com/incident-management) — Simplicity focus, bulk operations, AI features

**Package Versions (verified 2026-01-30 via npm):**
- react-hook-form: 7.71.1
- @hookform/resolvers: 5.2.2
- @tanstack/react-table: 8.21.3
- @tanstack/react-query: 5.90.18 (already installed)
- zod: 4.3.6 (already installed)
- date-fns: 4.1.0 (already installed)
- date-fns-tz: 3.2.0 (already installed)

### Secondary Sources (MEDIUM confidence)

**Next.js Architecture Guides (2025-2026):**
- [Best Practices for Organizing Next.js 15 (2025)](https://dev.to/bajrayejoon/best-practices-for-organizing-your-nextjs-15-2025-53ji) — Project structure recommendations
- [Ultimate Guide to Next.js 15 Project Structure](https://www.wisp.blog/blog/the-ultimate-guide-to-organizing-your-nextjs-15-project-structure) — Component colocation patterns
- [Inside the App Router: Best Practices (2025 Edition)](https://medium.com/better-dev-nextjs-react/inside-the-app-router-best-practices-for-next-js-file-and-directory-structure-2025-edition-ed6bc14a8da3) — Route groups usage
- [Next.js Route Groups: Organizing Like a Pro](https://medium.com/@shrutishende11/next-js-route-groups-organizing-your-app-router-like-a-pro-aa58ca11f973) — Layout patterns

**tRPC Integration Guides (2025-2026):**
- [How to Add tRPC + React Query to Next.js (Complete Setup)](https://medium.com/@briankaine1604/how-to-add-trpc-react-query-to-your-next-js-app-complete-setup-guide-7658b802a398) — Integration patterns
- [Setting Up tRPC with Next.js App Router](https://nisabmohd.vercel.app/trpc-app-router) — Server/Client separation
- [How to Use tRPC with Next.js 15 (App Router)](https://www.wisp.blog/blog/how-to-use-trpc-with-nextjs-15-app-router) — Best practices
- [Mastering tRPC with React Server Components: Definitive 2026 Guide](https://dev.to/christadrian/mastering-trpc-with-react-server-components-the-definitive-2026-guide-1i2e) — Advanced patterns

**Form Patterns:**
- [Building Robust Forms in shadcn UI with React Hook Form](https://medium.com/@enayetflweb/building-robust-forms-in-shadcn-ui-with-react-hook-form-407106c84862) — Nested field patterns
- [Advanced React Hook Form with Zod and Shadcn](https://wasp.sh/blog/2025/01/22/advanced-react-hook-form-zod-shadcn) — Complex validation
- [Mastering Form Validation with shadcn/ui](https://www.newline.co/@eyalcohen/mastering-form-validation-with-shadcnui--5c482763) — Error handling patterns
- [shadcn/ui Nested Fields Discussion](https://github.com/shadcn-ui/ui/discussions/2807) — Dynamic arrays

**UX Patterns and Dashboard Design (2025-2026):**
- [UI Patterns: Rule Builder](https://ui-patterns.com/patterns/rule-builder) — Rule builder UI patterns
- [Bulk Action UX Guide (2025)](https://www.eleken.co/blog-posts/bulk-actions-ux) — Bulk operations best practices
- [Calendar UI Examples](https://www.eleken.co/blog-posts/calendar-ui) — Calendar visualization patterns
- [Dashboard Design Principles (2026)](https://www.designrush.com/agency/ui-ux-design/dashboard/trends/dashboard-design-principles) — Real-time data, responsive layouts
- [Mobile Dashboard UI Best Practices](https://www.toptal.com/designers/dashboard-design/mobile-dashboard-ui) — Mobile-first design
- [Alert Fatigue and Dashboard Overload (January 2026)](https://medium.com/design-bootcamp/alert-fatigue-and-dashboard-overload-why-cybersecurity-needs-better-ux-1f3bd32ad81c) — Information hierarchy, cognitive load

**IRM Domain Analysis (2025-2026):**
- [PagerDuty Alternatives 2026](https://betterstack.com/community/comparisons/pagerduty-alternatives/) — Competitive landscape, user complaints (complexity, cost)
- [Best On-Call Management Tools 2026](https://betterstack.com/community/comparisons/oncall-management-alternative/) — Feature comparison, industry trends
- [2026 Buyer's Guide: On-Call Scheduling](https://incident.io/blog/2026-buyers-guide-top-on-call-scheduling-tools-every-team-needs) — User expectations, scheduling best practices
- [Escalation Policy Design](https://betterstack.com/community/guides/incident-management/escalation-policies/) — Policy configuration patterns
- [Top 5 Challenges of On-Call Scheduling (2026)](https://medium.com/@squadcast/top-5-challenges-of-on-call-scheduling-for-incident-response-teams-495df6f7bb5a) — Common scheduling mistakes

**Performance and Technical:**
- [7 Common Performance Mistakes in Next.js (2026)](https://medium.com/full-stack-forge/7-common-performance-mistakes-in-next-js-and-how-to-fix-them-edd355e2f9a9) — Over-fetching, no SSR
- [Next.js: Static and Dynamic Rendering](https://nextjs.org/learn/dashboard-app/static-and-dynamic-rendering) — Official performance guide
- [Common Mistakes in React Admin Dashboards](https://dev.to/vaibhavg/common-mistakes-in-react-admin-dashboards-and-how-to-avoid-them-1i70) — Mobile UX, data fetching
- [TanStack Query Polling Guide](https://medium.com/@soodakriti45/tanstack-query-mastering-polling-ee11dc3625cb) — Real-time update strategies
- [React Query Optimistic Updates](https://tanstack.com/query/v4/docs/react/guides/optimistic-updates) — Official pattern

**State Management:**
- [tRPC Optimistic Updates Discussion](https://discord-questions.trpc.io/m/1175685996369682542) — Community patterns
- [tRPC Optimistic Updates with React Query v5](https://discord-questions.trpc.io/m/1371892793454235840) — Latest patterns

### Tertiary Sources (Context/Validation)

**Notification & Integration UX:**
- [Knock Preferences UI](https://docs.knock.app/in-app-ui/react/preferences) — Notification preferences patterns
- [Webhook.site](https://webhook.site) — Integration testing UX
- [Stripe Webhooks](https://docs.stripe.com/webhooks) — Webhook validation patterns

**Incident Management Research:**
- [Atlassian: Incident Timelines](https://www.atlassian.com/incident-management/postmortem/timelines) — Timeline importance
- [incident.io: Tell the Full Story with Incident Timeline](https://incident.io/changelog/tell-the-full-story-with-your-incident-timeline) — Event grouping
- [Squadcast: Incident Activity Timeline](https://support.squadcast.com/incidents-page/incident-activity-timeline) — Timeline UX

---
*Research completed: 2026-01-30*
*Ready for roadmap: YES*
*Focus: v1.1 Frontend UI Integration milestone*
