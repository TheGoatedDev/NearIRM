# Technology Stack: v1.1 Frontend UI Integration

**Project:** NIR-IRM v1.1 Frontend
**Researched:** 2026-01-30
**Scope:** Additional libraries needed for IRM dashboard UI (forms, tables, real-time)

## Executive Summary

The existing stack (Next.js 16, React 19, tRPC v11, React Query v5, shadcn/ui, Tailwind CSS v4) is SOLID. The v1.1 frontend needs only THREE targeted additions:

1. **react-hook-form + @hookform/resolvers** - Complex policy/schedule forms with nested arrays
2. **@tanstack/react-table** - Alert lists with filtering/sorting
3. **date-fns** (already present) - No additional date libraries needed

Everything else already exists or can be built with current primitives.

## Required Additions

### Forms: react-hook-form Ecosystem

| Package | Version | Purpose | Integration Point |
|---------|---------|---------|------------------|
| `react-hook-form` | `^7.71.1` | Form state management for complex policy/schedule configuration | Works with existing shadcn/ui primitives |
| `@hookform/resolvers` | `^5.2.2` | Zod schema validation integration | Connects to existing Zod v4.3.6 |

**Why react-hook-form:**
- Official shadcn/ui recommendation (documented at ui.shadcn.com/docs/forms/react-hook-form)
- `useFieldArray` hook handles dynamic policy steps and escalation chains elegantly
- Minimal re-renders critical for complex forms (policy with 5+ steps, each with conditions)
- Already uses Zod for tRPC schemas, same validation approach
- Subscription-based updates prevent full form re-renders on single field changes

**Integration pattern:**
```typescript
// Policy step array form
const { control, handleSubmit } = useForm({
  resolver: zodResolver(policySchema),
  defaultValues: { steps: [{ teamId: '', timeout: 300 }] }
});

const { fields, append, remove } = useFieldArray({
  control,
  name: "steps"
});

// Use existing shadcn/ui primitives: Input, Select, Label
```

**Alternative considered:** TanStack Form v0.x - Rejected because react-hook-form has mature ecosystem, better TypeScript inference, and proven shadcn/ui patterns. TanStack Form is still pre-v1.

### Tables: @tanstack/react-table

| Package | Version | Purpose | Integration Point |
|---------|---------|---------|------------------|
| `@tanstack/react-table` | `^8.21.3` | Alert list filtering, sorting, pagination | Works with shadcn/ui Table primitives |

**Why @tanstack/react-table:**
- Headless design matches shadcn/ui philosophy (you own the markup)
- Built-in column filtering, global filtering, sorting, pagination
- Server-side data integration via controlled state + React Query
- Same TanStack ecosystem as existing React Query v5
- Lightweight core (33KB), features are tree-shakable

**Integration pattern:**
```typescript
// Alert list with server-side filtering
const [sorting, setSorting] = useState([]);
const [columnFilters, setColumnFilters] = useState([]);

// tRPC query with table state
const { data } = api.alerts.list.useQuery({
  sorting,
  filters: columnFilters,
  pagination: { pageIndex, pageSize }
});

// TanStack Table manages UI state only
const table = useReactTable({
  data: data?.alerts ?? [],
  columns: alertColumns,
  state: { sorting, columnFilters },
  onSortingChange: setSorting,
  onColumnFiltersChange: setColumnFilters,
  getCoreRowModel: getCoreRowModel(),
  getSortedRowModel: getSortedRowModel(),
  getFilteredRowModel: getFilteredRowModel(),
});

// Render with existing shadcn/ui Table components
```

**Alternative considered:** Custom table with manual filtering - Rejected because TanStack Table provides battle-tested state management for complex filtering (severity + status + date range). Building this manually risks bugs and poor performance.

### Date/Time Handling: Existing + Community Component

| Package | Version | Purpose | Notes |
|---------|---------|---------|-------|
| `date-fns` | `^4.1.0` | Date manipulation | Already installed |
| `date-fns-tz` | `^3.2.0` | Timezone support | Already installed |

**For date/time pickers:** Use shadcn/ui community datetime picker pattern (no new dependencies needed):
- Official shadcn/ui Date Picker (Popover + Calendar) for date selection
- Add time input fields using existing Input component
- Community pattern at shadcnui-expansions.typeart.cc/docs/datetime-picker shows 12h/24h formats
- Schedule rotation times are simple (weekly rotations, start time), don't need complex calendar UI

**Why NO react-day-picker upgrade:**
- Current date-fns handles all schedule logic (rotation resolution, shift calculations)
- shadcn/ui Calendar component already uses react-day-picker internally
- Schedule forms need time inputs (HH:MM), not datetime pickers
- AVOID overengineering - time input + existing Calendar is sufficient

## Real-Time Updates: Already Solved

**NO additional libraries needed.** React Query v5 (already installed) provides THREE real-time strategies:

### Strategy 1: Polling with refetchInterval

```typescript
// Active alerts auto-refresh every 30 seconds
const { data } = api.alerts.active.useQuery(undefined, {
  refetchInterval: 30000,
  refetchIntervalInBackground: false // Pause when tab hidden
});
```

**Use for:** Alert list, on-call schedule display

### Strategy 2: Window Focus Refetching (Default)

```typescript
// Already configured in src/trpc/query-client.ts
// Refetches stale queries when user returns to tab
```

**Use for:** All dashboard data (existing 30s staleTime config is good)

### Strategy 3: Manual Invalidation on Mutations

```typescript
// After acknowledging alert
const acknowledgeMutation = api.alerts.acknowledge.useMutation({
  onSuccess: () => {
    utils.alerts.active.invalidate();
    utils.alerts.detail.invalidate();
  }
});
```

**Use for:** Immediate updates after user actions

**Why NO WebSocket/SSE:**
- Alert volume is low (incidents, not logs)
- 30-second polling is acceptable for IRM (not chat)
- Adds deployment complexity (sticky sessions, connection management)
- Can add in v2 if customers demand sub-second updates
- PagerDuty itself uses polling for web dashboard

## Visualization: Use Existing Primitives

### Alert Status Badges

**Use existing:** `src/components/ui/badge.tsx` with custom variants

```typescript
// Add to badge.tsx variants
const badgeVariants = cva(
  "...",
  {
    variants: {
      variant: {
        // ... existing variants
        critical: "bg-red-600 text-white",
        warning: "bg-yellow-500 text-black",
        info: "bg-blue-500 text-white"
      }
    }
  }
)
```

**Why NO new library:** Badge component already uses CVA (class-variance-authority), adding variants is trivial

### Alert Severity Indicators

**Use existing:** Lucide icons + Badge combinations

```tsx
<Badge variant="critical">
  <AlertCircle className="h-3 w-3 mr-1" />
  Critical
</Badge>
```

**Why NO recharts/tremor:** IRM dashboard needs status indicators, not charts. Metrics (MTTR, acknowledgment time) are better shown as cards with numbers, not graphs. Save charting for v2 analytics features.

### Empty States

**Use existing:** Alert component + Lucide icons

```tsx
<Alert>
  <InfoIcon className="h-4 w-4" />
  <AlertTitle>No active alerts</AlertTitle>
  <AlertDescription>
    All systems operational. You'll be notified when alerts arrive.
  </AlertDescription>
</Alert>
```

## Installation

```bash
# Forms
pnpm add react-hook-form @hookform/resolvers

# Tables
pnpm add @tanstack/react-table
```

## Integration Checklist

- [ ] Add react-hook-form to policy configuration page (steps array)
- [ ] Add react-hook-form to schedule rotation page (team members array)
- [ ] Add @tanstack/react-table to alert list page
- [ ] Configure table server-side filtering with tRPC
- [ ] Add refetchInterval to active alerts query
- [ ] Add custom Badge variants for alert severity
- [ ] Build datetime input component using Input + Calendar

## What NOT to Add

### Rejected: State Management Libraries

**NO Redux, Zustand, Jotai:**
- React Query already manages server state (alerts, policies, schedules)
- React Context sufficient for UI state (sidebar collapse, theme)
- Forms managed by react-hook-form
- No global client state needed

### Rejected: Animation Libraries

**NO Framer Motion, React Spring:**
- Tailwind CSS already includes animation utilities (tw-animate-css installed)
- shadcn/ui components have built-in transitions
- IRM dashboard needs clarity, not flashiness
- Avoid bundle bloat

### Rejected: Charting Libraries

**NO Recharts, Chart.js, Victory:**
- v1.1 scope is CRUD, not analytics
- Metrics can be shown as numbers in cards
- Defer to v2 when customers request trends/graphs
- Keep bundle size lean

### Rejected: Additional Date Libraries

**NO moment.js, dayjs, luxon:**
- date-fns already installed and sufficient
- Moment.js deprecated
- Schedule logic uses date-fns successfully in v1.0 backend

### Rejected: Toast Alternatives

**NO react-hot-toast:**
- Sonner already installed and working
- Don't duplicate notification systems

### Rejected: Icon Libraries

**NO react-icons, heroicons:**
- Lucide already installed (0.562.0)
- Consistent icon style across app
- Lucide has 1000+ icons (sufficient)

## Confidence Assessment

| Decision | Confidence | Source |
|----------|-----------|--------|
| react-hook-form | HIGH | Official shadcn/ui docs, npm version verified |
| @hookform/resolvers | HIGH | Official integration for Zod, npm version verified |
| @tanstack/react-table | HIGH | TanStack ecosystem consistency, npm version verified |
| NO additional date libs | HIGH | date-fns/date-fns-tz already cover all use cases |
| Polling vs WebSocket | MEDIUM | Assumption based on IRM domain, validate with users |
| NO charting in v1.1 | MEDIUM | Based on stated scope, may need adjustment |

## Sources

**Official Documentation:**
- [shadcn/ui Form Component](https://ui.shadcn.com/docs/components/form)
- [shadcn/ui React Hook Form Guide](https://ui.shadcn.com/docs/forms/react-hook-form)
- [TanStack Table v8 Documentation](https://tanstack.com/table/latest)
- [TanStack Query v5 Documentation](https://tanstack.com/query/latest)
- [React Hook Form Official Documentation](https://react-hook-form.com/)

**Package Versions (verified 2026-01-30):**
- react-hook-form: 7.71.1 (via npm)
- @hookform/resolvers: 5.2.2 (via npm)
- @tanstack/react-table: 8.21.3 (via npm)
- @tanstack/react-query: 5.90.18 (already installed)
- zod: 4.3.6 (already installed)

**Community Resources:**
- [Building Robust Forms in shadcn UI with React Hook Form](https://medium.com/@enayetflweb/building-robust-forms-in-shadcn-ui-with-react-hook-form-407106c84862)
- [Advanced React Hook Form with Zod and Shadcn](https://wasp.sh/blog/2025/01/22/advanced-react-hook-form-zod-shadcn)
- [TanStack Table React Query Integration Discussion](https://github.com/TanStack/table/discussions/2193)
- [React Hook Form useFieldArray Documentation](https://react-hook-form.com/docs/usefieldarray)
- [shadcn/ui Nested Fields Discussion](https://github.com/shadcn-ui/ui/discussions/2807)
- [TanStack Query Polling Guide](https://medium.com/@soodakriti45/tanstack-query-mastering-polling-ee11dc3625cb)
- [shadcn/ui Badge Component Variants](https://ui.shadcn.com/docs/components/badge)
- [shadcnui-expansions datetime-picker](https://shadcnui-expansions.typeart.cc/docs/datetime-picker)
- [Incident Management Dashboard UI Patterns](https://www.boldbi.com/dashboard-examples/support/incident-management-dashboard/)

---

**Bottom line:** The existing stack is 95% complete. Add react-hook-form for complex forms, @tanstack/react-table for alert lists, and build everything else with current primitives. Resist the urge to add "nice-to-have" libraries.
