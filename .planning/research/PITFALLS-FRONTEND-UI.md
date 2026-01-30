# Frontend UI/UX Pitfalls: IRM Dashboard

**Domain:** Incident Response Management UI
**Milestone:** v1.1 Frontend UI Integration
**Researched:** 2026-01-30
**Confidence:** MEDIUM-HIGH

## Overview

This document catalogs common UI/UX mistakes specific to building incident response management dashboards. Backend architectural pitfalls are covered in PITFALLS.md. This focuses on frontend implementation mistakes when connecting React/Next.js/tRPC to alerting systems.

---

## Critical UI/UX Pitfalls

### Pitfall 1: Alert Overload Without Proper Filtering (The "Wall of Red" Problem)

**What goes wrong:**
Dashboard shows all firing alerts in a single flat list with no filtering, grouping, or prioritization. During an outage, users see 50+ alerts and can't identify which ones need immediate attention. Critical alerts get buried in noise. Users experience analysis paralysis and miss the root cause alert.

**Why it happens:**
Developers build alert lists that simply map data to rows without considering information hierarchy. They treat all alerts equally, displaying severity visually (red badges) but not structurally. No filtering UI means users can't reduce noise themselves.

**Prevention:**

1. **Default filters:** Show only unacknowledged alerts by default, with clear toggle to "show all"
2. **Severity hierarchy:** Critical alerts always appear first, with visual weight (larger cards, different layout)
3. **Essential filters:**
   - Status: firing, acknowledged, resolved
   - Severity: critical, warning, info
   - Team: my teams, all teams
   - Time range: last hour, today, last 7 days
4. **Search:** Full-text search across alert name, message, labels
5. **Saved views:** Let users save filter combinations (e.g., "My Critical Alerts")
6. **Count badges:** Show "(12 critical, 45 total)" so users understand filtering impact

**Warning signs:**
- No filtering controls on alert list
- All alerts shown with equal visual weight
- Users complain "I can't find the important alerts"
- During incidents, users switch to email notifications instead of dashboard
- No pagination or virtual scrolling (loading 1000+ alerts kills browser)

**Detection:**
- Load dashboard with 50+ active alerts
- Try to find specific critical alert without search
- Measure time-to-find vs filtered view

**Affects:** Alert management page, dashboard homepage

**Sources:**
- [Alert fatigue and dashboard overload: why cybersecurity needs better UX](https://medium.com/design-bootcamp/alert-fatigue-and-dashboard-overload-why-cybersecurity-needs-better-ux-1f3bd32ad81c)
- [Top 10 dashboard design mistakes](https://www.domo.com/learn/article/top-10-dashboard-design-mistakes-and-what-to-do-about-them)

---

### Pitfall 2: No Real-Time Updates (The "Refresh to See Changes" Problem)

**What goes wrong:**
User A acknowledges an alert. User B, viewing the same alert list, still sees it as "firing" until they manually refresh. Both users start working on the same incident, duplicating effort. Or worse: User B acknowledges it again, overwriting User A's acknowledgment timestamp and ownership.

**Why it happens:**
Developers use React Query's default stale time without considering that IRM dashboards need near-real-time updates. Alerts fire, escalate, and get acknowledged by other users constantly. Static data for even 30 seconds creates confusion and race conditions.

**Prevention:**

1. **React Query polling:**
   ```typescript
   useQuery({
     queryKey: ['alerts', orgId],
     queryFn: fetchAlerts,
     refetchInterval: 5000, // Poll every 5 seconds
     refetchIntervalInBackground: true // Even when tab inactive
   })
   ```

2. **Optimistic updates for user actions:**
   ```typescript
   const acknowledgeMutation = useMutation({
     onMutate: async (alertId) => {
       // Cancel ongoing queries
       await queryClient.cancelQueries(['alerts']);
       // Optimistically update UI
       queryClient.setQueryData(['alerts'], (old) =>
         updateAlertStatus(old, alertId, 'acknowledged')
       );
     },
     onError: (err, variables, context) => {
       // Rollback on error
       queryClient.setQueryData(['alerts'], context.previousAlerts);
     }
   });
   ```

3. **WebSocket for critical updates (optional but recommended):**
   - Alert fired → broadcast to all org users
   - Alert acknowledged → update all viewers immediately
   - Escalation triggered → notify relevant users

4. **Visual feedback:**
   - Show "Updated 3s ago" timestamp
   - Highlight rows that changed since last view
   - Toast notification: "Alert acknowledged by Sarah"

**Warning signs:**
- No refetchInterval set in React Query
- Users report "I acknowledged this but it's still showing for my teammate"
- Stale data visible for > 10 seconds
- No optimistic updates on mutations
- Users constantly hit refresh button

**Detection:**
- Open dashboard in two browser windows
- Acknowledge alert in window A
- Count seconds until window B reflects change
- Should be < 5 seconds for polling, < 1 second for WebSocket

**Affects:** All pages that show alert lists, on-call status, notification delivery tracking

**Sources:**
- [tRPC React Query optimistic updates](https://tanstack.com/query/v4/docs/react/guides/optimistic-updates)
- [Real-time dashboard performance mistakes](https://medium.com/full-stack-forge/7-common-performance-mistakes-in-next-js-and-how-to-fix-them-edd355e2f9a9)

---

### Pitfall 3: Complex Notification Policy UI (The "Can't Configure It" Problem)

**What goes wrong:**
Notification policy configuration requires understanding complex nested rules: "IF severity=critical AND service=checkout AND NOT maintenance=true THEN notify team=platform on channel=important ELSE escalate after 5min." UI presents this as nested form fields, conditionals, and JSON editors. Users give up and create overly broad policies that trigger too often, or skip configuration entirely.

**Why it happens:**
Developers expose the full flexibility of the backend rule engine directly in the UI. They build forms that mirror database schema rather than user mental models. No progressive disclosure means simple cases require navigating complex configuration.

**Prevention:**

1. **Template-based approach:**
   - "Notify [team] immediately for [critical] alerts from [service]"
   - "Escalate after [5] minutes if not acknowledged"
   - "Suppress alerts matching [label] during maintenance windows"
   - Let users pick template, fill blanks, done

2. **Step-by-step wizard:**
   - Step 1: What alerts does this apply to? (severity, labels, sources)
   - Step 2: Who should be notified? (teams, schedules)
   - Step 3: How urgent is it? (standard vs important channels)
   - Step 4: When should it escalate? (timeout, next step)

3. **Visual policy builder:**
   - Drag-and-drop conditions (similar to workflow builders)
   - Live preview: "This policy matched 12 alerts in the last week"
   - Validation warnings: "No one is on-call for this schedule on weekends"

4. **Escape hatch for complexity:**
   - 80% of policies use simple template
   - 15% use wizard with extra conditions
   - 5% use advanced JSON/expression editor (clearly labeled "Advanced")

5. **Testing within UI:**
   - "Test this policy" button with sample alert
   - Shows which step would execute, who would be notified
   - Validates before saving (catch schedule gaps, invalid team references)

**Warning signs:**
- Policy configuration requires understanding JSON syntax
- Users create duplicate policies because they can't edit existing ones
- Support requests: "How do I set up policies for X?"
- Policies have errors that only show at runtime (missing teams, invalid schedules)
- No preview or testing capability

**Detection:**
- Give new user task: "Create policy for critical alerts to platform team"
- Time to completion should be < 2 minutes
- Count clicks/fields required vs minimum necessary
- User testing: Can non-technical PM create policy without documentation?

**Affects:** Notification policies page, escalation configuration

**Sources:**
- [Notification rules configuration complexity](https://www.datadoghq.com/blog/monitor-notification-rules/)
- [Smashing Magazine: Design guidelines for better notifications UX](https://www.smashingmagazine.com/2025/07/design-guidelines-better-notifications-ux/)

---

### Pitfall 4: Schedule Visualization Without Context (The "Who's On Call?" Problem)

**What goes wrong:**
Schedule page shows rotation calendar with names in time slots, but users can't answer basic questions: "Who's on call RIGHT NOW?", "When is my next shift?", "Who was on call when that incident fired?" Users have to mentally calculate shifts, time zones, and rotations. Critical question during incident: "Who do I escalate to?" requires navigating away from alert to schedule page, finding right team, reading calendar.

**Why it happens:**
Developers build schedule as a data management interface (create rotations, edit shifts) without considering primary use case: quickly identifying current on-call person. Calendar widget is optimized for editing, not reading.

**Prevention:**

1. **"On Call Now" widget everywhere:**
   - Shows current on-call person for user's teams
   - Prominent placement: dashboard home, alert detail page, policy page
   - Countdown to next rotation: "Sarah (3h 45m remaining)"
   - One-click actions: message on-call, see full schedule

2. **Timeline view for incidents:**
   - "Who was on-call when this alert fired?" with single click
   - Incident detail shows: "Escalated to platform team → Sarah was on-call"
   - Historical context: which shifts handled which incidents

3. **Personal schedule at-a-glance:**
   - "Your next shift: Platform team, Wed 9am-9am"
   - Week view: visual calendar showing user's on-call blocks
   - Export to personal calendar (iCal link)

4. **Team schedule with timezone awareness:**
   - Display in user's local timezone by default
   - Clear timezone indicator: "Showing times in PST (UTC-8)"
   - Hover to see shift time in rotation's configured timezone
   - No DST confusion: "Spring forward affects this rotation on March 10"

5. **Current context highlighting:**
   - Current time/day highlighted in calendar view
   - "You are currently on-call for: [teams]" banner
   - Visual distinction: past shifts (gray), current (green), future (white)

**Warning signs:**
- No quick answer to "who's on call now?"
- Users screenshot schedule and share in Slack during incidents
- Schedule only accessible from dedicated page (not contextual)
- Time displayed in UTC only (or inconsistent timezone handling)
- No indication of current time/shift in calendar view

**Detection:**
- Ask user: "Who's on call for platform team right now?"
- Count clicks and time to answer (should be 0 clicks, visible on dashboard)
- During simulated incident, ask: "Who should I escalate this to?"
- Check if answer is immediately visible from alert detail page

**Affects:** Schedules page, dashboard home, alert detail page, team management

**Sources:**
- [Incident.io: The ultimate guide to on-call schedules](https://incident.io/blog/the-ultimate-guide-to-on-call-schedules)
- [Atlassian: On-call schedules best practices](https://www.atlassian.com/incident-management/on-call/on-call-schedules)

---

### Pitfall 5: Overloaded Incident Timeline (The "Noise Drowns Signal" Problem)

**What goes wrong:**
Incident detail page shows timeline with every event: alert fired, notification sent to 5 users, SMS delivered, push notification delivered, email delivered, alert repeated, notification sent again (another 5 events), user viewed alert, etc. During 2-hour incident, timeline has 200+ entries. Critical events (acknowledgment, escalation, resolution) get buried. Users can't reconstruct "what actually happened."

**Why it happens:**
Developers log every system event to timeline without considering what users need to see. Backend emits granular events for debugging; UI displays them all without filtering or grouping. No hierarchy or progressive disclosure.

**Prevention:**

1. **Default filtered view:**
   - Show high-level events only: fired, acknowledged, escalated, resolved
   - Hide: individual notification deliveries, internal state changes, polling checks
   - Toggle: "Show detailed events" for debugging

2. **Grouped related events:**
   - "Notified 5 team members" (collapsed by default)
   - Expand to see: "Push to Sarah ✓, SMS to David ✓, Email to Tom ✓, ..."
   - Single timeline entry for notification batch, not 15 entries

3. **Event hierarchy:**
   - **Critical** (always visible): Alert fired, acknowledged, resolved, escalated
   - **Important** (visible by default): Notifications sent, policy matched, user viewed
   - **Debug** (hidden by default): Delivery confirmations, internal state changes

4. **User vs system events:**
   - Clearly distinguish: "Sarah acknowledged" (user action) vs "System escalated" (automated)
   - Visual distinction: user actions have avatar, system events have icon
   - Filter toggle: "Show only user actions"

5. **Timeline performance:**
   - Virtualize timeline for long incidents (don't render 500 DOM nodes)
   - Load events on-demand: initial view shows last 20, "load more" for history
   - Pagination or infinite scroll for incidents spanning hours/days

6. **Contextual details on demand:**
   - Event summary in timeline: "Notified 5 users"
   - Click for details modal: full delivery report, retry attempts, errors
   - Don't clutter main timeline with JSON payloads or API responses

**Warning signs:**
- Timeline has 50+ events for simple incident
- Users complain "I can't see what happened"
- No filtering or grouping controls
- Individual notification deliveries shown as separate events
- Timeline loads slowly (rendering 200+ DOM nodes)
- Equal visual weight for trivial and critical events

**Detection:**
- Create incident with multiple escalations and notifications
- Count visible timeline events (should be < 20 for typical incident)
- Ask user: "When was this incident acknowledged?"
- Measure scroll distance and time to find answer

**Affects:** Alert detail page, incident history

**Sources:**
- [Incident.io: Tell the full story with your incident timeline](https://incident.io/changelog/tell-the-full-story-with-your-incident-timeline)
- [Atlassian: Incident timelines and why they matter](https://www.atlassian.com/incident-management/postmortem/timelines)

---

### Pitfall 6: Form Validation Mistakes (The "Why Can't I Save?" Problem)

**What goes wrong:**
User fills out notification policy form with 10 fields, clicks "Save", form submits to backend, validation fails. Error toast: "Invalid policy configuration." No indication which field is wrong. User tries different values, submits again, fails again. After 5 attempts, user gives up or contacts support.

**Why it happens:**
Developers rely on backend validation without duplicating logic in frontend. Error responses are generic or don't map to specific fields. Form shows global error message without field-level feedback. Validation only runs on submit, not during input.

**Prevention:**

1. **Client-side validation (Zod + React Hook Form):**
   ```typescript
   const policySchema = z.object({
     name: z.string().min(1, "Policy name required").max(100),
     teamId: z.string().uuid("Select a team"),
     escalationTimeout: z.number().min(1).max(60, "Max 60 minutes"),
     suppressionRules: z.array(z.object({
       label: z.string(),
       value: z.string()
     })).max(10, "Maximum 10 suppression rules")
   });
   ```

2. **Validation timing:**
   - **During input:** Show format errors immediately (email, phone number)
   - **On blur:** Validate field when user leaves it (required fields, length limits)
   - **On submit:** Final validation before API call
   - **Never:** Validate on every keystroke (annoying for text fields)

3. **Error display:**
   - Field-level errors below input: "Email format invalid"
   - Error icon/color on field border (not color alone, accessibility)
   - Form-level summary at top: "3 errors prevent saving"
   - Focus first invalid field on submit attempt

4. **Backend error mapping:**
   ```typescript
   try {
     await createPolicy(data);
   } catch (error) {
     if (error.code === 'TEAM_NOT_FOUND') {
       form.setError('teamId', { message: 'Selected team no longer exists' });
     } else if (error.code === 'SCHEDULE_CONFLICT') {
       form.setError('scheduleId', { message: error.details });
     } else {
       toast.error('Failed to save policy');
     }
   }
   ```

5. **Loading states:**
   - Disable submit button during API call
   - Show spinner in button: "Saving..."
   - Prevent double-submission
   - Timeout after 10 seconds with error message

6. **Success feedback:**
   - Clear success message: "Policy created successfully"
   - Redirect to policy list or detail view
   - Don't just close modal silently

**Warning signs:**
- No client-side validation (submits to backend blindly)
- Generic error messages: "Invalid input" without specifying field
- Validation errors not displayed next to fields
- No loading state on submit button (users click multiple times)
- Form resets or loses data on error
- No focus management (user must hunt for error)

**Detection:**
- Fill form with intentionally invalid data (empty required, wrong format)
- Submit and verify clear field-level errors before API call
- Cause backend error (invalid team ID), verify error maps to specific field
- Check accessibility: errors announced to screen readers

**Affects:** All forms (teams, policies, schedules, integrations, preferences)

**Sources:**
- [Mastering form validation with shadcn/ui](https://www.newline.co/@eyalcohen/mastering-form-validation-with-shadcnui--5c482763)
- [shadcn/ui form validation patterns](https://ui.shadcn.com/docs/components/form)

---

### Pitfall 7: Slow Dashboard Loads Due to Over-Fetching (The "Spinner of Death" Problem)

**What goes wrong:**
Dashboard loads slowly (5+ seconds), showing spinners while fetching alerts, teams, schedules, policies, on-call status. Each component fetches independently, serially. Backend queries are unoptimized (fetching all org alerts, filtering client-side). During slow network conditions, dashboard is unusable.

**Why it happens:**
Developers use default tRPC/React Query patterns without optimization. Each page component makes separate API calls. No loading strategies (skeleton, Suspense, parallel fetching). Backend sends too much data (all alerts instead of paginated recent alerts).

**Prevention:**

1. **Parallel data fetching:**
   ```typescript
   // Bad: Serial fetching
   const alerts = useQuery(['alerts']);
   const teams = useQuery(['teams'], { enabled: !!alerts.data });

   // Good: Parallel fetching
   const [alerts, teams, schedules] = useQueries([
     { queryKey: ['alerts'], queryFn: fetchAlerts },
     { queryKey: ['teams'], queryFn: fetchTeams },
     { queryKey: ['schedules'], queryFn: fetchSchedules }
   ]);
   ```

2. **Pagination and limits:**
   - Alert list: fetch last 50 by default, infinite scroll for more
   - Policies: limit to 20 per page
   - Timeline: last 20 events, load more on demand
   - Never fetch all org data upfront

3. **Backend optimization:**
   - Add organization_id to WHERE clause (not filtered client-side)
   - Index on (org_id, created_at) for alert queries
   - Use SELECT only needed fields (not SELECT *)
   - Return count separately from data (avoid COUNT(*) on large tables)

4. **Loading strategies:**
   - **Skeleton UI:** Show layout immediately with loading placeholders
   - **React Suspense:** Stream page sections as data arrives
   - **Stale-while-revalidate:** Show cached data immediately, update in background
   - **Critical data first:** Load alert list before settings, integrations

5. **Performance budgets:**
   - Dashboard initial render: < 1 second (skeleton visible)
   - Alert list data loaded: < 2 seconds
   - Full page interactive: < 3 seconds
   - Monitor with Core Web Vitals (LCP, FID, CLS)

6. **Next.js App Router optimization:**
   ```typescript
   // Use server components for static data
   export default async function Page() {
     const teams = await fetchTeams(); // Server-side, no client loading
     return <TeamsTable teams={teams} />;
   }

   // Stream dynamic data with Suspense
   <Suspense fallback={<AlertsSkeleton />}>
     <AlertsList />
   </Suspense>
   ```

**Warning signs:**
- Dashboard takes > 3 seconds to show data
- Multiple sequential API calls visible in network tab
- Queries fetching thousands of records (not paginated)
- No loading skeletons (blank page then sudden content)
- Client-side filtering of large datasets
- No use of React Suspense or streaming

**Detection:**
- Measure Lighthouse performance score (should be > 90)
- Network throttle to "Fast 3G" and test dashboard load
- Count API calls on dashboard load (should be < 5 for initial view)
- Check backend query times (should be < 200ms per query)

**Affects:** Dashboard home, alert list, all pages with data fetching

**Sources:**
- [Next.js performance mistakes](https://medium.com/full-stack-forge/7-common-performance-mistakes-in-next-js-and-how-to-fix-them-edd355e2f9a9)
- [Next.js: Static and dynamic rendering](https://nextjs.org/learn/dashboard-app/static-and-dynamic-rendering)

---

### Pitfall 8: Poor Mobile Experience (The "Can't Acknowledge on Phone" Problem)

**What goes wrong:**
User gets paged at 2am, opens dashboard on phone. Text is tiny, buttons overlap, forms require horizontal scrolling. "Acknowledge" button is 20px wide and hard to tap. Schedule calendar doesn't fit on screen. User gives up and waits until they're at computer, delaying incident response by 30+ minutes.

**Why it happens:**
Developers build desktop-first UI and assume responsive CSS handles mobile. No mobile testing during development. Touch targets too small (< 44px). Complex layouts don't reflow properly. No consideration for "respond to incident from phone" use case.

**Prevention:**

1. **Mobile-first critical actions:**
   - Acknowledge/resolve buttons: 44px minimum height, full-width on mobile
   - Large touch targets: "Acknowledge" should be easy to tap without zoom
   - Swipe gestures: swipe alert card to reveal acknowledge action
   - Sticky action bar: keep buttons visible while scrolling alert details

2. **Responsive layout patterns:**
   ```typescript
   // Desktop: side-by-side alert list and detail
   // Mobile: single column, tap to expand detail

   <div className="grid grid-cols-1 lg:grid-cols-2">
     <AlertList />
     <AlertDetail /> {/* Hidden on mobile, shown as modal on tap */}
   </div>
   ```

3. **Simplified mobile views:**
   - Show fewer columns in tables (hide non-critical fields)
   - Accordion instead of tabs for configuration sections
   - Bottom sheet instead of sidebar for navigation
   - Progressive disclosure: show summary, tap for details

4. **Mobile-optimized forms:**
   - Stack fields vertically (no side-by-side on mobile)
   - Larger input fields (minimum 44px height)
   - Appropriate keyboard types (tel, email, number)
   - Avoid select dropdowns with 50+ options (use searchable select)

5. **PWA considerations:**
   - Works offline: show cached alerts, queue actions
   - Quick actions from push notification (acknowledge without opening app)
   - Home screen icon and splash screen
   - No zoom required: font-size minimum 16px for body text

6. **Testing protocol:**
   - Test on real devices (iPhone SE, Android mid-range), not just DevTools
   - Lighthouse mobile audit score > 90
   - All critical paths work with touch (no hover-only interactions)
   - Test with large text (accessibility settings)

**Warning signs:**
- No mobile-specific styles (relies only on responsive grid)
- Small touch targets (< 44px buttons)
- Horizontal scrolling required on mobile
- Text too small (< 16px body text)
- Hover-dependent UI (hover to reveal actions)
- No testing on actual mobile devices

**Detection:**
- Load dashboard on iPhone SE (smallest common device)
- Attempt to acknowledge alert using only touch
- Measure touch target sizes with Chrome DevTools
- Check text readability without zoom
- Test with one hand (can you reach buttons with thumb?)

**Affects:** All pages, especially alert list and detail

**Sources:**
- [Common mistakes in React admin dashboards](https://dev.to/vaibhavg/common-mistakes-in-react-admin-dashboards-and-how-to-avoid-them-1i70)
- [Mobile dashboard UX patterns](https://www.shadcn.com/docs/components/form)

---

## Moderate Pitfalls

### Pitfall 9: No Bulk Operations (The "20 Clicks for 20 Alerts" Problem)

**What goes wrong:**
Major outage creates 20 related alerts. After incident resolved, user must acknowledge each alert individually: click alert → click acknowledge → confirm → close detail → repeat 19 more times. Takes 5+ minutes of tedious clicking. User frustration grows.

**Prevention:**
- Checkbox selection on alert list
- "Acknowledge selected" and "Resolve selected" bulk actions
- "Select all firing alerts from [service]" filter + bulk action
- Confirmation dialog showing count: "Acknowledge 12 alerts?"
- Bulk actions respect permissions (can only ack alerts user has access to)

**Affects:** Alert management page

---

### Pitfall 10: Confusing Acknowledgment vs Resolution (The "What's the Difference?" Problem)

**What goes wrong:**
User sees "Acknowledge" and "Resolve" buttons with no clear explanation. Clicks "Resolve" thinking "I've acknowledged this," but "Resolve" actually closes the incident and stops escalation. Alert re-fires 5 minutes later because underlying issue wasn't fixed. User confused why same alert keeps coming back.

**Prevention:**
- Clear button labels with context: "Acknowledge (I'm working on it)" vs "Resolve (Issue is fixed)"
- Confirmation dialog explaining impact: "Resolving will stop all escalations for this alert"
- Visual state indicators: Acknowledged = yellow, Resolved = green
- Help text or tooltips explaining difference
- Undo button: "Marked as resolved by mistake? Click to re-open"

**Affects:** Alert detail page, alert list actions

---

### Pitfall 11: Hidden Critical Information (The "Buried in Tabs" Problem)

**What goes wrong:**
Alert detail has tabs: Details, Timeline, Notifications, Labels, History. Critical information scattered across tabs: root cause in Details, but assignee in Timeline, and delivery status in Notifications. User must click through all tabs to understand situation. During incident, every second counts.

**Prevention:**
- One-page view with progressive disclosure (accordions, not tabs)
- Critical info always visible: severity, status, assignee, time
- "At-a-glance" summary card: who's handling it, current state, last action
- Tabs only for truly optional information (historical data, audit logs)
- Smart defaults: show notifications tab automatically if delivery failed

**Affects:** Alert detail page, policy detail page

---

### Pitfall 12: No "Who Else is Looking?" Indicator (The "Duplicate Effort" Problem)

**What goes wrong:**
Three engineers all receive same critical alert. All three open alert detail page simultaneously. All three start investigating. No one knows others are also working on it. After 10 minutes, they realize they've duplicated effort. Or worse: all three assume someone else is handling it, so no one actually does.

**Prevention:**
- "Currently viewing: Sarah, Tom" indicator on alert detail
- Real-time presence: avatars of users viewing page
- Automatic notification: "Tom acknowledged this alert while you were viewing"
- Lock mechanism: First person to start work "claims" alert with 15-minute auto-timeout
- Visual indicator: "Sarah is typing a note" (like Slack)

**Affects:** Alert detail page

---

### Pitfall 13: Integration Configuration Without Testing (The "Did I Set It Up Right?" Problem)

**What goes wrong:**
User configures Grafana webhook integration: enters URL, selects alert format, clicks "Save." Success message appears. User assumes it works. Weeks later, production alert fires but doesn't reach users. Investigation reveals webhook was misconfigured. No way to test configuration until real alert fires.

**Prevention:**
- "Send test alert" button on integration setup page
- Test sends sample payload, shows delivery result in UI
- Validation before save: verify webhook URL is reachable
- Recent alerts section: "Last 5 alerts received from this integration"
- Health check indicator: "Last received 2 hours ago" with warning if > 24 hours
- Troubleshooting guide: "Not receiving alerts? Check these common issues..."

**Affects:** Integrations page, webhook configuration

---

### Pitfall 14: Date/Time Without Timezone Context (The "When Did This Happen?" Problem)

**What goes wrong:**
Alert shows timestamp "9:45 AM" without timezone. User in California sees "9:45 AM" and assumes Pacific time. Actual alert fired at 9:45 AM UTC (1:45 AM Pacific). User misinterprets urgency and timing. Schedule rotations show "9 AM - 9 AM" but user doesn't know which timezone.

**Prevention:**
- Always show timezone: "9:45 AM PST" or "9:45 AM (UTC-8)"
- Relative time for recent events: "5 minutes ago" with absolute time on hover
- User preference: display times in "My timezone" or "Org default timezone"
- Schedule configuration clearly shows: "Rotation starts at 9 AM America/Los_Angeles"
- DST warning: "Daylight saving time begins March 10 (rotation times affected)"

**Affects:** All pages with timestamps, especially schedules and alert timeline

---

### Pitfall 15: No Empty States (The "Is It Broken?" Problem)

**What goes wrong:**
New user logs in to fresh account. Dashboard shows empty white page with no alerts, no teams, no schedules. User wonders: "Is this broken? Did it load correctly? What do I do now?" No guidance on next steps.

**Prevention:**
- Illustrated empty states: "No alerts yet - that's good!"
- Call-to-action: "Get started by creating your first team"
- Setup checklist: "1. Create team ✓, 2. Add members, 3. Configure integration"
- Sample data toggle: "Preview with example alerts"
- Contextual help: "Alerts will appear here once you've configured an integration"

**Affects:** All list views (alerts, teams, schedules, policies)

---

## Technical Implementation Pitfalls

### Pitfall 16: tRPC Optimistic Update Race Conditions (The "Flickering UI" Problem)

**What goes wrong:**
User acknowledges alert. Optimistic update shows it as acknowledged immediately. Background refetch happens 1 second later, briefly shows it as "firing" again, then updates to "acknowledged." UI flickers. User clicks acknowledge again thinking first attempt failed.

**Why it happens:**
React Query refetch overwrites optimistic data before mutation completes. Query invalidation triggers refetch that fetches stale data from backend. Multiple mutation attempts stack optimistic updates incorrectly.

**Prevention:**
```typescript
const acknowledgeMutation = trpc.alerts.acknowledge.useMutation({
  onMutate: async (alertId) => {
    // Cancel any outgoing refetches
    await utils.alerts.list.cancel();

    // Snapshot current data
    const previousAlerts = utils.alerts.list.getData();

    // Optimistically update
    utils.alerts.list.setData(undefined, (old) =>
      old?.map(alert =>
        alert.id === alertId
          ? { ...alert, status: 'acknowledged' }
          : alert
      )
    );

    return { previousAlerts };
  },
  onError: (err, variables, context) => {
    // Rollback on error
    utils.alerts.list.setData(undefined, context.previousAlerts);
  },
  onSettled: () => {
    // Refetch after mutation completes (gets authoritative data)
    utils.alerts.list.invalidate();
  }
});
```

**Warning signs:**
- UI flickers between states during mutations
- Optimistic update replaced by stale data before mutation completes
- Multiple clicks on same action create duplicate mutations
- No cancellation of in-flight queries during mutations

**Affects:** All pages with mutations (acknowledge, resolve, create, update, delete)

**Sources:**
- [tRPC optimistic updates discussion](https://discord-questions.trpc.io/m/1175685996369682542)
- [React Query optimistic updates guide](https://tanstack.com/query/v4/docs/react/guides/optimistic-updates)

---

### Pitfall 17: Missing Error Boundaries (The "White Screen of Death" Problem)

**What goes wrong:**
JavaScript error occurs in alert list component (null reference, undefined property). Entire dashboard crashes to blank white screen. No error message, no recovery option. User must refresh page (losing form state) or contact support.

**Prevention:**
```typescript
// Component-level error boundary
<ErrorBoundary
  fallback={<AlertListError />}
  onError={(error) => logError(error)}
>
  <AlertList />
</ErrorBoundary>

// Page-level error boundary (Next.js App Router)
// app/alerts/error.tsx
'use client';
export default function Error({ error, reset }) {
  return (
    <div>
      <h2>Failed to load alerts</h2>
      <p>{error.message}</p>
      <button onClick={reset}>Try again</button>
    </div>
  );
}
```

**Warning signs:**
- No error boundaries anywhere in component tree
- Errors in one component crash entire page
- No user-facing error messages for JS errors
- No error reporting to logging service

**Affects:** All pages

---

### Pitfall 18: Unhandled Loading States (The "Infinite Spinner" Problem)

**What goes wrong:**
Query fails (network error, API timeout, permission denied). Loading spinner never disappears. No error message shown. User waits indefinitely, then refreshes page.

**Prevention:**
```typescript
const { data, isLoading, isError, error } = trpc.alerts.list.useQuery();

if (isLoading) return <AlertsSkeleton />;
if (isError) return (
  <Alert variant="destructive">
    <AlertTitle>Failed to load alerts</AlertTitle>
    <AlertDescription>{error.message}</AlertDescription>
    <Button onClick={() => refetch()}>Retry</Button>
  </Alert>
);
if (!data || data.length === 0) return <EmptyState />;

return <AlertList alerts={data} />;
```

**Warning signs:**
- Only handling isLoading, not isError
- No timeout on loading states
- Generic "Loading..." without context
- No retry mechanism for failed queries
- Loading states block entire page (not component-level)

**Affects:** All pages with data fetching

---

## UX Anti-Patterns

### Anti-Pattern 1: "One Dashboard to Rule Them All"

**Mistake:** Single dashboard showing all data for all teams. Executive, engineer, and on-call responder see same view.

**Why bad:** Information overload. Irrelevant data for each role. Slow to load everything.

**Instead:** Role-based views:
- On-call responder: only my alerts, my teams, current incidents
- Team lead: team's alerts, team schedules, notification policies
- Admin: org-wide stats, integration health, billing

---

### Anti-Pattern 2: Auto-Refresh Without Warning

**Mistake:** Dashboard auto-refreshes every 30 seconds, resetting scroll position and losing form input.

**Why bad:** User reading alert details gets kicked back to top. User typing note loses content.

**Instead:**
- Update data in background without DOM reset
- Preserve scroll position during updates
- Don't refresh if user is actively editing (typing, form open)
- Toast notification: "5 new alerts" with click to update

---

### Anti-Pattern 3: Hiding Critical Actions Behind Modals

**Mistake:** To acknowledge alert, user must click "Actions" → "Acknowledge" → modal opens → confirm → modal closes.

**Why bad:** Extra clicks during incident response. Modal requires focus shift. Slow on mobile.

**Instead:**
- Primary action visible: large "Acknowledge" button on alert card
- Confirmation inline: "Are you sure? Yes | Cancel"
- Keyboard shortcut: "A" to acknowledge selected alert
- Swipe gesture on mobile

---

### Anti-Pattern 4: "Settings" Kitchen Sink

**Mistake:** All configuration in single "Settings" page with 20+ fields in long form.

**Why bad:** Overwhelming. Hard to find specific setting. Single save button for unrelated fields.

**Instead:**
- Separate pages: Team settings, Notification preferences, Integration config
- Contextual settings: alert settings on alert page, schedule settings on schedule page
- Progressive disclosure: basic settings upfront, advanced settings collapsed
- Section-specific save buttons

---

### Anti-Pattern 5: No Confirmation for Destructive Actions

**Mistake:** "Delete team" button directly deletes without confirmation.

**Why bad:** Accidental clicks cause data loss. No undo for destructive actions.

**Instead:**
- Confirmation dialog: "Delete 'Platform Team'? This will remove X alerts and Y schedules."
- Type to confirm for critical actions: "Type PLATFORM to confirm deletion"
- Undo toast: "Team deleted. Undo (10 seconds remaining)"
- Soft delete: move to trash, permanent deletion after 30 days

---

## Testing Checklist

### Functional Testing
- [ ] Alert list filters correctly by status, severity, team
- [ ] Acknowledge action immediately reflects in UI (optimistic update)
- [ ] Real-time updates show changes made by other users within 5 seconds
- [ ] Bulk operations work for 20+ selected items
- [ ] Form validation shows field-level errors before submission
- [ ] Integration test button sends sample alert and shows result
- [ ] Schedule visualization shows current on-call person prominently
- [ ] Timeline events grouped logically (not 100+ separate entries)

### Performance Testing
- [ ] Dashboard loads in < 3 seconds on Fast 3G connection
- [ ] Alert list with 100+ items remains responsive (virtualization)
- [ ] Parallel data fetching (not serial)
- [ ] No client-side filtering of large datasets
- [ ] Skeleton loading states visible within 1 second
- [ ] No memory leaks from polling queries (proper cleanup)

### Mobile Testing
- [ ] All touch targets minimum 44px height
- [ ] No horizontal scrolling on iPhone SE (375px width)
- [ ] Forms work without zoom (16px minimum font size)
- [ ] Critical actions (acknowledge) easily accessible on mobile
- [ ] Responsive layout adapts to portrait/landscape
- [ ] Works as PWA with offline support

### Accessibility Testing
- [ ] Keyboard navigation works for all actions
- [ ] Form errors announced to screen readers
- [ ] Color not sole indicator of status (icons + text)
- [ ] Focus visible on all interactive elements
- [ ] Alt text on all images and icons
- [ ] Heading hierarchy correct (h1 → h2 → h3)

### Error Handling Testing
- [ ] Error boundaries catch component errors (no white screen)
- [ ] Network errors show retry option
- [ ] Loading states timeout after 30 seconds with error
- [ ] Backend validation errors map to specific form fields
- [ ] Optimistic updates rollback on error

---

## Sources

### UX Research
- [Alert fatigue and dashboard overload: why cybersecurity needs better UX](https://medium.com/design-bootcamp/alert-fatigue-and-dashboard-overload-why-cybersecurity-needs-better-ux-1f3bd32ad81c) - January 2026
- [Top 10 dashboard design mistakes and what to do about them](https://www.domo.com/learn/article/top-10-dashboard-design-mistakes-and-what-to-do-about-them)
- [Common mistakes in React admin dashboards](https://dev.to/vaibhavg/common-mistakes-in-react-admin-dashboards-and-how-to-avoid-them-1i70)

### IRM Platform Research
- [OpsGenie user: so difficult to manage PagerDuty UI](https://community.pagerduty.com/ask-a-product-question-2/opsgenie-user-so-difficult-to-manage-pagerduty-escalation-policy-etc-741)
- [PagerDuty vs Opsgenie comparison](https://spike.sh/blog/opsgenie-vs-pagerduty-which-incident-management-tool-should-you-choose-in-2025/)
- [incident.io: UI refresh for enhanced user experience](https://incident.io/changelog/ui-refresh-new-design-and-enhanced-user-experience)

### On-Call Scheduling UX
- [Top 5 challenges of on-call scheduling](https://medium.com/@squadcast/top-5-challenges-of-on-call-scheduling-for-incident-response-teams-495df6f7bb5a)
- [Top five pitfalls of on-call scheduling](https://www.squadcast.com/blog/top-five-pitfalls-of-on-call-scheduling)
- [Atlassian: A better approach to on-call scheduling](https://www.atlassian.com/incident-management/on-call/on-call-schedules)
- [incident.io: The ultimate guide to on-call schedules](https://incident.io/blog/the-ultimate-guide-to-on-call-schedules)

### Notification Configuration UX
- [Datadog: Route alerts with monitor notification rules](https://www.datadoghq.com/blog/monitor-notification-rules/)
- [Smashing Magazine: Design guidelines for better notifications UX](https://www.smashingmagazine.com/2025/07/design-guidelines-better-notifications-ux/)
- [Notification system design architecture](https://www.magicbell.com/blog/notification-system-design)

### Incident Timeline UX
- [incident.io: Tell the full story with incident timeline](https://incident.io/changelog/tell-the-full-story-with-your-incident-timeline)
- [Atlassian: Incident timelines and why they matter](https://www.atlassian.com/incident-management/postmortem/timelines)
- [Squadcast: Incident activity timeline](https://support.squadcast.com/incidents-page/incident-activity-timeline)

### Performance and Technical
- [7 common performance mistakes in Next.js](https://medium.com/full-stack-forge/7-common-performance-mistakes-in-next-js-and-how-to-fix-them-edd355e2f9a9)
- [Next.js: Static and dynamic rendering](https://nextjs.org/learn/dashboard-app/static-and-dynamic-rendering)
- [Next.js SaaS dashboard development best practices](https://www.ksolves.com/blog/next-js/best-practices-for-saas-dashboards)
- [Next.js Server Components experience](https://medium.com/lets-code-future/next-js-server-components-broke-our-app-twice-worth-it-e511335eed22) - January 2026

### Form Validation
- [Mastering form validation with shadcn/ui](https://www.newline.co/@eyalcohen/mastering-form-validation-with-shadcnui--5c482763)
- [Form validation with shadcn/ui practical guide](https://www.newline.co/@eyalcohen/form-validation-with-shadcnui-a-practical-guide--02ebcb9d)
- [shadcn/ui form documentation](https://ui.shadcn.com/docs/components/form)
- [React Hook Form with shadcn/ui](https://ui.shadcn.com/docs/forms/react-hook-form)

### State Management
- [tRPC optimistic updates discussion](https://discord-questions.trpc.io/m/1175685996369682542)
- [React Query optimistic updates guide](https://tanstack.com/query/v4/docs/react/guides/optimistic-updates)
- [tRPC optimistic updates with React Query v5](https://discord-questions.trpc.io/m/1371892793454235840)

---

*Frontend UI/UX pitfalls research for NIR-IRM v1.1 milestone*
*Researched: 2026-01-30*
*Confidence: MEDIUM-HIGH (web search verified, some LOW confidence items flagged)*
