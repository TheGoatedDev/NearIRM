# Feature Landscape: IRM Dashboard UI

**Domain:** Incident Response Management (IRM) / On-Call Alerting - Frontend UI
**Researched:** 2026-01-30
**Overall Confidence:** HIGH

## Executive Summary

IRM dashboards in 2026 follow established patterns from industry leaders (PagerDuty, Grafana OnCall, Opsgenie, Better Stack). Users expect familiar interfaces with:
- Timeline-based incident views with automatic chronological tracking
- Calendar-based schedule management with visual rotation displays
- Rule builder UIs for alert routing and escalation policies
- Real-time status indicators across all alerts
- Mobile-responsive designs for on-call responders
- Slack/Teams integration as primary collaboration layer

Key trend: Modern IRM tools are moving toward **developer-friendly simplicity** over enterprise complexity, with emphasis on reducing cognitive load during high-stress incidents.

---

## Table Stakes Features

Features users expect from any IRM dashboard. Missing these = product feels incomplete.

### 1. Alert List View

**What users expect:**
- List/table view of all alerts with sortable columns
- Status filters: Open, Acknowledged, Closed/Resolved (or Active/Recovered)
- Priority/severity filters with visual indicators (P1/Critical through P5/Low)
- Search across alert content (title, description, source)
- Timestamp display (created, acknowledged, resolved times)
- Assignee/responder column
- Source/integration column

**Complexity:** Low
**References:**
- [Opsgenie alert list](https://support.atlassian.com/opsgenie/docs/navigate-the-alerts-list/) shows All/Open/Closed/Unack'ed filters as standard
- [Oracle alert list](https://docs.oracle.com/en/cloud/saas/planning-budgeting-cloud/pfusu/cm_alerts_status.html) displays status, priority, end date, alert type columns
- [Google Security Operations](https://docs.cloud.google.com/chronicle/docs/investigation/alerts-iocs) filters by severity, priority, risk score

**Notes:**
- Default view should be "Open" (showing both new and acknowledged but not closed)
- Real-time updates without page refresh expected
- Row click should open alert detail view

---

### 2. Alert Detail / Incident Timeline

**What users expect:**
- Single source of truth for incident lifecycle
- Automatic chronological timeline of all events:
  - Alert created
  - Notifications sent (to whom, via what channel, delivery status)
  - Acknowledged by (user, timestamp)
  - Escalations triggered
  - Notes/comments added
  - Status changes
  - Resolved by (user, timestamp, resolution time)
- Ability to add manual notes/comments with @mentions
- Attachment support (screenshots, logs)
- Alert payload/metadata display
- Quick action buttons (Acknowledge, Resolve, Reassign, Escalate)

**Complexity:** Medium
**References:**
- [Grafana IRM incident timeline](https://grafana.com/docs/grafana-cloud/alerting-and-irm/irm/use/incident-management/incident-timeline/) provides chronological record of all activities, observations, and decisions
- [Better Stack incident dashboard](https://betterstack.com/incident-management) uses timeline-based collaboration with @mentions similar to Slack
- [Atlassian incident timeline](https://www.atlassian.com/incident-management/postmortem/timelines) emphasizes timeline as foundation for post-incident review

**Notes:**
- Timeline should auto-populate from system events
- Manual entries should be clearly distinguished from system events
- Mobile app should show same timeline (see Grafana IRM mobile features)
- Timeline feeds directly into post-mortem generation

---

### 3. Bulk Actions on Alerts

**What users expect:**
- Multi-select checkboxes on alert list
- Bulk acknowledge (stop phone from ringing when 10 alerts fire simultaneously)
- Bulk resolve
- Bulk reassign
- Clear visual feedback on what's selected
- Confirmation modals for destructive actions

**Complexity:** Low
**References:**
- [Better Stack](https://betterstack.com/incident-management): "When 10 incidents are created at the same time, you can acknowledge them all with a single click"
- [Bulk action UX guide (2025)](https://www.eleken.co/blog-posts/bulk-actions-ux): "Bulk actions let a user pick multiple items and apply the same change to all of them in one go"
- [Kadoa bulk workflow operations (2026)](https://www.kadoa.com/changelog/2026-bulk-operations): Run, pause, tag, delete, and approve in bulk

**Notes:**
- Safety is critical: use confirmation modals for destructive actions
- Show count of selected items prominently
- Allow select all / deselect all
- Clear feedback when operation completes

---

### 4. On-Call Schedule Calendar View

**What users expect:**
- Visual calendar display (day/week/month views)
- Color-coded rotations/layers
- Current on-call person clearly highlighted
- Upcoming shifts visible at a glance
- Click to see rotation details
- Time zone awareness and display

**Complexity:** Medium
**References:**
- [Grafana Cloud IRM schedules](https://grafana.com/docs/grafana-cloud/alerting-and-irm/irm/manage/on-call-schedules/create-schedules/) use rotations to define patterns that generate shifts
- [Calendar UI patterns (2026)](https://www.eleken.co/blog-posts/calendar-ui): Modern SaaS calendars feature drag-and-drop, multi-view layouts, color-coded event markers
- [SaaS calendar designs (2026)](https://www.saasframe.io/categories/calendar): Clean vertical lists with subtle gradients to mark current dates

**Notes:**
- Mobile view should show simplified day/week view
- "Who's on call now?" should be one click from anywhere
- Schedule should be read-only view (editing is separate workflow)
- Integration with Google Calendar for personal sync is expected

---

### 5. Schedule Overrides & Shift Swaps

**What users expect:**
- Simple workflow to create one-time override (vacation, appointment)
- Override appears immediately in calendar with visual distinction (different color, pattern, or priority indicator)
- Shift swap request workflow (requester → approver → automatic calendar update)
- Google Calendar integration for automatic sync
- List view of pending/approved overrides

**Complexity:** Medium
**References:**
- [Grafana Cloud overrides](https://grafana.com/docs/grafana-cloud/alerting-and-irm/irm/manage/on-call-schedules/shift-swaps-overrides/add-overrides/): Overrides appear immediately with priority indicators
- [Grafana Cloud Google Calendar integration](https://grafana.com/docs/grafana-cloud/alerting-and-irm/irm/manage/on-call-schedules/import-schedules/): Automated shift swap requests, automatic updates for changes

**Notes:**
- Overrides should take priority over base schedule
- Visual indicators must make it obvious someone is covering
- Shift swap approval could be automatic (person B confirms) or require manager approval (configurable)
- Failed to find detailed shift swap UI patterns; may need design exploration

---

### 6. Escalation Policy Configuration

**What users expect:**
- Visual representation of escalation steps (Step 1 → Step 2 → Step 3)
- Configure who gets notified at each step
- Configure wait time between steps
- Support for "notify everyone" or "round-robin" at each step
- Preview/test escalation flow
- Ability to reorder steps (drag-and-drop)

**Complexity:** Medium
**References:**
- [Rootly escalation policies](https://docs.rootly.com/on-call/escalation-policies): Steps define who to notify first, next, last; each step has configurable wait time
- [GoAlert escalation policies](https://goalert.me/docs/goalert-features/escalation-policies/): Ensure alerts reach a human, escalate predictably, never fall through cracks
- [OpsRamp escalation policy creation](https://docs.opsramp.com/solutions/alerting/alert-escalation/creating-alert-escalation-policy/): Configure steps with timeouts and notification targets

**Notes:**
- Visual flowchart representation helps users understand escalation path
- Test/preview mode should simulate an alert going through the policy
- Common pattern: Step 1 = primary on-call, Step 2 = backup, Step 3 = manager
- If no one acknowledges by final step, some systems page entire team

---

### 7. Alert Routing Rules / Matching Conditions

**What users expect:**
- Rule builder UI with condition rows
- Conditions based on: alert source, severity/priority, tags, content (regex or contains)
- AND/OR logic between conditions
- Priority-based rule ordering (rules evaluated top-to-bottom)
- Route to: escalation policy, schedule, specific user, or "no one" (suppress)
- Drag-to-reorder rules
- Test/preview mode to see which rule an alert would match

**Complexity:** Medium-High
**References:**
- [UI Patterns: Rule Builder](https://ui-patterns.com/patterns/rule-builder): Each rule represented by separate line/box, dynamic form controls vary by rule type, AND/OR logic selection
- [Squadcast alert routing](https://support.squadcast.com/services/alert-routing): Route based on source, content, time; evaluated in order shown in UI
- [LogicMonitor alert rules](https://www.logicmonitor.com/support/alert-rules): Incoming alert filtered through rules in priority order until match, then processing stops
- [Zenduty conditional routing](https://zenduty.com/product/custom-alert-routing/): Precision alert routing with conditions and time intervals

**Notes:**
- Rule builder is one of the more complex UIs in IRM tools
- Users need clear feedback on which rule matched (visible in alert detail)
- Common mistake: rules out of order causing unexpected routing
- "Test with sample alert" feature is highly valued for debugging

---

### 8. Team Management

**What users expect:**
- List of team members with roles
- Add member: email input → search/invite → assign role
- Remove member: click "..." menu → Delete → confirm modal
- Role/permission assignment (Admin, Manager, Responder, Observer)
- Quick actions for bulk operations (add multiple members)
- Filter/search team member list

**Complexity:** Low
**References:**
- [Cloud66 team management UI](https://blog.cloud66.com/ui-changes-for-the-team-management-features): Dedicated "Collaboration" section, "manage team" button at top of dashboard
- [UXPin teams management](https://www.uxpin.com/studio/user-guide/teams/): Add members, manage permissions/roles, delete members
- [Microsoft User Management](https://learn.microsoft.com/en-us/entra/permissions-management/ui-user-management): List of users with access levels, actions column with "..." button

**Notes:**
- Standard CRUD pattern, low risk
- Permission levels should map to what users can do (view-only vs edit schedules vs admin)
- Removing team members should handle their on-call shifts (reassign or leave gap with warning)

---

### 9. Notification Preferences per User

**What users expect:**
- Configure notification channels per user (Email, SMS, Phone, Slack, Teams, Push)
- Configure preferences per escalation tier/step:
  - Tier 1 (first notification): Email + Slack
  - Tier 2 (after timeout): Email + SMS + Phone
  - Tier 3 (after another timeout): All channels
- Enable/disable channels globally or per-tier
- Quiet hours / Do Not Disturb settings
- Test notification buttons (send test SMS, test phone call)

**Complexity:** Medium
**References:**
- [Knock preferences UI](https://docs.knock.app/in-app-ui/react/preferences): Flexible preference centers with category, channel, and frequency granularity
- [SuprSend notification infrastructure](https://www.suprsend.com/): Preference management across email, SMS, Slack, push, inbox
- [Android notification channels](https://developer.android.com/develop/ui/views/notifications/channels): Users can modify channel preferences including vibration, alert sound, importance level

**Notes:**
- This is highly personal; users need fine-grained control
- Common pattern: defaults set at org level, users can override
- "Test" functionality is critical for confidence in notification delivery
- Mobile app should allow editing preferences

---

### 10. Notification Delivery Tracking

**What users expect:**
- For each notification sent, show:
  - Timestamp sent
  - Channel used (Email, SMS, Phone, Slack, etc.)
  - Delivery status: Sent, Delivered, Read, Failed
  - Failure reason if applicable
- Visible in alert timeline
- Retry mechanism for failed notifications

**Complexity:** Medium
**References:**
- [Catapush delivery status tracking](https://www.catapush.com/features/delivery-status-tracking): Real-time tracking with timestamps for each message status
- [PubNub read receipts pattern](https://www.pubnub.com/blog/read-receipts-pattern-for-realtime-chat-apps/): Recipient publishes message back to sender confirming receipt
- [OneSignal confirmed delivery](https://documentation.onesignal.com/docs/en/confirmed-delivery): Delivery receipt reports with timestamps and status updates

**Notes:**
- Critical for debugging "I never got the alert" claims
- Email read receipts are unreliable (depends on client support)
- SMS delivery tracking is more reliable but not universal
- Phone call tracking should show call answered/not answered
- Slack/Teams delivery is usually reliable via API callbacks

---

### 11. Integration Configuration (Webhooks, Grafana, etc.)

**What users expect:**
- List of available integrations (Grafana, Prometheus, generic webhook)
- For each integration:
  - Generate webhook URL (with copy button)
  - Show authentication method (secret token, signature verification)
  - Allow testing (send test alert, see if it parses correctly)
  - Show recent alerts received from this integration
- Generic webhook should parse common formats automatically
- Provide curl examples for testing

**Complexity:** Medium
**References:**
- [Webhook.site](https://webhook.site): Instant unique URL for testing, inspect payloads, visual workflow editor
- [TypedWebhook.tools](https://typedwebhook.tools/): Generate URL to test webhooks, inspect payloads and headers
- [UiPath webhook connector](https://docs.uipath.com/integration-service/automation-cloud/latest/user-guide/uipath-http-webhook-using-the-webhook-connector): Name, description, payload URL, authentication header type, secret value, SSL options
- [Stripe webhook validation](https://docs.stripe.com/webhooks): Challenge-response mechanism for URL validation

**Notes:**
- "Test" button is critical (sends sample webhook to verify it works)
- Show recent alerts from each integration for debugging
- Webhook signature validation is important for security but adds complexity
- Generic webhook should handle Grafana, Prometheus, Alertmanager formats out-of-box

---

### 12. Mobile-Responsive Design

**What users expect:**
- Mobile app OR fully responsive web UI
- Key mobile views:
  - List of current active alerts (with quick acknowledge button)
  - Alert detail with timeline
  - "Who's on call now" view
  - Notification preferences
- Push notifications to mobile device
- One-tap acknowledge from push notification
- Works offline (at least for viewing recent alerts)

**Complexity:** High (mobile app) or Medium (responsive web)
**References:**
- [Grafana IRM mobile app (2025-04)](https://grafana.com/whats-new/2025-04-28-incident-timeline-and-attachments-in-irm-mobile-app/): Timeline tab, Overview tab, Attachments tab on mobile
- [Toptal mobile dashboard UI](https://www.toptal.com/designers/dashboard-design/mobile-dashboard-ui): Visual prioritization, progressive disclosure, bottom navigation bars
- [Dashboard design principles 2026](https://www.designrush.com/agency/ui-ux-design/dashboard/trends/dashboard-design-principles): Responsive layouts that work on any screen, real-time data visualization

**Notes:**
- On-call responders often respond from mobile
- Most critical features: acknowledge alert, view alert details, see who's on call
- Nice-to-have: schedule management, policy editing (usually done from desktop)
- Better Stack, PagerDuty, Opsgenie all have dedicated mobile apps; users expect this

---

## Differentiators

Features that set products apart. Not expected by default, but highly valued when present.

### 1. AI-Powered Alert Summarization

**What:**
- AI analyzes alert timeline and generates summary
- Automatic draft of post-mortem from incident timeline
- AI-powered suggestions for root cause based on alert content
- LLM analysis of troubleshooting data (MTR, trace route, SSL certs)

**Value Proposition:** Reduces time to understand complex incidents, automates post-mortem writing
**Complexity:** High
**References:**
- [Better Stack AI features](https://betterstack.com/incident-management): "Analyze MTR, trace route, SSL certificates with LLMs with a single click"
- [Better Stack post-mortem generation](https://betterstack.com/incident-management): "Leverages channel history and incident timeline to draft post-mortem for you"

**Notes:**
- Emerging feature in 2026; not yet table stakes
- User trust in AI varies; should be "AI suggests, human confirms"
- Opportunity to differentiate with quality of AI analysis

---

### 2. Alert Grouping / De-duplication

**What:**
- Automatically group related alerts into single incident
- Aggregate alerts by: source, time window, content similarity
- Reduce "alert storm" from 100 atomic alerts to 1 grouped incident
- Show count of grouped alerts within incident

**Value Proposition:** Reduces alert fatigue, prevents notification spam, surfaces signal vs noise
**Complexity:** High
**References:**
- [Cybersecurity alert fatigue (2026)](https://medium.com/design-bootcamp/alert-fatigue-and-dashboard-overload-why-cybersecurity-needs-better-ux-1f3bd32ad81c): "Aggregating related alerts into coherent incidents rather than flooding analysts with atomic events"
- [PagerDuty Analytics Dashboard](https://support.pagerduty.com/main/docs/analytics-dashboard): Visualizations track total incidents over time (implying grouping logic)

**Notes:**
- Critical for high-volume environments (microservices, multi-region)
- Configuration is hard: too aggressive = miss real issues, too conservative = still get spammed
- Users need ability to "ungroup" if system got it wrong

---

### 3. Slack/Teams Native Incident Management

**What:**
- Create incident channel automatically in Slack/Teams when alert fires
- Manage entire incident lifecycle from Slack (acknowledge, resolve, escalate via slash commands)
- Auto-sync all Slack activity to incident timeline in dashboard
- Post todo lists, assign roles, track action items within Slack thread
- Use @mentions in Slack to loop in additional responders

**Value Proposition:** Meet users where they already collaborate, reduce context switching
**Complexity:** High
**References:**
- [Better Stack Slack integration](https://betterstack.com/incident-management): "Automatic syncing of all events between Slack and Better Stack dashboard"
- [Grafana OnCall Slack integration](https://github.com/grafana/oncall): "Developer-friendly incident response with brilliant Slack integration"
- [PagerDuty/Opsgenie trend (2025)](https://www.pagerduty.com/vs/opsgenie/): "Coordination happens in Slack and Microsoft Teams, with modern alternatives building platforms for this reality from day one"

**Notes:**
- Differentiation point for "developer-friendly" tools
- Requires bidirectional sync: Slack → Dashboard and Dashboard → Slack
- Slack as primary interface is growing trend vs dashboard-first approach

---

### 4. Schedule Import from Google Calendar (iCal)

**What:**
- Import on-call schedule from existing Google Calendar
- Read-only sync: external calendar → IRM schedule
- Support rotations, layers, time zones from iCal format
- Automatic updates when source calendar changes

**Value Proposition:** Don't force users to recreate schedules; leverage what they already use
**Complexity:** Medium
**References:**
- [Grafana Cloud import schedules](https://grafana.com/docs/grafana-cloud/alerting-and-irm/irm/manage/on-call-schedules/import-schedules/): Import via iCal format, read-only but fully functional
- [Grafana Cloud Google Calendar integration](https://grafana.com/docs/grafana-cloud/alerting-and-irm/irm/manage/on-call-schedules/import-schedules/): Automatic updates for shift swaps, support for rotations, layers, time zones

**Notes:**
- Lower friction for adoption
- Read-only is simpler than bidirectional sync
- Advanced users may want to manage schedule externally (Google Calendar) and just import

---

### 5. Rich Analytics Dashboard

**What:**
- Visualize key metrics over time: Total Incidents, MTTA (Mean Time to Acknowledge), MTTR (Mean Time to Resolve)
- Breakdown by: service, team, escalation policy, responder
- Identify bottlenecks: which services have highest MTTR, which teams get interrupted most
- Track on-call burden: interruptions per responder, response effort
- Customizable widgets (pie charts, line charts, tables)

**Value Proposition:** Continuous improvement, identify systemic issues, justify headcount/tooling investment
**Complexity:** Medium-High
**References:**
- [PagerDuty Analytics Dashboard](https://support.pagerduty.com/main/docs/analytics-dashboard): "Over Time" section with MTTA, MTTR, Interruptions, Acknowledgement Rate; breakdown by service, team, escalation policy, responder
- [Opsgenie analytics](https://support.atlassian.com/opsgenie/docs/view-global-alert-and-user-productivity-analytics/): Detailed alert breakdowns with filters, visualizations for alerts by status/priority, daily distribution
- [Better Stack reporting](https://betterstack.com/incident-management): "Robust one-click reporting on team's performance with flexible data export"

**Notes:**
- Not critical for MVP (responders need alerts, not charts)
- Highly valued by managers and SRE leadership
- Opportunity to differentiate with quality of insights (not just raw metrics)

---

### 6. Auto-Resolve Based on Recovery Signal

**What:**
- Automatically close alert when recovery signal received (e.g., Grafana sends "resolved" webhook)
- Configurable timeout: auto-resolve if not updated in X hours (prevent stale alerts)
- Manual override: disable auto-resolve per alert or per integration

**Value Proposition:** Reduces manual toil, keeps alert list clean, prevents alert list pollution
**Complexity:** Low-Medium
**References:**
- [Prometheus resolve_timeout](https://prometheus.io/docs/alerting/latest/configuration/): Global parameter for auto-resolve timing
- [Nutanix alert auto-resolve](https://next.nutanix.com/how-it-works-22/how-alert-auto-resolve-works-32730): Explains auto-resolve workflow
- [Microsoft auto-resolve setting](https://learn.microsoft.com/en-us/answers/questions/1339563/if-an-alert-has-the-setting-automatically-resolve): When enabled, alerts stop firing; when disabled, alerts continue

**Notes:**
- Essential for monitoring integrations (Grafana, Prometheus) that send recovery events
- Timeout-based auto-resolve is controversial (could hide ongoing issues)
- Some users want manual-only resolution for accountability

---

### 7. Post-Mortem / Incident Review Generation

**What:**
- One-click export of incident timeline to structured post-mortem document
- Pre-filled template with: summary, timeline, impact, root cause (placeholder), action items
- Shareable link or export to Markdown/PDF
- AI-generated draft (see AI differentiator)

**Value Proposition:** Turn incident timeline into learning opportunity with minimal manual work
**Complexity:** Low-Medium
**References:**
- [Grafana IRM incident timeline](https://grafana.com/docs/grafana-cloud/alerting-and-irm/irm/use/incident-management/incident-timeline/): "Comprehensive timelines can be automatically converted into structured post-incident review documents"
- [Better Stack post-mortems](https://betterstack.com/incident-management): "Leverages channel history and incident timeline to draft it for you"
- [Atlassian incident timeline](https://www.atlassian.com/incident-management/postmortem/timelines): Timeline is foundation for post-incident review

**Notes:**
- Differentiation is in quality of template and ease of sharing
- Exporting to common formats (Confluence, Notion, Google Docs) is valuable
- AI-generated first draft is strong differentiator (see AI section)

---

## Anti-Features

Features to explicitly NOT build. Common mistakes in this domain.

### 1. Overly Complex Dashboard with Too Many Widgets

**Why Avoid:**
Dashboards displaying large amounts of data cause cognitive overload. During high-stress incidents, responders need focused views, not 20 metrics competing for attention.

**What to Do Instead:**
- Default to simple list view of active alerts
- Provide "analytics" section separately for metrics/charts
- Use progressive disclosure: show summary, click for details
- Role-specific views: responder sees alerts, manager sees analytics

**References:**
- [Cybersecurity UX (2026)](https://medium.com/design-bootcamp/alert-fatigue-and-dashboard-overload-why-cybersecurity-needs-better-ux-1f3bd32ad81c): "One-size-fits-all dashboard rarely serves different user needs; many dashboards optimized for technical depth rather than cognitive clarity"
- [Dashboard anti-patterns](https://www.numberanalytics.com/blog/avoiding-ui-pitfalls-anti-patterns): "Cognitive overload: minimize by simplifying design, focusing on essentials"

---

### 2. Alert Configuration That Requires Coding/JSON

**Why Avoid:**
Forcing users to write YAML or JSON for alert routing is a major friction point. On-call responders are not always DevOps engineers comfortable with config-as-code.

**What to Do Instead:**
- Provide visual rule builder UI (see Table Stakes #7)
- Allow JSON/YAML as "advanced mode" for power users
- Validate configuration in real-time, show errors inline
- Provide test/preview functionality

**References:**
- User feedback on PagerDuty/Opsgenie: "archaic feel" suggests complex configuration is pain point
- [Grafana OnCall](https://grafana.com/oss/oncall/): Emphasizes "simpler workflows and interfaces tailored for developers" (implying others are too complex)

---

### 3. Forced Multi-Step Wizards for Simple Actions

**Why Avoid:**
Multi-step wizards for acknowledging an alert or creating a schedule override add unnecessary friction. During incidents, every click matters.

**What to Do Instead:**
- Single-click acknowledge (with optional note)
- Inline editing for schedule overrides (click date → enter override → save)
- Use modals for confirmation, not wizards
- Save wizard flows for truly complex setup (initial integration config)

**References:**
- [Dashboard design mistakes (2026)](https://www.wearetenet.com/blog/ux-design-mistakes): "Overly complex navigation menus with too many options can overwhelm users, leading to choice paralysis"
- [Better Stack](https://betterstack.com/incident-management): "Acknowledge them all with a single click" (emphasizes speed)

---

### 4. Alert List Without Real-Time Updates

**Why Avoid:**
Stale alert lists require manual refresh, creating confusion about current state. Multiple responders may unknowingly work on same alert.

**What to Do Instead:**
- WebSocket or SSE for real-time updates
- Show visual indicator when new alert arrives or alert changes state
- Auto-refresh list every 5-10 seconds as fallback
- Optimistic UI updates when user takes action

**References:**
- [Dashboard design principles (2026)](https://www.designrush.com/agency/ui-ux-design/dashboard/trends/dashboard-design-principles): "Real-time data visualization is a must-have for dashboard design in 2026"
- Industry standard: all major IRM tools (PagerDuty, Opsgenie, Grafana OnCall) use real-time updates

---

### 5. No Mobile Support or Mobile-Hostile UI

**Why Avoid:**
On-call responders frequently respond to alerts from mobile devices. A desktop-only UI or unresponsive design forces users to use laptop during off-hours.

**What to Do Instead:**
- Responsive web design at minimum
- Dedicated mobile app for better UX (iOS + Android)
- One-tap acknowledge from push notification
- Mobile-optimized views (simplified, touch-friendly)

**References:**
- [Grafana IRM mobile app (2025-04)](https://grafana.com/whats-new/2025-04-28-incident-timeline-and-attachments-in-irm-mobile-app/): Timeline, attachments, overview on mobile
- [Mobile dashboard UI best practices](https://www.toptal.com/designers/dashboard-design/mobile-dashboard-ui): Visual prioritization, progressive disclosure, bottom navigation

**Notes:**
- All major competitors have mobile apps
- Users explicitly mention mobile app in reviews as critical feature

---

### 6. Requiring Manual Alert Resolution When Recovery Signal Exists

**Why Avoid:**
Forces unnecessary manual work. If monitoring system sends "alert recovered" webhook, requiring human to also click "Resolve" wastes time.

**What to Do Instead:**
- Auto-resolve when recovery signal received (default behavior)
- Allow users to disable auto-resolve per integration if they want manual-only
- Clearly indicate in timeline whether alert was auto-resolved or manually resolved

**References:**
- Standard pattern in Prometheus/Alertmanager, Grafana
- [Auto-resolve discussion](https://learn.microsoft.com/en-us/answers/questions/1339563/if-an-alert-has-the-setting-automatically-resolve): Shows user confusion when auto-resolve is disabled unexpectedly

---

### 7. Context Switching Between Multiple Tools

**Why Avoid:**
Forcing users to check dashboard for alerts, Slack for communication, Google Calendar for schedule, etc. creates cognitive load and slows incident response.

**What to Do Instead:**
- Unified interface: alerts, timeline, collaboration in one place
- Slack/Teams integration for those who prefer chat-first workflow
- Import/sync calendars rather than forcing re-entry
- Embed common actions (acknowledge, escalate) in notification channels

**References:**
- [Cybersecurity UX context switching](https://medium.com/design-bootcamp/alert-fatigue-and-dashboard-overload-why-cybersecurity-needs-better-ux-1f3bd32ad81c): "Every context switch has a cognitive cost; slows investigations, increases errors"
- [Better Stack unified platform](https://betterstack.com/incident-management): "Incident management, on-call scheduling, uptime monitoring, status pages all managed from single unified platform"

---

## Feature Dependencies

Understanding how features relate helps prioritize implementation order.

```
Foundation Layer (UI must build on these):
├── Alert List API (backend provides alert data)
├── User/Team Management API (backend provides user/team data)
└── Real-time WebSocket/SSE (for live updates)

Core Alert Management UI:
├── Alert List View (depends on: Alert List API, Real-time updates)
├── Alert Detail View (depends on: Alert API, Timeline API)
├── Alert Timeline (depends on: Event history API, Notification tracking API)
└── Bulk Actions (depends on: Alert List View, Bulk action API)

Routing & Escalation UI:
├── Notification Preferences (depends on: User API, Notification channel API)
├── Escalation Policy Builder (depends on: User/Team API, Policy API)
├── Alert Routing Rule Builder (depends on: Escalation Policy API, Rule API)
└── Test/Preview Mode (depends on: Rule evaluation API)

Schedule Management UI:
├── Schedule Calendar View (depends on: Schedule API, Rotation API)
├── Schedule Override Form (depends on: Schedule API, Override API)
└── "Who's On Call" Widget (depends on: Schedule API, current time)

Advanced Features UI:
├── Analytics Dashboard (depends on: Metrics API, Aggregation API)
├── Slack Integration UI (depends on: Slack OAuth, Channel management API)
├── Integration Configuration (depends on: Webhook API, Integration API)
└── Post-Mortem Generation (depends on: Timeline API, Export API)
```

---

## MVP Recommendation

For MVP (Minimum Viable Product), prioritize UI features that enable core IRM workflow.

### Phase 1: Core Alert Management UI (Must Have)
1. Alert List View with filters and search
2. Alert Detail View with basic timeline
3. Manual acknowledge/resolve buttons
4. Real-time updates (WebSocket)
5. Basic responsive layout (works on tablet)

**Rationale:** Core workflow is view alerts → acknowledge → resolve. Everything else can wait.

### Phase 2: Configuration UI (Must Have for Self-Service)
6. Team Management (add/remove members)
7. Notification Preferences per user
8. Escalation Policy Builder (visual, drag-and-drop)
9. Alert Routing Rule Builder (simple conditions)
10. Integration Configuration (webhook URL generation, test button)

**Rationale:** Users need to configure routing/escalation themselves. Admin UI is required.

### Phase 3: Schedule Management UI (Expected Feature)
11. Schedule Calendar View (week/month)
12. Schedule Override Form
13. "Who's on call now" widget (dashboard + navbar)

**Rationale:** On-call scheduling is expected in IRM tools. Can defer shift swaps to later.

### Phase 4: Polish & Enhancements
14. Bulk Actions (acknowledge/resolve multiple)
15. Notification Delivery Tracking in timeline
16. Mobile-responsive design (phone optimized)
17. Auto-resolve configuration UI

**Rationale:** Improves UX but not blocking for core workflow.

### Defer to Post-MVP:
- Shift Swap Request UI (can use overrides as workaround)
- Analytics Dashboard (not critical for responders; export CSV acceptable)
- AI Features (emerging, not expected)
- Post-Mortem Generation UI (manual export acceptable)
- Advanced Slack Integration UI (basic integration first)
- Schedule import UI (manual schedule creation acceptable)
- Mobile native app (responsive web sufficient initially)

---

## UI Component Inventory

Key reusable components needed across features.

| Component | Used In | Complexity | Priority |
|-----------|---------|------------|----------|
| Data Table with Filters | Alert List, Team List, Analytics | Medium | P1 |
| Timeline Component | Alert Detail | Medium | P1 |
| Rule Builder Form | Alert Routing, Escalation Policies | High | P1 |
| Calendar Widget | Schedules | High | P2 |
| Confirmation Modal | Bulk Actions, Delete operations | Low | P1 |
| Status Badge | Alert List, Timeline | Low | P1 |
| User/Team Picker | Policy config, Team management | Medium | P1 |
| Real-time Notification Toast | Alert updates | Low | P1 |
| Code Block with Copy | Integration config | Low | P1 |
| Chart/Visualization | Analytics | Medium | P3 |
| Drag-and-Drop List | Escalation steps, Rule ordering | Medium | P2 |
| Date/Time Range Picker | Analytics, Schedule overrides | Low | P2 |

---

## Confidence Assessment

| Feature Area | Confidence | Notes |
|-------------|------------|-------|
| Alert List & Detail Views | HIGH | Well-established patterns, extensive references |
| Escalation & Routing UI | HIGH | Documented extensively across platforms |
| Schedule Calendar UI | MEDIUM-HIGH | Calendar UI patterns clear, shift swap details sparse |
| Notification Preferences UI | HIGH | Multiple platform examples, clear expectations |
| Team Management UI | HIGH | Standard CRUD pattern |
| Mobile Design | MEDIUM | Principles clear, specific IRM mobile patterns limited |
| AI Features UI | MEDIUM | Emerging area, expectations still forming |
| Slack Integration UI | HIGH | Clear trend toward chat-first workflows |
| Rule Builder UI | HIGH | Well-documented pattern with examples |
| Bulk Actions UI | HIGH | Clear UX guidelines from 2025-2026 sources |

---

## Sources

### Industry Platforms
- [PagerDuty Incident Dashboard](https://university.pagerduty.com/incident-dashboard)
- [PagerDuty Analytics Dashboard](https://support.pagerduty.com/main/docs/analytics-dashboard)
- [PagerDuty Incidents Page](https://support.pagerduty.com/docs/navigating-the-incidents-page)
- [Grafana OnCall OSS](https://grafana.com/oss/oncall/)
- [Grafana Cloud IRM](https://grafana.com/products/cloud/irm/)
- [Grafana IRM Incident Timeline](https://grafana.com/docs/grafana-cloud/alerting-and-irm/irm/use/incident-management/incident-timeline/)
- [Grafana IRM Schedules](https://grafana.com/docs/grafana-cloud/alerting-and-irm/irm/manage/on-call-schedules/create-schedules/)
- [Grafana IRM Overrides](https://grafana.com/docs/grafana-cloud/alerting-and-irm/irm/manage/on-call-schedules/shift-swaps-overrides/add-overrides/)
- [Grafana IRM Mobile App](https://grafana.com/whats-new/2025-04-28-incident-timeline-and-attachments-in-irm-mobile-app/)
- [Opsgenie Alert List](https://support.atlassian.com/opsgenie/docs/navigate-the-alerts-list/)
- [Opsgenie Analytics](https://support.atlassian.com/opsgenie/docs/view-global-alert-and-user-productivity-analytics/)
- [Better Stack Incident Management](https://betterstack.com/incident-management)
- [Atlassian Incident Timelines](https://www.atlassian.com/incident-management/postmortem/timelines)

### Alert Routing & Escalation
- [Squadcast Alert Routing](https://support.squadcast.com/services/alert-routing)
- [LogicMonitor Alert Rules](https://www.logicmonitor.com/support/alert-rules)
- [Rootly Escalation Policies](https://docs.rootly.com/on-call/escalation-policies)
- [GoAlert Escalation Policies](https://goalert.me/docs/goalert-features/escalation-policies/)
- [Zenduty Custom Alert Routing](https://zenduty.com/product/custom-alert-routing/)
- [Grafana OnCall Escalation Chains](https://grafana.com/docs/oncall/latest/configure/escalation-chains-and-routes/)

### UI/UX Patterns
- [UI Patterns: Rule Builder](https://ui-patterns.com/patterns/rule-builder)
- [Bulk Action UX Guide (2025)](https://www.eleken.co/blog-posts/bulk-actions-ux)
- [Calendar UI Examples](https://www.eleken.co/blog-posts/calendar-ui)
- [Dashboard Design Principles (2026)](https://www.designrush.com/agency/ui-ux-design/dashboard/trends/dashboard-design-principles)
- [Mobile Dashboard UI Best Practices](https://www.toptal.com/designers/dashboard-design/mobile-dashboard-ui)
- [Dashboard Anti-Patterns](https://www.numberanalytics.com/blog/avoiding-ui-pitfalls-anti-patterns)
- [UX Design Mistakes (2026)](https://www.wearetenet.com/blog/ux-design-mistakes)
- [Alert Fatigue and Dashboard Overload (2026)](https://medium.com/design-bootcamp/alert-fatigue-and-dashboard-overload-why-cybersecurity-needs-better-ux-1f3bd32ad81c)

### Notifications & Integrations
- [Knock Preferences UI](https://docs.knock.app/in-app-ui/react/preferences)
- [SuprSend Notification Infrastructure](https://www.suprsend.com/)
- [Catapush Delivery Status Tracking](https://www.catapush.com/features/delivery-status-tracking)
- [PubNub Read Receipts](https://www.pubnub.com/blog/read-receipts-pattern-for-realtime-chat-apps/)
- [Webhook.site](https://webhook.site)
- [TypedWebhook.tools](https://typedwebhook.tools/)
- [Stripe Webhooks](https://docs.stripe.com/webhooks)

### Team Management
- [Cloud66 Team Management UI](https://blog.cloud66.com/ui-changes-for-the-team-management-features)
- [UXPin Teams Management](https://www.uxpin.com/studio/user-guide/teams/)
- [Microsoft User Management](https://learn.microsoft.com/en-us/entra/permissions-management/ui-user-management)

### Comparisons & Reviews
- [PagerDuty vs Opsgenie (Atlassian)](https://www.atlassian.com/software/opsgenie/comparison/pagerduty)
- [PagerDuty Alternatives (Pragmatic Engineer)](https://blog.pragmaticengineer.com/pagerduty-alternatives/)
- [Better Stack Review (2026)](https://www.softwaretestinghelp.com/better-stack-review/)

### Alert Management
- [Oracle Alert List](https://docs.oracle.com/en/cloud/saas/planning-budgeting-cloud/pfusu/cm_alerts_status.html)
- [Google Security Operations Alerts](https://docs.cloud.google.com/chronicle/docs/investigation/alerts-iocs)
- [Prometheus Configuration](https://prometheus.io/docs/alerting/latest/configuration/)
- [Nutanix Alert Auto-Resolve](https://next.nutanix.com/how-it-works-22/how-alert-auto-resolve-works-32730)

---

*Feature research for: IRM Dashboard Frontend UI*
*Researched: 2026-01-30*
*Confidence: HIGH (industry platform docs + UX pattern guides from 2025-2026)*
