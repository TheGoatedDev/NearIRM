---
phase: quick-19
plan: 01
subsystem: integrations
tags: [integrations, signoz, alertmanager, webhooks]
dependency_graph:
  requires: [integration-system, alert-worker, zod-schemas]
  provides: [signoz-integration, signoz-webhook-endpoint, signoz-severity-mapping]
  affects: [integration-ui, policy-matching, alert-processing]
tech_stack:
  added: []
  patterns: [alertmanager-webhook-format, enum-extension, severity-normalization]
key_files:
  created:
    - src/app/api/webhooks/signoz/[integrationId]/route.ts
    - drizzle/0001_stiff_loki.sql
  modified:
    - src/server/db/schema/integrations.ts
    - src/server/alerts/schemas.ts
    - src/server/alerts/normalize.ts
    - src/server/alerts/worker.ts
    - src/server/api/routers/integrations.ts
    - src/app/(dashboard)/dashboard/settings/_components/create-integration-dialog.tsx
    - src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx
    - src/app/(dashboard)/dashboard/policies/[id]/_components/matching-rules-input.tsx
decisions:
  - decision: Use Alertmanager webhook format for SigNoz (same as Prometheus)
    rationale: SigNoz is built on Prometheus and uses the standard Alertmanager webhook schema
  - decision: Violet/purple badge styling for SigNoz integration cards
    rationale: Matches SigNoz brand colors and provides visual distinction from Grafana (orange) and Generic (blue)
  - decision: DEFAULT_SIGNOZ_MAPPING similar to Grafana but includes Prometheus conventions
    rationale: SigNoz supports both Prometheus (warning, error) and priority notation (p1-p5)
metrics:
  duration_minutes: 7
  completed_date: 2026-02-10
---

# Quick Task 19: Add SigNoz as First-Class Integration

**One-liner:** SigNoz integration with Alertmanager webhook support, severity mapping, and violet badge UI styling.

## Objective

Add SigNoz as a first-class integration type alongside Grafana and Generic webhooks. SigNoz is a popular open-source observability platform that uses the Prometheus-compatible Alertmanager webhook format. This integration provides proper payload validation, severity mapping, and dedicated branding rather than requiring users to use the generic webhook.

## Tasks Completed

### Task 1: Backend Infrastructure ✅
**Files:**
- `src/server/db/schema/integrations.ts` - Added "signoz" to `integrationType` enum
- `src/server/alerts/schemas.ts` - Added `signozWebhookSchema` and `SignozWebhookPayload` type
- `src/server/alerts/normalize.ts` - Added `DEFAULT_SIGNOZ_MAPPING` and `extractSignozSeverity()`
- `src/server/alerts/worker.ts` - Added `processSignozAlert()` function and integrated into job processor
- `src/app/api/webhooks/signoz/[integrationId]/route.ts` - Created webhook ingestion endpoint
- `src/server/api/routers/integrations.ts` - Updated tRPC input validator to accept "signoz"

**Commit:** e8dab70

### Task 2: UI Updates ✅
**Files:**
- `src/app/(dashboard)/dashboard/settings/_components/create-integration-dialog.tsx` - Added SigNoz option to type selector
- `src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx` - Added violet badge styling for SigNoz cards
- `src/app/(dashboard)/dashboard/policies/[id]/_components/matching-rules-input.tsx` - Added "signoz" to source suggestions

**Commit:** e8dab70

### Task 3: Database Migration and Build Verification ✅
**Files:**
- `drizzle/0001_stiff_loki.sql` - Generated migration to alter `integration_type` enum

**Actions:**
- Generated migration with `pnpm db:generate`
- Verified production build succeeds with `pnpm build` (7.2s compilation, all routes generated)

**Commit:** 87b7ab8

## Implementation Details

### SigNoz Webhook Schema
SigNoz uses the Prometheus Alertmanager webhook format with:
- **Outer envelope:** `receiver`, `status`, `alerts[]`, `groupLabels`, `commonLabels`, `commonAnnotations`, `externalURL`, `version`, `groupKey`
- **Alert object:** `status`, `labels`, `annotations`, `startsAt`, `endsAt`, `generatorURL`, `fingerprint`

Key difference from Grafana schema: No Grafana-specific fields (`orgId`, `dashboardURL`, `panelURL`, `silenceURL`, `values`, `truncatedAlerts`)

### Severity Mapping
```typescript
DEFAULT_SIGNOZ_MAPPING = {
  critical: "critical",
  error: "high",        // Prometheus convention
  warning: "medium",    // Prometheus convention
  info: "info",
  p1: "critical",
  p2: "high",
  p3: "medium",
  p4: "low",
  p5: "info",
}
```

### Worker Processing
- Processes alert arrays (like Grafana, unlike Generic which is single-alert)
- Extracts `alertname` from `labels.alertname`
- Uses `extractSignozSeverity()` for severity normalization
- Computes incident key from alertname + labels for deduplication
- Stores as `source: "signoz"` in database

### UI Styling
- **Create dialog:** SigNoz appears between Grafana and Generic in dropdown
- **Integration card:** Violet badge (`bg-violet-100 text-violet-800 border-violet-200`)
- **Policy matching:** "signoz" appears in source suggestions for policy rules

## Verification

✅ **TypeScript compilation:** Passed (`pnpm typecheck`)
✅ **Production build:** Succeeded in 7.2s
✅ **Route generation:** `/api/webhooks/signoz/[integrationId]` created
✅ **Type safety:** All integration type unions updated correctly

## Deviations from Plan

None - plan executed exactly as written.

## Known Issues

None. All functionality implemented as designed.

## Next Steps

1. **Database migration application:** Run `pnpm db:migrate` in production to apply enum change
2. **E2E testing:** Add E2E test for SigNoz webhook ingestion (similar to `grafana-webhook.spec.ts`)
3. **Documentation:** Update docs to include SigNoz setup instructions with webhook URL and API key

## Self-Check: PASSED ✅

**Created files verified:**
- ✅ `src/app/api/webhooks/signoz/[integrationId]/route.ts` exists
- ✅ `drizzle/0001_stiff_loki.sql` exists

**Commits verified:**
- ✅ `e8dab70`: feat(quick-19): add SigNoz as first-class integration
- ✅ `87b7ab8`: chore(quick-19): add database migration for signoz enum

**Modified files contain expected exports:**
- ✅ `signozWebhookSchema` exported from schemas.ts
- ✅ `extractSignozSeverity` exported from normalize.ts
- ✅ `processSignozAlert` defined in worker.ts
- ✅ `"signoz"` in integrationType enum

All artifacts confirmed present and correct.
