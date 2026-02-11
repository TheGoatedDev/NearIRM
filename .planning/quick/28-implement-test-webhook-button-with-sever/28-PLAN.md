---
phase: quick-28
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/server/api/routers/integrations.ts
  - src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx
autonomous: true
must_haves:
  truths:
    - "User can click Test on an integration card and select a severity level"
    - "Clicking send dispatches a test alert through the integration's own webhook endpoint"
    - "User sees success/error feedback via toast notification"
  artifacts:
    - path: "src/server/api/routers/integrations.ts"
      provides: "sendTest mutation"
      contains: "sendTest"
    - path: "src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx"
      provides: "Test button with severity selector popover"
      contains: "sendTest"
  key_links:
    - from: "src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx"
      to: "api.integrations.sendTest"
      via: "tRPC mutation hook"
      pattern: "api\\.integrations\\.sendTest"
    - from: "src/server/api/routers/integrations.ts"
      to: "/api/webhooks/{type}/{integrationId}"
      via: "internal fetch to own webhook endpoint"
      pattern: "fetch.*api/webhooks"
---

<objective>
Implement test webhook button with severity selection for integration cards.

Purpose: Allow users to verify their integration's full alert processing pipeline (webhook ingestion -> queue -> processing -> notification delivery) by sending a test alert with a chosen severity.
Output: Working test button on each integration card with severity dropdown and backend mutation.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/server/api/routers/integrations.ts
@src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx
@src/server/alerts/schemas.ts
@src/server/alerts/auth.ts
@src/app/api/webhooks/generic/[integrationId]/route.ts
@src/app/api/webhooks/grafana/[integrationId]/route.ts
@src/app/api/webhooks/signoz/[integrationId]/route.ts
@src/server/db/schema/integrations.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add sendTest mutation to integrations router</name>
  <files>src/server/api/routers/integrations.ts</files>
  <action>
Add a `sendTest` mutation to the integrations router using `orgGuardWithSubscription` (matches the target.sendTest pattern). Input schema: `{ organizationId: string, id: string, severity: enum("critical","high","medium","low","info") }`.

Implementation:
1. Fetch the integration by id + organizationId (verify ownership, same pattern as regenerateKey).
2. Throw NOT_FOUND if missing, BAD_REQUEST if `isEnabled` is false.
3. Retrieve the integration's raw API key — IMPORTANT: The API key hash is stored but the raw key is NOT retrievable. Instead, use a server-side approach that bypasses auth: import the `alertIngestionQueue` from `@/server/queue/queues` and enqueue the test alert directly (same as the webhook routes do), skipping the HTTP call entirely. This avoids needing the raw API key.
4. Build a type-appropriate test payload based on `integration.type` and the selected `severity`:

   For "generic" type (matches `genericWebhookSchema`):
   ```
   {
     integrationId: integration.id,
     source: "generic",
     payload: {
       alertname: "[TEST] NEAR IRM Test Alert",
       status: "firing",
       severity: input.severity,
       labels: { source: "near-irm-test", severity: input.severity },
       annotations: { summary: "Test alert sent from NEAR IRM dashboard", description: "This is a test alert to verify your integration pipeline is working correctly." },
       timestamp: new Date().toISOString(),
     },
     receivedAt: new Date().toISOString(),
   }
   ```

   For "grafana" type (matches `grafanaWebhookSchema`):
   ```
   {
     integrationId: integration.id,
     source: "grafana",
     payload: {
       receiver: "near-irm-test",
       status: "firing",
       alerts: [{
         status: "firing",
         labels: { alertname: "[TEST] NEAR IRM Test Alert", severity: input.severity },
         annotations: { summary: "Test alert from NEAR IRM dashboard" },
         startsAt: new Date().toISOString(),
         fingerprint: `test-${Date.now()}`,
       }],
       groupLabels: {},
       commonLabels: { severity: input.severity },
       commonAnnotations: {},
       externalURL: "",
       version: "4",
       groupKey: `test-${integration.id}-${Date.now()}`,
     },
     receivedAt: new Date().toISOString(),
   }
   ```

   For "signoz" type (matches `signozWebhookSchema`):
   ```
   {
     integrationId: integration.id,
     source: "signoz",
     payload: {
       receiver: "near-irm-test",
       status: "firing",
       alerts: [{
         status: "firing",
         labels: { alertname: "[TEST] NEAR IRM Test Alert", severity: input.severity },
         annotations: { summary: "Test alert from NEAR IRM dashboard" },
         startsAt: new Date().toISOString(),
         fingerprint: `test-${Date.now()}`,
       }],
       groupLabels: {},
       commonLabels: { severity: input.severity },
       commonAnnotations: {},
       externalURL: "",
       version: "4",
       groupKey: `test-${integration.id}-${Date.now()}`,
     },
     receivedAt: new Date().toISOString(),
   }
   ```

5. Enqueue to `alertIngestionQueue.add()` with jobId `test-${integration.type}-${integration.id}-${Date.now()}`.
6. Return `{ success: true, message: "Test alert enqueued" }`.
7. Wrap the enqueue in try/catch — throw INTERNAL_SERVER_ERROR on failure.

Import `alertIngestionQueue` from `@/server/queue/queues` at the top of the file.
  </action>
  <verify>Run `pnpm typecheck` — no errors in integrations.ts</verify>
  <done>sendTest mutation exists on integrations router, accepts organizationId + id + severity, enqueues a type-appropriate test alert payload directly to BullMQ</done>
</task>

<task type="auto">
  <name>Task 2: Replace placeholder test button with severity-selector popover</name>
  <files>src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx</files>
  <action>
Replace the placeholder Test button in the CardFooter with a Popover containing a severity selector and send button.

1. Add imports:
   - `Popover, PopoverContent, PopoverTrigger` from `@/components/ui/popover`
   - `Select, SelectContent, SelectItem, SelectTrigger, SelectValue` from `@/components/ui/select`
   - `FlaskConical` from `lucide-react` (test tube icon for the button)

2. Add state: `const [testSeverity, setTestSeverity] = useState<string>("critical")` and `const [testPopoverOpen, setTestPopoverOpen] = useState(false)`.

3. Add the sendTest mutation hook (follows same pattern as existing regenerateMutation/deleteMutation):
   ```tsx
   const sendTestMutation = api.integrations.sendTest.useMutation({
     onSuccess: () => {
       toast.success("Test alert sent — check your alerts page");
       setTestPopoverOpen(false);
     },
     onError: (err) => {
       toast.error(err.message || "Failed to send test alert");
     },
   });
   ```

4. Replace the CardFooter content with:
   ```tsx
   <CardFooter>
     <Popover open={testPopoverOpen} onOpenChange={setTestPopoverOpen}>
       <PopoverTrigger asChild>
         <Button size="sm" variant="outline">
           <FlaskConical className="size-4" />
           Test
         </Button>
       </PopoverTrigger>
       <PopoverContent className="w-64" align="start">
         <div className="space-y-3">
           <div className="space-y-1">
             <p className="text-sm font-medium">Send Test Alert</p>
             <p className="text-xs text-muted-foreground">
               Sends a test alert through the full processing pipeline.
             </p>
           </div>
           <Select value={testSeverity} onValueChange={setTestSeverity}>
             <SelectTrigger>
               <SelectValue placeholder="Select severity" />
             </SelectTrigger>
             <SelectContent>
               <SelectItem value="critical">Critical</SelectItem>
               <SelectItem value="high">High</SelectItem>
               <SelectItem value="medium">Medium</SelectItem>
               <SelectItem value="low">Low</SelectItem>
               <SelectItem value="info">Info</SelectItem>
             </SelectContent>
           </Select>
           <Button
             className="w-full"
             disabled={sendTestMutation.isPending}
             onClick={() => sendTestMutation.mutate({
               organizationId,
               id: integration.id,
               severity: testSeverity as "critical" | "high" | "medium" | "low" | "info",
             })}
             size="sm"
           >
             {sendTestMutation.isPending ? "Sending..." : "Send Test Alert"}
           </Button>
         </div>
       </PopoverContent>
     </Popover>
   </CardFooter>
   ```

5. Run Biome to ensure sorted imports and Tailwind classes: `pnpm check:write` on this file.
  </action>
  <verify>Run `pnpm typecheck` — no errors. Run `pnpm check` — no lint warnings in integration-card.tsx.</verify>
  <done>Test button opens a popover with severity selector (critical/high/medium/low/info) and Send button. Clicking Send calls integrations.sendTest mutation with selected severity. Success shows toast, error shows toast.</done>
</task>

</tasks>

<verification>
1. `pnpm typecheck` passes with no errors
2. `pnpm check` passes with no lint errors
3. Visual check: Integration card footer shows "Test" button with flask icon
4. Click "Test" opens popover with severity dropdown (defaults to "critical") and "Send Test Alert" button
5. Clicking "Send Test Alert" shows "Sending..." state then success toast
</verification>

<success_criteria>
- Integration cards have a working Test button with severity selector popover
- Selecting a severity and clicking send enqueues a type-appropriate test alert to BullMQ
- Test payloads match the expected schema for each integration type (generic/grafana/signoz)
- Success and error states are communicated via toast notifications
- No TypeScript or lint errors
</success_criteria>

<output>
After completion, create `.planning/quick/28-implement-test-webhook-button-with-sever/28-SUMMARY.md`
</output>
