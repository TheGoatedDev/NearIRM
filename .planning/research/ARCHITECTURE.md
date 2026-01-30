# Architecture Research

**Domain:** Incident Response Management (IRM) / On-Call Alerting
**Researched:** 2026-01-24
**Confidence:** HIGH

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                      External Alert Sources                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│  │ Grafana  │  │ Monitor  │  │ Security │  │ Custom   │            │
│  │ Alertmgr │  │ Tools    │  │ Tools    │  │ Webhooks │            │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘            │
└───────┼─────────────┼─────────────┼─────────────┼──────────────────┘
        │             │             │             │
        ↓             ↓             ↓             ↓
┌─────────────────────────────────────────────────────────────────────┐
│                      Ingestion Layer                                 │
├─────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────────┐        │
│  │           Webhook Receiver (HTTP Endpoint)              │        │
│  │  • Parse incoming alert payload                         │        │
│  │  • Idempotency check (deduplication)                    │        │
│  │  • Queue for async processing                           │        │
│  │  • Fast 202 Accepted response                           │        │
│  └─────────────────────────────────────────────────────────┘        │
└─────────────────────────────────────────────────────────────────────┘
        │
        ↓
┌─────────────────────────────────────────────────────────────────────┐
│                      Processing Layer                                │
├─────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │ Alert        │  │ Policy       │  │ Schedule     │              │
│  │ Normalizer   │→│ Matcher      │→│ Resolver     │              │
│  └──────────────┘  └──────────────┘  └──────────────┘              │
│       │                  │                  │                       │
│       ↓                  ↓                  ↓                       │
│  [Create/Update]    [Find Policy]    [Get On-call]                 │
└─────────────────────────────────────────────────────────────────────┘
        │
        ↓
┌─────────────────────────────────────────────────────────────────────┐
│                      State Management                                │
├─────────────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────┐           │
│  │           Incident State Machine                     │           │
│  │  FIRING → ACKNOWLEDGED → RESOLVED                    │           │
│  │     ↓           ↓                                     │           │
│  │  [Escalate] [Re-escalate]                            │           │
│  └──────────────────────────────────────────────────────┘           │
│  ┌──────────────────────────────────────────────────────┐           │
│  │           Escalation Orchestrator                    │           │
│  │  • Track acknowledgment timeouts                     │           │
│  │  • Schedule delayed escalation jobs                  │           │
│  │  • Handle re-escalation on timeout                   │           │
│  └──────────────────────────────────────────────────────┘           │
└─────────────────────────────────────────────────────────────────────┘
        │
        ↓
┌─────────────────────────────────────────────────────────────────────┐
│                      Notification Layer                              │
├─────────────────────────────────────────────────────────────────────┤
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│  │  Email   │  │ Web Push │  │  Slack   │  │ Generic  │            │
│  │ Sender   │  │  Sender  │  │  Sender  │  │ Webhook  │            │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘            │
│       │             │             │             │                   │
│  [Track delivery status for all channels]                           │
└───────┼─────────────┼─────────────┼─────────────┼──────────────────┘
        ↓             ↓             ↓             ↓
┌─────────────────────────────────────────────────────────────────────┐
│                         End Users                                    │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│  │ On-call  │  │ On-call  │  │ On-call  │  │ On-call  │            │
│  │ User 1   │  │ User 2   │  │ Team A   │  │ Team B   │            │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘            │
└─────────────────────────────────────────────────────────────────────┘
```

## Frontend Architecture (Next.js 16 App Router)

### Current Structure Analysis

```
src/app/
├── layout.tsx                          # Root layout (TRPCReactProvider, TooltipProvider)
├── page.tsx                            # Dashboard page (Server Component)
├── _components/                        # Dashboard-specific components
│   ├── dashboard-content.tsx           # Main client wrapper (SidebarProvider)
│   ├── alerts-section.tsx              # Alerts table with tRPC
│   ├── targets-section.tsx             # Targets management
│   ├── deliveries-section.tsx          # Deliveries list
│   ├── stats-cards.tsx                 # Dashboard metrics
│   └── org-switcher.tsx                # Organization selector
├── auth/                               # Auth pages (separate layout)
│   ├── page.tsx
│   ├── _components/
│   └── [subpages]/
└── ~offline/                           # PWA offline page
    └── page.tsx
```

### Current Patterns Identified

**Data Fetching:**
- Server Components: Call `api.alert.list()` directly for SSR
- Client Components: Use `api.alert.list.useQuery()` for interactive data
- Mutations: Use `api.delivery.send.useMutation()` with toast notifications
- Auth Context: `authClient.useActiveOrganization()` from better-auth

**Layout Hierarchy:**
```
RootLayout (TRPCReactProvider, TooltipProvider)
  └── DashboardContent (SidebarProvider, AppSidebar)
      └── SidebarInset (header + main content)
```

### Recommended Frontend Route Structure

```
src/app/
├── layout.tsx                          # Root layout
├── (dashboard)/                        # Route group (shares auth/layout)
│   ├── layout.tsx                      # Dashboard layout (auth check, SidebarProvider)
│   ├── page.tsx                        # Dashboard home: /
│   ├── _components/                    # Shared dashboard components
│   │   ├── dashboard-header.tsx
│   │   └── dashboard-content.tsx
│   ├── teams/
│   │   ├── page.tsx                    # Teams list: /teams
│   │   ├── _components/
│   │   │   ├── teams-table.tsx
│   │   │   ├── create-team-dialog.tsx
│   │   │   └── team-member-list.tsx
│   │   └── [teamId]/
│   │       ├── page.tsx                # Team detail: /teams/[id]
│   │       └── _components/
│   │           ├── team-detail-header.tsx
│   │           ├── team-members-section.tsx
│   │           └── team-audit-log.tsx
│   ├── policies/
│   │   ├── page.tsx                    # Policies list: /policies
│   │   ├── _components/
│   │   │   ├── policies-list.tsx
│   │   │   ├── create-policy-dialog.tsx
│   │   │   ├── policy-card.tsx
│   │   │   └── escalation-steps-editor.tsx
│   │   └── [policyId]/
│   │       ├── page.tsx                # Policy detail: /policies/[id]
│   │       └── _components/
│   │           ├── policy-detail-header.tsx
│   │           ├── matching-rules-section.tsx
│   │           └── escalation-timeline.tsx
│   ├── schedules/
│   │   ├── page.tsx                    # Schedules list: /schedules
│   │   ├── _components/
│   │   │   ├── schedules-grid.tsx
│   │   │   ├── create-schedule-dialog.tsx
│   │   │   └── schedule-card.tsx
│   │   └── [scheduleId]/
│   │       ├── page.tsx                # Schedule detail: /schedules/[id]
│   │       └── _components/
│   │           ├── schedule-calendar.tsx
│   │           ├── rotation-editor.tsx
│   │           ├── overrides-list.tsx
│   │           └── on-call-timeline.tsx
│   ├── alerts/
│   │   ├── page.tsx                    # Alerts list: /alerts
│   │   ├── _components/
│   │   │   ├── alerts-table.tsx
│   │   │   ├── alerts-filters.tsx
│   │   │   └── severity-badge.tsx
│   │   └── [alertId]/
│   │       ├── page.tsx                # Alert detail: /alerts/[id]
│   │       └── _components/
│   │           ├── alert-header.tsx
│   │           ├── alert-timeline.tsx
│   │           ├── alert-deliveries.tsx
│   │           └── acknowledge-button.tsx
│   ├── targets/
│   │   ├── page.tsx                    # Targets list: /targets
│   │   └── _components/
│   │       ├── targets-table.tsx
│   │       └── create-target-dialog.tsx
│   ├── deliveries/
│   │   ├── page.tsx                    # Deliveries list: /deliveries
│   │   └── _components/
│   │       ├── deliveries-table.tsx
│   │       └── delivery-status.tsx
│   └── settings/
│       ├── page.tsx                    # Settings redirect to /settings/profile
│       ├── layout.tsx                  # Settings nested layout (tabs)
│       ├── _components/
│       │   └── settings-nav.tsx
│       ├── profile/
│       │   ├── page.tsx                # User profile: /settings/profile
│       │   └── _components/
│       │       └── profile-form.tsx
│       ├── notifications/
│       │   ├── page.tsx                # Notification prefs: /settings/notifications
│       │   └── _components/
│       │       ├── channel-selector.tsx
│       │       └── whatsapp-verification.tsx
│       ├── integrations/
│       │   ├── page.tsx                # Integrations: /settings/integrations
│       │   └── _components/
│       │       ├── integrations-list.tsx
│       │       ├── create-integration-dialog.tsx
│       │       └── api-key-display.tsx
│       └── organization/
│           ├── page.tsx                # Org settings: /settings/organization
│           └── _components/
│               ├── org-details-form.tsx
│               └── billing-section.tsx
├── auth/                               # Separate from dashboard group
│   └── [existing auth pages]
└── ~offline/
    └── page.tsx
```

### Frontend Data Fetching Patterns with tRPC

#### Pattern A: Server Component with Client Child (RECOMMENDED)

```typescript
// src/app/(dashboard)/teams/page.tsx (Server Component)
import { api } from "@/trpc/server";
import { TeamsClient } from "./_components/teams-client";
import { getSession } from "@/server/better-auth/server";
import { redirect } from "next/navigation";

export default async function TeamsPage() {
  const session = await getSession();
  if (!session) redirect("/auth");

  const orgId = session.user.activeOrganizationId;
  const initialTeams = await api.teams.list({ organizationId: orgId });

  return <TeamsClient initialData={initialTeams} organizationId={orgId} />;
}

// src/app/(dashboard)/teams/_components/teams-client.tsx
"use client";
import { api } from "@/trpc/react";

export function TeamsClient({ initialData, organizationId }) {
  const teamsQuery = api.teams.list.useQuery(
    { organizationId },
    { initialData } // Hydrates from server data
  );

  const createMutation = api.teams.create.useMutation({
    onSuccess: () => {
      teamsQuery.refetch();
      toast.success("Team created");
    }
  });

  return <TeamsTable teams={teamsQuery.data} onCreate={createMutation.mutate} />;
}
```

#### Pattern B: Pure Client Component (for dashboards)

```typescript
"use client";
import { api } from "@/trpc/react";
import { authClient } from "@/server/better-auth/client";

export function DashboardContent() {
  const { data: activeOrg } = authClient.useActiveOrganization();
  const orgId = activeOrg?.id ?? "";

  const alertsQuery = api.alert.list.useQuery(
    { organizationId: orgId },
    { enabled: Boolean(orgId) }
  );

  return <AlertsSection organizationId={orgId} />;
}
```

#### Pattern C: Optimistic Updates

```typescript
"use client";
import { api } from "@/trpc/react";

export function TeamMembersList({ teamId }) {
  const utils = api.useUtils();

  const removeMemberMutation = api.teams.removeMember.useMutation({
    onMutate: async (variables) => {
      await utils.teams.getMembers.cancel({ teamId });
      const previousMembers = utils.teams.getMembers.getData({ teamId });
      utils.teams.getMembers.setData({ teamId }, (old) =>
        old?.filter(m => m.userId !== variables.userId)
      );
      return { previousMembers };
    },
    onError: (err, variables, context) => {
      utils.teams.getMembers.setData({ teamId }, context?.previousMembers);
    }
  });

  return <MembersList onRemove={removeMemberMutation.mutate} />;
}
```

### Dashboard Layout Integration

```typescript
// src/app/(dashboard)/layout.tsx
import { redirect } from "next/navigation";
import { getSession } from "@/server/better-auth/server";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";

export default async function DashboardLayout({ children }) {
  const session = await getSession();
  if (!session) redirect("/auth");

  return (
    <SidebarProvider>
      <AppSidebar user={session.user} />
      <SidebarInset>
        <main className="flex flex-1 flex-col gap-6 p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
```

### Updated Sidebar Navigation

```typescript
// src/components/app-sidebar.tsx
const navItems = [
  { title: "Dashboard", icon: LayoutDashboard, href: "/" },
  { title: "Alerts", icon: AlertTriangle, href: "/alerts" },
  { title: "Targets", icon: Target, href: "/targets" },
  { title: "Deliveries", icon: Send, href: "/deliveries" },
  { title: "Teams", icon: Users, href: "/teams" },
  { title: "Policies", icon: FileText, href: "/policies" },
  { title: "Schedules", icon: Calendar, href: "/schedules" },
];
```

## Build Order Implications

### Frontend Build Order

**Phase 1: Foundation (Standalone Pages)**
1. Teams List + Detail (2-3 days)
2. Targets Standalone (1 day)
3. Deliveries Standalone (1 day)

**Phase 2: Complex Features (Dependencies)**
4. Policies List + Detail (3-4 days)
5. Schedules List + Detail (3-4 days)

**Phase 3: Detail Views (Cross-references)**
6. Alert Detail (2-3 days)

**Phase 4: Settings Hub (Configuration)**
7. Settings Pages (3-4 days)

**Total Estimated Time:** 15-20 days

### Backend Build Order (Existing from Previous Research)

**Phase 1: Data Model & Core State**
- Teams table and router
- Incidents table with state machine
- Escalation history table

**Phase 2: Schedule & Policy**
- Schedules table and resolution algorithm
- Policies table with tree structure
- Policy matcher and schedule resolver services

**Phase 3: Ingestion**
- Webhook receiver endpoints
- Alert parser for Grafana format
- Job queue infrastructure

**Phase 4: Escalation**
- Escalation orchestrator
- Delayed job definitions
- State machine transitions

**Phase 5: UI & Refinements**
- Frontend pages (see Frontend Build Order above)

[Backend architecture details continue below...]

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| Webhook Receiver | Accept external alerts, validate signature, deduplicate, enqueue | HTTP POST endpoint with fast 202 response |
| Alert Normalizer | Parse vendor-specific payloads, extract common fields (severity, labels, source) | Parser per webhook format (Grafana, generic) |
| Policy Matcher | Find notification policy based on alert metadata (severity, labels, source) | Tree-based label matching (root → children) |
| Schedule Resolver | Determine current on-call user/team for a policy step | Time-based rotation algorithm with weekly periods |
| Incident State Machine | Track alert lifecycle (firing → ack → resolved) | State transitions with event sourcing |
| Escalation Orchestrator | Schedule delayed jobs for timeouts, trigger next escalation step | Job queue with delayed execution |
| Notification Senders | Deliver notifications via channels, track delivery status | Channel-specific API clients (SMTP, VAPID, HTTP) |

## Recommended Project Structure

```
src/
├── server/
│   ├── api/
│   │   ├── routers/
│   │   │   ├── alert.ts              # Alert CRUD (existing)
│   │   │   ├── target.ts             # Notification targets (existing)
│   │   │   ├── delivery.ts           # Delivery tracking (existing)
│   │   │   ├── team.ts               # NEW: Team management
│   │   │   ├── policy.ts             # NEW: Notification policy CRUD
│   │   │   ├── schedule.ts           # NEW: Schedule management
│   │   │   ├── incident.ts           # NEW: Incident lifecycle
│   │   │   └── webhook.ts            # NEW: Webhook ingestion endpoint
│   │   └── services/
│   │       ├── ingestion/
│   │       │   ├── parsers.ts        # Alert payload parsers
│   │       │   ├── deduplication.ts  # Idempotency checking
│   │       │   └── normalizer.ts     # Alert normalization
│   │       ├── routing/
│   │       │   ├── policy-matcher.ts # Policy matching logic
│   │       │   └── schedule-resolver.ts # On-call resolution
│   │       ├── escalation/
│   │       │   ├── state-machine.ts  # Incident state transitions
│   │       │   ├── orchestrator.ts   # Escalation timing and scheduling
│   │       │   └── jobs.ts           # Background job definitions
│   │       └── notifications/
│   │           └── senders.ts        # Multi-channel senders (existing)
│   ├── db/
│   │   └── schema/
│   │       ├── alerts.ts             # Alert table (existing)
│   │       ├── notifications.ts      # Targets, deliveries (existing)
│   │       ├── teams.ts              # NEW: Teams schema
│   │       ├── policies.ts           # NEW: Notification policies
│   │       ├── schedules.ts          # NEW: On-call schedules
│   │       ├── incidents.ts          # NEW: Incident tracking
│   │       └── escalations.ts        # NEW: Escalation steps/history
│   └── jobs/
│       ├── worker.ts                 # Job queue worker
│       └── definitions/
│           ├── escalation.ts         # Escalation timeout jobs
│           └── auto-resolve.ts       # Auto-resolve timeout jobs
├── app/
│   └── api/
│       ├── webhook/
│       │   ├── grafana/route.ts      # Grafana webhook receiver
│       │   └── generic/route.ts      # Generic webhook receiver
│       └── trpc/[trpc]/route.ts      # tRPC endpoint (existing)
```

### Structure Rationale

- **services/:** Domain logic separated from routers for testability and reuse across API and webhook endpoints
- **ingestion/:** Webhook-specific concerns (parsing, dedup, normalization) isolated from policy routing
- **routing/:** Policy matching and schedule resolution decoupled from notification delivery
- **escalation/:** State machine and orchestrator separate concerns (state vs timing)
- **jobs/:** Background work (delayed escalations, auto-resolve) isolated from synchronous API

## Architectural Patterns

### Pattern 1: Queue-First Ingestion

**What:** Webhook receiver immediately enqueues alert for async processing, returns 202 Accepted

**When to use:** Always for external webhook ingestion to ensure reliability and fast response

**Trade-offs:**
- **Pros:** Fast webhook response (<50ms), survives processing spikes, enables retry logic
- **Cons:** Adds latency (seconds) between ingestion and notification, requires job queue infrastructure

### Pattern 2: Tree-Based Policy Matching

**What:** Notification policies organized as a tree, with root policy as default and child policies for specific conditions

**When to use:** When different alert types need different routing rules (e.g., critical → team A, warning → team B)

### Pattern 3: State Machine for Incident Lifecycle

**What:** Explicit state transitions (FIRING → ACKNOWLEDGED → RESOLVED) with guards and side effects

**When to use:** Always for incident tracking to ensure valid state transitions and enable event sourcing

### Pattern 4: Delayed Job Scheduling for Escalation

**What:** Use job queue with delay to schedule escalation timeouts (e.g., escalate after 5 minutes if no ack)

**When to use:** For any time-based triggering (escalation timeouts, auto-resolve, re-notification)

## Anti-Patterns to Avoid

### Frontend Anti-Patterns

**Anti-Pattern 1: Mixing Server/Client Data Fetching**
```typescript
// BAD
"use client";
import { api } from "@/trpc/server"; // ❌ server import in client component

// GOOD
"use client";
import { api } from "@/trpc/react"; // ✅ client import
```

**Anti-Pattern 2: Not Using Route Groups**
```
// BAD: src/app/dashboard/teams/ → URL: /dashboard/teams
// GOOD: src/app/(dashboard)/teams/ → URL: /teams (clean, shared layout)
```

**Anti-Pattern 3: Not Invalidating Queries After Mutations**
```typescript
// BAD
const createTeam = api.teams.create.useMutation();
// No onSuccess - UI shows stale data

// GOOD
const createTeam = api.teams.create.useMutation({
  onSuccess: () => utils.teams.list.invalidate()
});
```

### Backend Anti-Patterns

**Anti-Pattern 1: Synchronous Notification in Webhook Handler**
- Webhook times out if notification sending is slow
- Do this instead: Queue-first pattern — always enqueue, always return 202 fast

**Anti-Pattern 2: Boolean Flags Instead of State Machine**
- Invalid states possible (both true, both false)
- Do this instead: Use explicit `state: 'firing' | 'acknowledged' | 'resolved'` enum

**Anti-Pattern 3: Schedule Calculation on Every Notification**
- Expensive (date math, timezone conversion, rotation logic)
- Do this instead: Resolve schedule once when incident created, cache result

## Sources

### Next.js App Router & Frontend
- [Best Practices for Organizing Your Next.js 15 2025 - DEV Community](https://dev.to/bajrayejoon/best-practices-for-organizing-your-nextjs-15-2025-53ji)
- [The Ultimate Guide to Organizing Your Next.js 15 Project Structure - Wisp CMS](https://www.wisp.blog/blog/the-ultimate-guide-to-organizing-your-nextjs-15-project-structure)
- [Inside the App Router: Best Practices for Next.js File and Directory Structure (2025 Edition) | Medium](https://medium.com/better-dev-nextjs-react/inside-the-app-router-best-practices-for-next-js-file-and-directory-structure-2025-edition-ed6bc14a8da3)
- [Getting Started: Project Structure | Next.js](https://nextjs.org/docs/app/getting-started/project-structure)

### tRPC with Next.js
- [How to Add tRPC + React Query to Your Next.js App (Complete Setup Guide) | Medium](https://medium.com/@briankaine1604/how-to-add-trpc-react-query-to-your-next-js-app-complete-setup-guide-7658b802a398)
- [Setting Up tRPC with Next.js App Router](https://nisabmohd.vercel.app/trpc-app-router)
- [How to Use tRPC with Next.js 15 (App Router) - Wisp CMS](https://www.wisp.blog/blog/how-to-use-trpc-with-nextjs-15-app-router)
- [Set up with React Server Components | tRPC](https://trpc.io/docs/client/tanstack-react-query/server-components)
- [Mastering tRPC with React Server Components: The Definitive 2026 Guide - DEV Community](https://dev.to/christadrian/mastering-trpc-with-react-server-components-the-definitive-2026-guide-1i2e)

### Route Groups and Component Colocation
- [A guide to Next.js layouts and nested layouts - LogRocket Blog](https://blog.logrocket.com/guide-next-js-layouts-nested-layouts/)
- [App Router: Creating Layouts and Pages | Next.js](https://nextjs.org/learn/dashboard-app/creating-layouts-and-pages)
- [Next.js Route Groups: Organizing Your App Router Like a Pro | Medium](https://medium.com/@shrutishende11/next-js-route-groups-organizing-your-app-router-like-a-pro-aa58ca11f973)
- [Routing: Pages and Layouts | Next.js](https://nextjs.org/docs/14/app/building-your-application/routing/pages-and-layouts)
- [Where Should I Put My Components In The App Router?](https://www.pronextjs.dev/where-should-i-put-my-components-in-the-app-router)
- [Routing: Project Organization | Next.js](https://nextjs.org/docs/13/app/building-your-application/routing/colocation)
- [Understanding Route Visibility and Colocation in Next.js App Router](https://bridgetblog.hashnode.dev/understanding-route-visibility-and-colocation-in-nextjs-app-router)

### Backend Architecture & Incident Management
- [Microsoft Azure: Incident Management Architecture Strategies](https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/incident-response)
- [IBM Cloud: Incident Management Reference Architecture](https://www.ibm.com/cloud/architecture/architectures/incidentManagementDomain/reference-architecture/)
- [Grafana OnCall System Architecture](https://deepwiki.com/grafana/oncall/1.1-system-architecture)
- [Medium: Building Intelligent Incident Prioritization](https://medium.com/@nage2388/building-an-intelligent-incident-prioritization-and-alerting-system-for-modern-sre-and-devops-teams-e57e9d44bbbe)

### Escalation & Alert Routing
- [PagerDuty: Event Orchestration](https://support.pagerduty.com/main/docs/event-orchestration)
- [PagerDuty: Escalation Policy Basics](https://support.pagerduty.com/main/docs/escalation-policies)
- [Grafana: Notification Policies](https://grafana.com/docs/grafana/latest/alerting/fundamentals/notifications/notification-policies/)
- [Better Stack: How to Design Escalation Policies](https://betterstack.com/community/guides/incident-management/escalation-policies/)

### Webhook Reliability
- [Hookdeck: Webhooks at Scale](https://hookdeck.com/blog/webhooks-at-scale)
- [DEV: Webhooks at Scale - Designing an Idempotent System](https://dev.to/art_light/webhooks-at-scale-designing-an-idempotent-replay-safe-and-observable-webhook-system-7lk)
- [Latenode: Webhook Deduplication Checklist](https://latenode.com/blog/webhook-deduplication-checklist-for-developers)

### Job Queues & Scheduling
- [BullMQ: Delayed Jobs](https://docs.bullmq.io/guide/jobs/delayed)
- [Medium: Airbnb - Building Dynein Distributed Delayed Job Queue](https://medium.com/airbnb-engineering/dynein-building-a-distributed-delayed-job-queueing-system-93ab10f05f99)
- [Open Replay: Job Queues Explained - Workers, Retries, and Scheduling](https://blog.openreplay.com/job-queues-explained-workers-retries-scheduling/)

---
*Architecture research for: Incident Response Management / On-Call Alerting*
*Frontend UI Integration focus added: 2026-01-30*
