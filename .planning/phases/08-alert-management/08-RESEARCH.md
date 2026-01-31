# Phase 8: Alert Management - Research

**Researched:** 2026-01-31
**Domain:** Alert list/detail UI with real-time updates, filtering, and user actions
**Confidence:** HIGH

## Summary

This phase builds an alert management interface using established patterns from the codebase: TanStack React Table for the alert list (following the teams table pattern), Next.js App Router for detail pages, and TanStack Query for data fetching with polling. The alert list provides instant filtering via tabs and search, polls every 30 seconds for new alerts, and displays a "X new alerts" banner when updates arrive. Alert detail pages show full context with a vertical timeline of events and action buttons for acknowledge/resolve.

The codebase already has the necessary infrastructure: alert schema with status/severity enums, tRPC routers for list/get/acknowledge/resolve, and shadcn/ui components (Badge, Tabs, Skeleton, Alert, etc.). The implementation follows established UI patterns from Phase 6 (teams table) and Phase 7 (sheet components), ensuring consistency.

**Primary recommendation:** Build alert list page with column/global filtering using TanStack Table's built-in features, implement 30-second polling with refetchInterval and pause when tab is hidden, use optimistic updates for acknowledge/resolve actions to provide instant feedback, and structure the detail page with a vertical timeline component showing chronological events.

## Standard Stack

The established libraries/tools for alert management UI in this codebase:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| TanStack React Table | ^8.21.3 | Table with filtering/sorting | Already used for teams list, type-safe, composable |
| TanStack React Query | ^5.90.18 | Data fetching, polling, cache | Already used throughout app, handles polling/invalidation |
| Next.js App Router | ^16.1.3 | Routing, pages | App uses (authenticated) route group pattern |
| shadcn/ui components | (various) | UI primitives | Badge, Tabs, Skeleton, Sheet, Alert, Button, etc. already in codebase |
| Zod | ^4.3.5 | Schema validation | Used for tRPC inputs, form validation |
| Lucide React | ^0.562.0 | Icons | Standard icon library in codebase |
| date-fns | ^4.1.0 | Date formatting | Used for relative time ("2 hours ago") |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| sonner | ^2.0.7 | Toast notifications | Success/error feedback for actions |
| class-variance-authority | ^0.7.1 | Component variants | Badge severity colors, status indicators |
| tailwind-merge | ^3.4.0 | Conditional classes | Dynamic styling based on state |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| TanStack Table | Custom table | Custom requires manual sorting/filtering implementation |
| Polling | WebSockets | Polling simpler, 30s latency acceptable per requirements |
| Tabs for filters | Dropdown | Tabs more discoverable, single-click vs two-click |

**Installation:**
All dependencies already in package.json. No new packages required.

## Architecture Patterns

### Recommended Project Structure
```
src/app/(authenticated)/alerts/
├── page.tsx                          # Alert list page (server component)
├── [id]/
│   └── page.tsx                      # Alert detail page (server component)
└── _components/
    ├── alerts-page-content.tsx       # Client component for list
    ├── alerts-table.tsx               # TanStack Table implementation
    ├── alert-columns.tsx              # Column definitions
    ├── alert-filters.tsx              # Tabs + search input
    ├── alert-detail-content.tsx       # Client component for detail
    ├── alert-timeline.tsx             # Vertical timeline of events
    ├── alert-actions.tsx              # Acknowledge/Resolve buttons
    └── new-alerts-banner.tsx          # "X new alerts" notification
```

### Pattern 1: Alert List with Filtering
**What:** TanStack Table with column filtering for status/severity and global filtering for search
**When to use:** Any time displaying tabular data with client-side filtering
**Example:**
```typescript
// Source: TanStack Table Column Filtering Guide
// https://tanstack.com/table/v8/docs/guide/column-filtering

"use client";

import { useState } from "react";
import {
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnFiltersState,
  type SortingState,
} from "@tanstack/react-table";

export function AlertsTable({ data }: { data: Alert[] }) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");

  const table = useReactTable({
    data,
    columns: alertColumns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    state: {
      sorting,
      columnFilters,
      globalFilter,
    },
  });

  return (
    <>
      <AlertFilters
        statusFilter={columnFilters.find(f => f.id === "state")?.value as string}
        onStatusChange={(value) =>
          setColumnFilters([{ id: "state", value }])
        }
        searchQuery={globalFilter}
        onSearchChange={setGlobalFilter}
      />
      {/* Table render */}
    </>
  );
}
```

### Pattern 2: Polling with Pause on Hidden Tab
**What:** TanStack Query refetchInterval with automatic pause when tab is hidden
**When to use:** Real-time data that updates every 30-60 seconds but shouldn't hammer API when tab inactive
**Example:**
```typescript
// Source: TanStack Query Window Focus Refetching
// https://tanstack.com/query/v4/docs/framework/react/guides/window-focus-refetching

const { data: alerts } = api.alerts.list.useQuery(
  { organizationId },
  {
    enabled: Boolean(organizationId),
    refetchInterval: 30000, // 30 seconds
    refetchIntervalInBackground: false, // Pause when tab hidden
    refetchOnWindowFocus: true, // Resume on tab focus
  }
);

// React Query v5 uses visibilitychange event (not focus event)
// This means polling pauses automatically when tab is hidden
```

### Pattern 3: Optimistic Updates for User Actions
**What:** Immediately update UI when user acknowledges/resolves, rollback on error
**When to use:** User actions that rarely fail and benefit from instant feedback
**Example:**
```typescript
// Source: TanStack Query Optimistic Updates
// https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates

const acknowledgeMutation = api.alerts.acknowledge.useMutation({
  onMutate: async ({ alertId }) => {
    // Cancel outgoing refetches
    await queryClient.cancelQueries({ queryKey: ["alerts", "list"] });

    // Snapshot previous value
    const previousAlerts = queryClient.getQueryData(["alerts", "list"]);

    // Optimistically update
    queryClient.setQueryData(["alerts", "list"], (old: Alert[]) =>
      old.map(alert =>
        alert.id === alertId
          ? { ...alert, state: "acknowledged", acknowledgedAt: new Date() }
          : alert
      )
    );

    return { previousAlerts };
  },
  onError: (err, variables, context) => {
    // Rollback on error
    queryClient.setQueryData(["alerts", "list"], context.previousAlerts);
  },
  onSettled: () => {
    // Refetch to ensure consistency
    queryClient.invalidateQueries({ queryKey: ["alerts", "list"] });
  },
});
```

### Pattern 4: "X New Alerts" Banner
**What:** Show banner when new alerts arrive, click to refresh list
**When to use:** Polling scenarios where you want to notify user without disrupting scroll position
**Example:**
```typescript
// Source: UI notification patterns from Carbon Design System
// https://carbondesignsystem.com/patterns/notification-pattern/

export function NewAlertsBanner({ newCount, onRefresh }: Props) {
  if (newCount === 0) return null;

  return (
    <div
      className="sticky top-0 z-10 flex items-center justify-center gap-2 bg-primary p-2 text-primary-foreground cursor-pointer"
      onClick={onRefresh}
    >
      <InfoIcon className="size-4" />
      <span className="text-sm font-medium">
        {newCount} new {newCount === 1 ? "alert" : "alerts"}
      </span>
      <span className="text-xs">Click to refresh</span>
    </div>
  );
}

// Track new alerts between polling intervals
const [lastSeenTimestamp, setLastSeenTimestamp] = useState(new Date());
const newAlertsCount = alerts?.filter(
  a => new Date(a.createdAt) > lastSeenTimestamp
).length ?? 0;

const handleRefresh = () => {
  setLastSeenTimestamp(new Date());
  queryClient.invalidateQueries({ queryKey: ["alerts", "list"] });
};
```

### Pattern 5: Vertical Timeline for Events
**What:** Chronological list of events with icon, timestamp, and description
**When to use:** Audit logs, event history, activity feeds
**Example:**
```typescript
// Source: Flowbite React Timeline Component
// https://flowbite-react.com/docs/components/timeline

export function AlertTimeline({ events }: { events: TimelineEvent[] }) {
  return (
    <div className="space-y-4">
      {events.map((event, index) => (
        <div key={event.id} className="flex gap-4">
          {/* Vertical line */}
          <div className="flex flex-col items-center">
            <div className={cn(
              "flex size-8 items-center justify-center rounded-full border-2",
              event.type === "fired" && "border-red-500 bg-red-50",
              event.type === "acknowledged" && "border-yellow-500 bg-yellow-50",
              event.type === "resolved" && "border-green-500 bg-green-50"
            )}>
              <EventIcon type={event.type} className="size-4" />
            </div>
            {index < events.length - 1 && (
              <div className="h-full w-0.5 bg-border flex-1 mt-2" />
            )}
          </div>

          {/* Event content */}
          <div className="flex-1 pb-4">
            <div className="flex items-center justify-between">
              <p className="font-medium">{event.title}</p>
              <span className="text-muted-foreground text-sm">
                {formatDistanceToNow(event.timestamp, { addSuffix: true })}
              </span>
            </div>
            {event.description && (
              <p className="text-muted-foreground text-sm mt-1">
                {event.description}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
```

### Pattern 6: Severity Badge with Color Coding
**What:** Badge component with variants for each severity level
**When to use:** Displaying status/severity in tables, cards, headers
**Example:**
```typescript
// Source: PatternFly Status and Severity Patterns
// https://www.patternfly.org/patterns/status-and-severity/

const severityConfig = {
  critical: { variant: "destructive", icon: AlertTriangle, label: "Critical" },
  high: { variant: "destructive", icon: AlertCircle, label: "High" },
  medium: { variant: "outline", icon: AlertCircle, label: "Medium" },
  low: { variant: "secondary", icon: Info, label: "Low" },
  info: { variant: "secondary", icon: Info, label: "Info" },
} as const;

export function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  const config = severityConfig[severity];
  const Icon = config.icon;

  return (
    <Badge variant={config.variant} className="gap-1">
      <Icon className="size-3" />
      {config.label}
    </Badge>
  );
}
```

### Pattern 7: Debounced Search Input
**What:** Search input that delays filtering until user stops typing
**When to use:** Any search functionality to reduce computation/API calls
**Example:**
```typescript
// Source: Debouncing with React Hooks
// https://typeofnan.dev/debouncing-with-react-hooks/

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

// Usage in search input
export function SearchInput({ value, onChange }: Props) {
  const [localValue, setLocalValue] = useState(value);
  const debouncedValue = useDebounce(localValue, 300);

  useEffect(() => {
    onChange(debouncedValue);
  }, [debouncedValue, onChange]);

  return (
    <Input
      placeholder="Search alerts..."
      value={localValue}
      onChange={(e) => setLocalValue(e.target.value)}
    />
  );
}
```

### Anti-Patterns to Avoid
- **Manual setInterval for polling:** Use TanStack Query's refetchInterval instead. Manual intervals don't pause on hidden tabs and don't integrate with query lifecycle.
- **Filtering in tRPC endpoint:** Keep filtering client-side with TanStack Table. Alert list is small enough (<1000 items typically), client-side filtering is instant and reduces server load.
- **Custom debounce logic:** Use a proven hook pattern (useDebounce). Custom implementations often have bugs with cleanup/memory leaks.
- **Fetching audit log separately:** Include audit log in alert detail query. Reduces round trips and ensures consistency.
- **Wrapping row in Link component:** Use onClick with router.push() instead. Preserves button actions in columns without z-index hacks.

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Table filtering/sorting | Custom filter logic | TanStack Table getFilteredRowModel | Handles column + global filters, optimized, tested |
| Debounced input | Custom setTimeout cleanup | useDebounce hook pattern | Cleanup logic is subtle, easy to leak memory |
| Polling with pause | setInterval + visibilitychange listener | React Query refetchInterval | Automatic pause, integrates with query lifecycle |
| Optimistic updates | Manual state management | React Query onMutate callback | Handles rollback, race conditions, consistency |
| Timeline component | Custom vertical line layout | Shadcn/Flowbite timeline pattern | Layout tricky (flexbox + borders), accessibility |
| Severity color mapping | Inline color conditionals | Severity config object + CVA | Centralized, type-safe, consistent |
| Relative timestamps | Custom date math | date-fns formatDistanceToNow | Handles edge cases, i18n, updates |

**Key insight:** Alert management UI has well-established patterns for filtering, polling, and optimistic updates. TanStack Table and TanStack Query handle 90% of the complexity if used correctly. Custom solutions for these problems lead to bugs around edge cases (empty states, error handling, race conditions, memory leaks).

## Common Pitfalls

### Pitfall 1: Polling Continues When Tab Hidden
**What goes wrong:** Polling every 30 seconds even when user switched tabs, wasting API calls and battery
**Why it happens:** Default refetchInterval doesn't pause automatically
**How to avoid:** Set refetchIntervalInBackground: false in query options
**Warning signs:** Network tab shows requests continuing when tab is hidden

### Pitfall 2: Optimistic Update Without Rollback
**What goes wrong:** User clicks acknowledge, UI updates, mutation fails silently, UI shows wrong state
**Why it happens:** onMutate updates cache but no onError rollback handler
**How to avoid:** Always return previous state from onMutate, restore in onError, invalidate in onSettled
**Warning signs:** UI state doesn't match server after mutation errors

### Pitfall 3: Global Filter Not Searching Expected Fields
**What goes wrong:** User searches for alert title, no results appear even though title matches
**Why it happens:** TanStack Table global filter only searches accessor keys by default, not nested fields
**How to avoid:** Implement custom globalFilterFn or use filterFn on column definitions
**Warning signs:** Search works for some fields but not others

### Pitfall 4: Table Re-renders on Every Keystroke
**What goes wrong:** Typing in search input causes entire table to re-render, feels laggy
**Why it happens:** No debouncing, filter state updates trigger immediate re-render
**How to avoid:** Debounce search input (300ms delay), use React.memo on table rows
**Warning signs:** Typing in search feels slow, DevTools shows constant re-renders

### Pitfall 5: Memory Leak from Uncleared Intervals
**What goes wrong:** Component unmounts but polling continues, memory usage grows
**Why it happens:** Custom setInterval without cleanup in useEffect return
**How to avoid:** Use React Query's refetchInterval (handles cleanup) or return cleanup function from useEffect
**Warning signs:** Network requests continue after navigating away, memory profiler shows growing heap

### Pitfall 6: Status Filter Doesn't Clear on Tab Change
**What goes wrong:** User filters to "Firing", clicks "All" tab, but filter stays active
**Why it happens:** Tab click doesn't clear column filter state
**How to avoid:** Tab onClick should setColumnFilters appropriately (empty for "All", specific value for others)
**Warning signs:** Tab active state doesn't match visible data

### Pitfall 7: Large Datasets Cause Slow Filtering
**What goes wrong:** Filtering >10,000 alerts takes seconds, UI freezes
**Why it happens:** Client-side filtering with getFilteredRowModel on huge dataset
**How to avoid:** Switch to server-side filtering if >1,000 alerts expected, or use pagination
**Warning signs:** Input lag when typing in search, table render time >100ms

### Pitfall 8: Timeline Events Not Sorted
**What goes wrong:** Events appear in random order, not chronological
**Why it happens:** Audit log query doesn't order by timestamp, or frontend doesn't sort
**How to avoid:** Order by createdAt DESC in tRPC query, or sort in frontend before rendering
**Warning signs:** "Resolved" event appears before "Acknowledged" event

### Pitfall 9: Query Invalidation Race Condition
**What goes wrong:** User clicks acknowledge, sees optimistic update, then UI flickers back to old state briefly
**Why it happens:** invalidateQueries refetch overlaps with optimistic update
**How to avoid:** Use cancelQueries in onMutate to prevent race, await settled before invalidating
**Warning signs:** Brief flash of old state after mutation succeeds

### Pitfall 10: Badge Variant Mismatch
**What goes wrong:** Critical alerts show with secondary styling, hard to distinguish from info alerts
**Why it happens:** Badge variant prop doesn't map correctly to severity enum values
**How to avoid:** Use severity config object mapping enum values to variants, type-safe
**Warning signs:** Visual hierarchy unclear, critical alerts not visually prominent

## Code Examples

Verified patterns from official sources:

### Alert List Page Structure
```typescript
// Source: Next.js App Router conventions
// https://nextjs.org/docs/app/getting-started/linking-and-navigating

// src/app/(authenticated)/alerts/page.tsx
import { type Metadata } from "next";
import { AlertsPageContent } from "./_components/alerts-page-content";

export const metadata: Metadata = {
  title: "Alerts",
  description: "View and manage alerts",
};

export default function AlertsPage() {
  return <AlertsPageContent />;
}
```

### Alert Filters Component (Tabs + Search)
```typescript
// Source: Radix UI Tabs + TanStack Table
// https://www.radix-ui.com/primitives/docs/components/tabs

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

type AlertStatus = "all" | "firing" | "acknowledged" | "resolved";

export function AlertFilters({
  statusFilter,
  onStatusChange,
  searchQuery,
  onSearchChange,
}: {
  statusFilter: AlertStatus;
  onStatusChange: (status: AlertStatus) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <Tabs value={statusFilter} onValueChange={onStatusChange}>
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="firing">Firing</TabsTrigger>
          <TabsTrigger value="acknowledged">Acknowledged</TabsTrigger>
          <TabsTrigger value="resolved">Resolved</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="relative w-full sm:w-64">
        <Search className="absolute left-2 top-2.5 size-4 text-muted-foreground" />
        <Input
          placeholder="Search alerts..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-8"
        />
      </div>
    </div>
  );
}
```

### Alert Column Definitions
```typescript
// Source: TanStack Table Column Definitions
// https://tanstack.com/table/latest/docs/framework/react/examples/filters

import { type ColumnDef } from "@tanstack/react-table";
import { formatDistanceToNow } from "date-fns";

export type AlertListItem = {
  id: string;
  state: "firing" | "acknowledged" | "resolved";
  severity: "critical" | "high" | "medium" | "low" | "info";
  alertname: string;
  source: string;
  firstSeenAt: Date;
  labels: Record<string, string>;
};

export const alertColumns: ColumnDef<AlertListItem>[] = [
  {
    accessorKey: "state",
    header: "Status",
    cell: ({ row }) => <StatusDot status={row.getValue("state")} />,
    filterFn: (row, columnId, filterValue) => {
      if (filterValue === "all") return true;
      return row.getValue(columnId) === filterValue;
    },
  },
  {
    accessorKey: "severity",
    header: "Severity",
    cell: ({ row }) => <SeverityBadge severity={row.getValue("severity")} />,
  },
  {
    accessorKey: "alertname",
    header: "Title",
    cell: ({ row }) => (
      <div className="font-medium">{row.getValue("alertname")}</div>
    ),
  },
  {
    accessorKey: "source",
    header: "Source",
    cell: ({ row }) => (
      <span className="text-muted-foreground text-sm">
        {row.getValue("source")}
      </span>
    ),
  },
  {
    accessorKey: "firstSeenAt",
    header: "Time",
    cell: ({ row }) => {
      const date = row.getValue("firstSeenAt") as Date;
      return (
        <span className="text-muted-foreground text-sm">
          {formatDistanceToNow(date, { addSuffix: true })}
        </span>
      );
    },
  },
];
```

### Alert Detail with Timeline
```typescript
// Source: Combining audit log pattern with timeline UI
// Based on existing codebase patterns + Flowbite timeline

export function AlertDetailContent({ alertId, organizationId }: Props) {
  const { data: alert } = api.alerts.get.useQuery(
    { id: alertId, organizationId },
    { enabled: Boolean(organizationId) }
  );

  const { data: auditLog } = api.alerts.getAuditLog.useQuery(
    { alertId, organizationId },
    { enabled: Boolean(alertId) }
  );

  if (!alert) return <Skeleton />;

  const timelineEvents = buildTimeline(alert, auditLog ?? []);

  return (
    <div className="space-y-6">
      {/* Header with actions */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">{alert.alertname}</h1>
          <div className="flex items-center gap-2 mt-2">
            <StatusDot status={alert.state} />
            <SeverityBadge severity={alert.severity} />
          </div>
        </div>
        <AlertActions alertId={alertId} currentState={alert.state} />
      </div>

      {/* Context section */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Source</CardTitle>
          </CardHeader>
          <CardContent>
            <p>{alert.source}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Labels</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              {Object.entries(alert.labels).map(([key, value]) => (
                <div key={key} className="flex gap-2">
                  <span className="text-muted-foreground">{key}:</span>
                  <span className="font-mono text-sm">{value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <AlertTimeline events={timelineEvents} />
        </CardContent>
      </Card>
    </div>
  );
}
```

### Acknowledge/Resolve Actions
```typescript
// Source: Optimistic updates + Toast feedback
// https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates

import { toast } from "sonner";

export function AlertActions({
  alertId,
  currentState,
}: {
  alertId: string;
  currentState: "firing" | "acknowledged" | "resolved";
}) {
  const queryClient = useQueryClient();

  const acknowledgeMutation = api.alerts.acknowledge.useMutation({
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["alerts", "get"] });
      const previous = queryClient.getQueryData(["alerts", "get", alertId]);

      queryClient.setQueryData(["alerts", "get", alertId], (old: Alert) => ({
        ...old,
        state: "acknowledged",
        acknowledgedAt: new Date(),
      }));

      return { previous };
    },
    onError: (err, vars, context) => {
      queryClient.setQueryData(["alerts", "get", alertId], context.previous);
      toast.error("Failed to acknowledge alert");
    },
    onSuccess: () => {
      toast.success("Alert acknowledged");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["alerts"] });
    },
  });

  const resolveMutation = api.alerts.resolve.useMutation({
    // Similar optimistic update pattern
  });

  if (currentState === "resolved") {
    return (
      <Badge variant="outline" className="text-green-600">
        Resolved
      </Badge>
    );
  }

  return (
    <div className="flex gap-2">
      {currentState === "firing" && (
        <Button
          onClick={() => acknowledgeMutation.mutate({ alertId })}
          disabled={acknowledgeMutation.isPending}
        >
          Acknowledge
        </Button>
      )}
      <Button
        variant="destructive"
        onClick={() => {
          const comment = prompt("Resolution comment (optional):");
          resolveMutation.mutate({ alertId, comment: comment || "" });
        }}
        disabled={resolveMutation.isPending}
      >
        Resolve
      </Button>
    </div>
  );
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| React Query v3 `refetch()` | React Query v5 `refetchInterval` | v4 (2022) | Built-in polling, automatic cleanup |
| Manual focus event listener | visibilitychange event | React Query v5 (2023) | Fewer unwanted refetches, better UX |
| Custom debounce with setTimeout | useDebounce hook pattern | Community standard (2020+) | Cleanup handled correctly |
| Inline filter logic | TanStack Table getFilteredRowModel | TanStack Table v8 (2022) | Optimized, composable filters |
| Custom optimistic state | React Query onMutate callback | React Query v3 (2020) | Standardized, handles rollback |
| Toast messages for all feedback | Optimistic UI + toast only on error | Modern UX pattern (2023+) | Instant feedback, less noise |

**Deprecated/outdated:**
- **setInterval for polling:** Use React Query refetchInterval instead. Manual intervals don't integrate with component lifecycle.
- **react-query-devtools v3:** Now @tanstack/react-query-devtools in v5. Package rename with TypeScript improvements.
- **Column filtering with match-sorter-utils:** TanStack Table v8 has built-in fuzzy filtering. match-sorter is slow with large datasets.

## Open Questions

Things that couldn't be fully resolved:

1. **Should search be debounced or instant?**
   - What we know: Instant search is standard for <1000 items, debouncing recommended for larger datasets
   - What's unclear: Exact alert count expected in production. Phase requirements don't specify dataset size.
   - Recommendation: Implement debounced search (300ms) to be safe. If feels slow in testing, remove debounce.

2. **Should "new alerts" banner auto-dismiss after X seconds?**
   - What we know: Twitter-style banner requires click to dismiss, maintains scroll position
   - What's unclear: Whether auto-dismiss is better UX or if explicit click is preferred
   - Recommendation: Require click to dismiss. Gives user control, prevents banner from disappearing before they notice.

3. **Should resolved alerts be hidden by default?**
   - What we know: Status tabs allow filtering, "All" shows everything
   - What's unclear: Whether default view should be "All" or "Firing"
   - Recommendation: Default to "Firing" tab. Most common use case is viewing active alerts.

4. **Should pagination be implemented now or deferred?**
   - What we know: TanStack Table supports pagination, <1000 alerts works fine without it
   - What's unclear: Whether pagination should be part of initial implementation
   - Recommendation: Defer pagination. Add if performance becomes issue. Requirements don't mention it.

5. **Should alert detail page show related alerts (same incident)?**
   - What we know: Alerts have incidentKey for grouping
   - What's unclear: Whether grouping/correlation should be in this phase or later
   - Recommendation: Single alert view for now. Alert grouping is a separate feature (likely Phase 9+).

## Sources

### Primary (HIGH confidence)
- TanStack React Table Column Filtering Guide - https://tanstack.com/table/v8/docs/guide/column-filtering
- TanStack React Table Global Filtering Guide - https://tanstack.com/table/latest/docs/guide/global-filtering
- TanStack Query useQuery Reference - https://tanstack.com/query/v4/docs/framework/react/reference/useQuery
- TanStack Query Optimistic Updates Guide - https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates
- TanStack Query Window Focus Refetching - https://tanstack.com/query/v4/docs/framework/react/guides/window-focus-refetching
- TanStack Query Invalidation Guide - https://tanstack.com/query/v5/docs/framework/react/guides/query-invalidation
- Next.js App Router Linking and Navigating - https://nextjs.org/docs/app/getting-started/linking-and-navigating
- shadcn/ui Badge Component - https://ui.shadcn.com/docs/components/badge
- shadcn/ui Tabs Component - https://ui.shadcn.com/docs/components/tabs
- shadcn/ui Skeleton Component - https://ui.shadcn.com/docs/components/skeleton

### Secondary (MEDIUM confidence)
- PatternFly Status and Severity Patterns - https://www.patternfly.org/patterns/status-and-severity/
- Carbon Design System Status Indicators - https://carbondesignsystem.com/patterns/status-indicator-pattern/
- Flowbite React Timeline Component - https://flowbite-react.com/docs/components/timeline
- TkDodo's Practical React Query - https://tkdodo.eu/blog/practical-react-query
- TkDodo's Concurrent Optimistic Updates - https://tkdodo.eu/blog/concurrent-optimistic-updates-in-react-query
- TypeOfNaN Debouncing with React Hooks - https://typeofnan.dev/debouncing-with-react-hooks/

### Tertiary (LOW confidence - WebSearch only)
- Medium: Debounce Your Search React Input Optimization - https://medium.com/nerd-for-tech/debounce-your-search-react-input-optimization-fd270a8042b
- DEV Community: Interval fetching with react-query - https://dev.to/allanloji/long-polling-with-react-query-7gl
- Borstch: Global and Fuzzy Filtering Strategies in React TanStack Table - https://borstch.com/blog/development/global-and-fuzzy-filtering-strategies-in-react-tanstack-table

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All libraries already in package.json, versions confirmed
- Architecture: HIGH - Patterns verified from official TanStack docs, existing codebase patterns
- Pitfalls: MEDIUM - Based on GitHub discussions and community articles, some from experience
- Timeline UI: MEDIUM - Pattern verified from multiple component libraries, not TanStack official

**Research date:** 2026-01-31
**Valid until:** 2026-03-02 (30 days - TanStack libraries stable, React Query v5 mature)

**Key assumptions:**
- Alert count expected to be <1,000 items (client-side filtering viable)
- 30-second polling latency acceptable (per requirements)
- Optimistic updates acceptable for acknowledge/resolve (actions rarely fail)
- No real-time WebSocket connection available or needed
