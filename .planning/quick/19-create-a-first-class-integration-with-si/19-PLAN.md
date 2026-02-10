---
phase: quick-19
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/server/db/schema/integrations.ts
  - src/server/alerts/schemas.ts
  - src/server/alerts/normalize.ts
  - src/server/alerts/worker.ts
  - src/app/api/webhooks/signoz/[integrationId]/route.ts
  - src/server/api/routers/integrations.ts
  - src/app/(dashboard)/dashboard/settings/_components/create-integration-dialog.tsx
  - src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx
  - src/app/(dashboard)/dashboard/policies/[id]/_components/matching-rules-input.tsx
autonomous: true

must_haves:
  truths:
    - "SigNoz appears as a selectable integration type when creating a new integration"
    - "SigNoz webhook payloads are validated, enqueued, and processed into alerts"
    - "SigNoz alerts use correct severity mapping and deduplication"
    - "SigNoz integration cards display with distinct branding"
    - "SigNoz appears in policy source matching suggestions"
  artifacts:
    - path: "src/app/api/webhooks/signoz/[integrationId]/route.ts"
      provides: "SigNoz webhook ingestion endpoint"
      exports: ["POST"]
    - path: "src/server/alerts/schemas.ts"
      provides: "SigNoz Zod validation schema"
      exports: ["signozWebhookSchema", "SignozWebhookPayload"]
    - path: "src/server/alerts/normalize.ts"
      provides: "SigNoz default severity mapping"
      exports: ["DEFAULT_SIGNOZ_MAPPING", "extractSignozSeverity"]
  key_links:
    - from: "src/app/api/webhooks/signoz/[integrationId]/route.ts"
      to: "src/server/alerts/schemas.ts"
      via: "signozWebhookSchema import"
      pattern: "import.*signozWebhookSchema"
    - from: "src/server/alerts/worker.ts"
      to: "src/server/alerts/normalize.ts"
      via: "extractSignozSeverity import"
      pattern: "extractSignozSeverity"
    - from: "src/server/alerts/worker.ts"
      to: "src/server/alerts/schemas.ts"
      via: "SignozWebhookPayload type import"
      pattern: "SignozWebhookPayload"
---

<objective>
Add SigNoz as a first-class integration alongside Grafana and Generic.

Purpose: SigNoz is a popular open-source observability platform that uses the Alertmanager webhook format (Prometheus-compatible). Adding native support means SigNoz users get proper payload validation, severity mapping, and branding rather than using the generic webhook.

Output: Complete SigNoz integration -- DB enum, Zod schema, webhook route, worker processing, severity mapping, and UI updates.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/server/db/schema/integrations.ts
@src/server/alerts/schemas.ts
@src/server/alerts/normalize.ts
@src/server/alerts/worker.ts
@src/app/api/webhooks/grafana/[integrationId]/route.ts
@src/server/api/routers/integrations.ts
@src/app/(dashboard)/dashboard/settings/_components/create-integration-dialog.tsx
@src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx
@src/app/(dashboard)/dashboard/policies/[id]/_components/matching-rules-input.tsx
</context>

<tasks>

<task type="auto">
  <name>Task 1: Backend -- Schema, Zod validation, severity mapping, webhook route, and worker processing</name>
  <files>
    src/server/db/schema/integrations.ts
    src/server/alerts/schemas.ts
    src/server/alerts/normalize.ts
    src/server/alerts/worker.ts
    src/app/api/webhooks/signoz/[integrationId]/route.ts
    src/server/api/routers/integrations.ts
  </files>
  <action>
    **1. Database enum** (`src/server/db/schema/integrations.ts`):
    Add `"signoz"` to the `integrationType` enum array: `["grafana", "generic", "signoz"]`.

    **2. Zod schema** (`src/server/alerts/schemas.ts`):
    Add a SigNoz webhook schema. SigNoz uses the Alertmanager webhook format (same as Prometheus/Grafana Alertmanager). The payload has:
    - Outer envelope: `receiver` (string), `status` ("firing"|"resolved"), `alerts` (array, min 1), `groupLabels` (record), `commonLabels` (record), `commonAnnotations` (record), `externalURL` (string, optional), `version` (string, optional), `groupKey` (string, optional)
    - Each alert: `status` ("firing"|"resolved"), `labels` (record with `alertname` and `severity`), `annotations` (record, optional), `startsAt` (string), `endsAt` (string, optional), `generatorURL` (string, optional), `fingerprint` (string)

    The schema is structurally very similar to `grafanaWebhookSchema` but WITHOUT the Grafana-specific fields (`orgId`, `silenceURL`, `dashboardURL`, `panelURL`, `values`, `truncatedAlerts`, `title`, `message`). Define it as:

    ```typescript
    const signozAlertSchema = z.object({
      status: z.enum(["firing", "resolved"]),
      labels: z.record(z.string(), z.string()),
      annotations: z.record(z.string(), z.string()).optional().default({}),
      startsAt: z.string(),
      endsAt: z.string().optional(),
      generatorURL: z.string().optional(),
      fingerprint: z.string(),
    });

    export type SignozAlert = z.infer<typeof signozAlertSchema>;

    export const signozWebhookSchema = z.object({
      receiver: z.string(),
      status: z.enum(["firing", "resolved"]),
      alerts: z.array(signozAlertSchema).min(1),
      groupLabels: z.record(z.string(), z.string()).optional().default({}),
      commonLabels: z.record(z.string(), z.string()).optional().default({}),
      commonAnnotations: z.record(z.string(), z.string()).optional().default({}),
      externalURL: z.string().optional(),
      version: z.string().optional(),
      groupKey: z.string().optional(),
    });

    export type SignozWebhookPayload = z.infer<typeof signozWebhookSchema>;
    ```

    Also update `alertJobDataSchema.source` to include `"signoz"`: `z.enum(["grafana", "generic", "signoz"])`.

    **3. Severity mapping** (`src/server/alerts/normalize.ts`):
    Add `DEFAULT_SIGNOZ_MAPPING` (SigNoz uses similar severity labels to Grafana but also supports `warning` and `error` from Prometheus conventions):
    ```typescript
    export const DEFAULT_SIGNOZ_MAPPING: Record<string, InternalSeverity> = {
      critical: "critical",
      error: "high",
      warning: "medium",
      info: "info",
      p1: "critical",
      p2: "high",
      p3: "medium",
      p4: "low",
      p5: "info",
    };
    ```

    Add `extractSignozSeverity` function (same pattern as `extractGrafanaSeverity`):
    ```typescript
    export function extractSignozSeverity(
      labels: Record<string, string>,
      customMapping?: Record<string, string> | null,
    ): InternalSeverity {
      const severityValue: string | undefined =
        labels.severity || labels.priority || labels.level;
      return normalizeSeverity(severityValue, customMapping);
    }
    ```

    **4. Webhook route** (`src/app/api/webhooks/signoz/[integrationId]/route.ts`):
    Create following the exact pattern of the Grafana route:
    - Import `verifyApiKey`, `logFailedAuth` from `@/server/alerts/auth`
    - Import `signozWebhookSchema` from `@/server/alerts/schemas`
    - Import `alertIngestionQueue` from `@/server/queue/queues`
    - POST handler: authenticate via X-API-Key, check `integration.type !== "signoz"`, parse body with `signozWebhookSchema.safeParse`, enqueue with `source: "signoz"`, job name `"signoz-alert"`, jobId using `groupKey` like Grafana does (`signoz-${integrationId}-${groupKey}-${Date.now()}`), return 202 with alert count.

    **5. Worker processing** (`src/server/alerts/worker.ts`):
    - Import `extractSignozSeverity` from `./normalize`
    - Import `SignozWebhookPayload` from `./schemas`
    - Add `processSignozAlert` function following `processGrafanaAlert` pattern:
      - Extract `alertname` from `alert.labels.alertname ?? "unknown"`
      - Compute `incidentKey` from `{ alertname, labels: alert.labels }`
      - Extract severity via `extractSignozSeverity(alert.labels, severityMapping)`
      - Map status: `alert.status === "resolved" ? "resolved" : "firing"`
      - Call `deduplicateAndInsert` with `source: "signoz"` and `rawPayload: { alert, envelope }`
    - Update `processAlertJob`:
      - Add `else if (source === "signoz")` branch before the `else` (generic) block
      - Process each alert in `signozPayload.alerts` array, same as Grafana pattern
    - Update the `AlertData.source` type to include `"signoz"`: `source: "grafana" | "generic" | "signoz"`

    **6. tRPC router** (`src/server/api/routers/integrations.ts`):
    - Update the `create` mutation's `type` input validator: `z.enum(["grafana", "generic", "signoz"])`
  </action>
  <verify>
    Run `pnpm typecheck` -- should pass with no errors.
    Run `pnpm check` -- Biome lint should pass.
  </verify>
  <done>
    SigNoz enum value exists in DB schema. Zod schema validates SigNoz Alertmanager payloads. Webhook route at `/api/webhooks/signoz/[integrationId]` accepts POST, authenticates, validates, and enqueues. Worker processes SigNoz alerts with correct severity extraction and deduplication. tRPC router accepts "signoz" as integration type.
  </done>
</task>

<task type="auto">
  <name>Task 2: UI -- Integration selector, card branding, and policy source suggestions</name>
  <files>
    src/app/(dashboard)/dashboard/settings/_components/create-integration-dialog.tsx
    src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx
    src/app/(dashboard)/dashboard/policies/[id]/_components/matching-rules-input.tsx
  </files>
  <action>
    **1. Create integration dialog** (`create-integration-dialog.tsx`):
    - Update the `type` state type from `"grafana" | "generic"` to `"grafana" | "generic" | "signoz"`
    - Add SigNoz option to the Select component: `<SelectItem value="signoz">SigNoz</SelectItem>`
    - Update `handleClose` reset to keep default as `"generic"`

    **2. Integration card** (`integration-card.tsx`):
    - Update the `IntegrationCardProps.integration.type` from `"grafana" | "generic"` to `"grafana" | "generic" | "signoz"`
    - Update `getTypeBadgeStyles` to handle `"signoz"` -- use a distinct color (purple/violet to match SigNoz branding):
      ```typescript
      function getTypeBadgeStyles(type: "grafana" | "generic" | "signoz"): string {
        if (type === "grafana") {
          return "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800";
        }
        if (type === "signoz") {
          return "bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-900/30 dark:text-violet-400 dark:border-violet-800";
        }
        return "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800";
      }
      ```
    - Update the Badge text rendering to include SigNoz:
      ```typescript
      {integration.type === "grafana" ? "Grafana" : integration.type === "signoz" ? "SigNoz" : "Generic"}
      ```

    **3. Matching rules input** (`matching-rules-input.tsx`):
    - Add `"signoz"` to the `source` suggestions array:
      ```typescript
      source: ["grafana", "signoz", "prometheus", "datadog", "sentry", "custom"],
      ```
  </action>
  <verify>
    Run `pnpm typecheck` -- should pass with no errors.
    Run `pnpm check` -- Biome lint should pass.
  </verify>
  <done>
    SigNoz appears as a selectable type in the create integration dialog. SigNoz integration cards display with violet/purple badge styling. SigNoz appears in policy source matching suggestions.
  </done>
</task>

<task type="auto">
  <name>Task 3: Database migration and build verification</name>
  <files>
    src/server/db/schema/integrations.ts
  </files>
  <action>
    **1. Run database schema sync:**
    Run `pnpm db:push` to sync the updated `integrationType` enum to the database. This adds `"signoz"` to the MySQL enum column.

    Note: If `db:push` fails due to MySQL enum modification restrictions, generate a migration with `pnpm db:generate` and run it with `pnpm db:migrate` instead.

    **2. Verify full build:**
    Run `pnpm build` to ensure the production build succeeds with all changes. This catches any import issues, type errors in RSC/client boundaries, and validates environment variables.
  </action>
  <verify>
    `pnpm db:push` completes successfully (or migration runs).
    `pnpm build` completes without errors.
  </verify>
  <done>
    Database schema updated with "signoz" enum value. Production build succeeds, confirming all imports, types, and boundaries are correct.
  </done>
</task>

</tasks>

<verification>
1. `pnpm typecheck` passes
2. `pnpm check` passes (Biome lint)
3. `pnpm db:push` succeeds
4. `pnpm build` succeeds
5. All existing integration types (grafana, generic) continue to work unchanged
</verification>

<success_criteria>
- SigNoz webhook endpoint exists at `/api/webhooks/signoz/[integrationId]`
- SigNoz payloads are validated against Alertmanager schema
- Alerts from SigNoz are processed with proper severity mapping
- UI allows creating, viewing, and managing SigNoz integrations
- SigNoz appears in policy source matching
- TypeScript compiles, Biome passes, production build succeeds
</success_criteria>

<output>
After completion, create `.planning/quick/19-create-a-first-class-integration-with-si/19-SUMMARY.md`
</output>
