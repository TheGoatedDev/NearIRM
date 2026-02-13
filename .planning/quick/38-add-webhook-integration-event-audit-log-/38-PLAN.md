---
phase: quick-38
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/server/api/routers/integrations.ts
  - src/app/(dashboard)/dashboard/settings/_components/integration-event-log.tsx
  - src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx
autonomous: true
must_haves:
  truths:
    - "User can open an event log for any integration from its card"
    - "Event log shows all alerts received through that integration with timestamps and status"
    - "Event log shows audit trail entries (created, deduplicated, acknowledged, resolved, etc.) for each alert"
    - "Events are ordered newest-first and paginated via cursor for large volumes"
  artifacts:
    - path: "src/server/api/routers/integrations.ts"
      provides: "eventLog query endpoint"
      contains: "eventLog"
    - path: "src/app/(dashboard)/dashboard/settings/_components/integration-event-log.tsx"
      provides: "Event log sheet component"
      exports: ["IntegrationEventLog"]
    - path: "src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx"
      provides: "Updated card with View Events button"
      contains: "IntegrationEventLog"
  key_links:
    - from: "integration-event-log.tsx"
      to: "integrations.eventLog"
      via: "tRPC useInfiniteQuery"
      pattern: "api\\.integrations\\.eventLog"
    - from: "integration-card.tsx"
      to: "integration-event-log.tsx"
      via: "component import"
      pattern: "IntegrationEventLog"
---

<objective>
Add an event/audit log view to each integration card so users can debug webhook events flowing through their integrations.

Purpose: When debugging alert ingestion issues, users need to see what events arrived at each integration, whether they were deduplicated, what state transitions occurred, and any errors. Currently this data exists in the database (alerts + alert_audit_log tables) but has no UI for viewing per-integration.

Output: A "View Events" button on each integration card that opens a sheet showing a chronological log of all webhook events for that integration, including alert creation, deduplication, state changes, and escalation routing.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@prisma/app.prisma
@src/server/api/routers/integrations.ts
@src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx
@src/app/(dashboard)/dashboard/settings/integrations/page.tsx
@src/app/(dashboard)/dashboard/alerts/[id]/_components/alert-timeline.tsx
@src/server/alerts/worker.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add eventLog tRPC query to integrations router</name>
  <files>src/server/api/routers/integrations.ts</files>
  <action>
Add a new `eventLog` query to the `integrationsRouter` that fetches a paginated list of events for a given integration.

The query should:
1. Use `orgGuard` (read-only, no subscription needed)
2. Accept input: `{ organizationId: string, integrationId: string, cursor?: string, limit?: number }` where cursor is the last alertAuditLog ID for cursor-based pagination, limit defaults to 50
3. Query `alertAuditLog` via a join through the `alert` table:
   - Find all `alertAuditLog` entries where the associated `alert.integrationId` matches the input `integrationId` AND `alert.organizationId` matches `input.organizationId`
   - Use Prisma's nested `where`: `ctx.db.alertAuditLog.findMany({ where: { alert: { integrationId: input.integrationId, organizationId: input.organizationId } }, ... })`
   - Order by `createdAt: "desc"` (newest first)
   - Take `limit + 1` to determine if there's a next page
   - If `cursor` provided, use Prisma cursor: `cursor: { id: input.cursor }, skip: 1`
   - Include the alert relation with select: `{ id: true, alertname: true, severity: true, state: true, incidentKey: true }`
   - Include the actor relation with select: `{ id: true, name: true }`
4. Return shape: `{ events: Array<{ id, action, metadata (parsed from JSON string to object), createdAt, alert: { id, alertname, severity, state, incidentKey }, actor: { id, name } | null }>, nextCursor: string | undefined }`
5. Parse the `metadata` field from JSON string to object for each entry before returning (it's stored as `JSON.stringify(...)` text). Use a try/catch around `JSON.parse` with fallback to `null`.

Do NOT create a new Prisma model. Leverage the existing `AlertAuditLog` model which already has an `alert` relation, and `Alert` already has `integrationId`.
  </action>
  <verify>Run `pnpm typecheck` to confirm no type errors in the router.</verify>
  <done>The `integrations.eventLog` query returns paginated audit log entries for a given integration, including alert metadata and actor info.</done>
</task>

<task type="auto">
  <name>Task 2: Create IntegrationEventLog sheet component and wire into integration card</name>
  <files>
    src/app/(dashboard)/dashboard/settings/_components/integration-event-log.tsx
    src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx
  </files>
  <action>
**Create `integration-event-log.tsx`:**

A client component that renders a Sheet (from `@/components/ui/sheet`) showing the event log for an integration.

Props: `{ integrationId: string, integrationName: string, organizationId: string, open: boolean, onOpenChange: (open: boolean) => void }`

Implementation:
1. Use `api.integrations.eventLog.useInfiniteQuery` with `getNextPageParam: (lastPage) => lastPage.nextCursor`, enabled only when `open` is true
2. Sheet content layout:
   - SheetHeader with title "[integrationName] Event Log" and description "Recent webhook events and audit trail"
   - ScrollArea containing the event list
   - Each event rendered as a compact row showing:
     - Left: colored dot based on action type (use similar color mapping as alert-timeline.tsx: green for resolved/acknowledged, red for created/fired, blue for notification/escalation, yellow for deduplicated, gray for others)
     - Middle: action name (formatted: replace underscores with spaces, title-case), alert name as secondary text, and relevant metadata snippet (e.g., occurrenceCount for dedup, severity for created, error for failures)
     - Right: relative timestamp using `formatDistanceToNow` from date-fns
   - "Load more" button at the bottom when `hasNextPage` is true, using `fetchNextPage`
   - Loading skeleton when `isLoading`
   - Empty state: "No events recorded yet" when no events exist
3. Import from existing Shadcn components: Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, ScrollArea, Button, Skeleton, Badge
4. Use Tailwind for styling. Follow Biome sorted imports convention.
5. Action-to-color mapping function:
   - "alert_created" -> red-500
   - "alert_deduplicated" -> amber-500
   - "alert_acknowledged" -> green-500
   - "alert_resolved", "alert_auto_resolved" -> emerald-500
   - "escalation_started", "alert_matched_policy" -> purple-500
   - "alert_suppressed" -> gray-500
   - anything with "failed" or "error" -> red-600
   - default -> blue-500

**Update `integration-card.tsx`:**

1. Import `IntegrationEventLog` from `./integration-event-log`
2. Import `FileText` (or `ScrollText`) icon from lucide-react
3. Add state: `const [eventLogOpen, setEventLogOpen] = useState(false)`
4. Add a "View Events" button in the CardFooter, next to the existing "Test" Popover button:
   ```tsx
   <Button size="sm" variant="outline" onClick={() => setEventLogOpen(true)}>
     <ScrollText className="size-4" />
     Events
   </Button>
   ```
5. Render `<IntegrationEventLog>` at the bottom of the component (inside the fragment, after the AlertDialog components):
   ```tsx
   <IntegrationEventLog
     integrationId={integration.id}
     integrationName={integration.name}
     organizationId={organizationId}
     open={eventLogOpen}
     onOpenChange={setEventLogOpen}
   />
   ```

Make sure to sort imports per Biome rules (run `pnpm check:write` after).
  </action>
  <verify>
Run `pnpm typecheck` to confirm no type errors across both files.
Run `pnpm check:write` to auto-fix any Biome lint/formatting issues.
Run `pnpm build` to confirm the production build succeeds.
  </verify>
  <done>
Each integration card has an "Events" button that opens a sheet showing paginated, color-coded event history for that integration. Events show action type, alert name, metadata snippets, and relative timestamps. The sheet supports infinite scroll pagination via "Load more".
  </done>
</task>

</tasks>

<verification>
- `pnpm typecheck` passes with no errors
- `pnpm check` passes with no lint errors
- `pnpm build` succeeds
- Integration cards show "Events" button alongside existing "Test" button
- Clicking "Events" opens a sheet with event log entries
- Events display action, alert name, timestamp, and metadata
- Scrolling/loading more works when there are >50 events
- Empty state shows when integration has no events
</verification>

<success_criteria>
Users can click "Events" on any integration card to see a chronological debug log of all webhook events processed through that integration, including alert creation, deduplication, state changes, escalation routing, and errors, with infinite scroll pagination.
</success_criteria>

<output>
After completion, create `.planning/quick/38-add-webhook-integration-event-audit-log-/38-SUMMARY.md`
</output>
