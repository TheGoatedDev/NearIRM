---
phase: quick-22
plan: 01
subsystem: documentation
tags: [signoz, integrations, webhooks, api-reference]
dependency_graph:
  requires: [quick-19, quick-20]
  provides: [signoz-docs]
  affects: []
tech_stack:
  added: []
  patterns: []
key_files:
  created: []
  modified:
    - content/docs/features/integrations.mdx
    - content/docs/api/webhooks.mdx
decisions: []
metrics:
  duration_seconds: 83
  completed_at: "2026-02-11T09:58:20Z"
---

# Quick Task 22: Add SigNoz Integration to Documentation

**One-liner:** Added SigNoz to integrations feature page and webhooks API reference with complete setup steps, Prometheus Alertmanager format, severity mapping (10 labels + default), and Bearer token authentication documentation.

## Objective

Add SigNoz integration documentation to the existing integrations feature page and webhooks API reference. SigNoz was added as a first-class integration in quick tasks 19 and 20 but documentation was not updated.

## What Was Built

### Task 1: Add SigNoz Section to Integrations Feature Page
- Added SigNoz section between Grafana Alertmanager and Generic Webhook
- 6 numbered setup steps including SigNoz Alert Channel configuration
- Bearer token authentication setup (`Authorization: Bearer <api-key>`)
- 5 supported features documented (Alertmanager format, auth, severity mapping, grouping, resolved events)
- Follows exact pattern of Grafana section for consistency

**Files modified:**
- `content/docs/features/integrations.mdx`

**Commit:** d77eb68

### Task 2: Add SigNoz Section to Webhooks API Reference
- Added complete SigNoz section between Grafana and Generic Webhook
- Full Prometheus Alertmanager payload example with SigNoz-specific context
- Required fields table (receiver, status, alerts array, alert status, labels, startsAt, fingerprint)
- Optional fields table (annotations, endsAt, generatorURL, groupLabels, commonLabels, commonAnnotations, externalURL, version, groupKey)
- **Severity mapping table** with all 10 labels from DEFAULT_SIGNOZ_MAPPING:
  - critical → Critical
  - error → High
  - warning → Medium
  - info → Info
  - p1 → Critical
  - p2 → High
  - p3 → Medium
  - p4 → Low
  - p5 → Info
  - (not set) → Medium
- Authentication subsection documenting both methods:
  - Primary: `Authorization: Bearer <api_key>` (SigNoz default)
  - Fallback: `X-API-Key: <api_key>` (backward compatibility)
- curl example with Bearer token header
- Updated rate limits table to include SigNoz (100 alerts per request)

**Files modified:**
- `content/docs/api/webhooks.mdx`

**Commit:** 3b5e64c

## Deviations from Plan

None - plan executed exactly as written.

## Technical Context

### Severity Mapping Validation
Severity mappings verified against source code:
- `src/server/alerts/normalize.ts` - DEFAULT_SIGNOZ_MAPPING constant
- All 10 named severity labels included (critical, error, warning, info, p1-p5)
- Default fallback: Medium (when severity label not set)

### Schema Validation
Required fields verified against source code:
- `src/server/alerts/schemas.ts` - signozWebhookSchema Zod definition
- Root level: receiver, status, alerts (min 1)
- Alert level: status, labels, startsAt, fingerprint

### Authentication Methods
Both methods documented per implementation:
- `src/app/api/webhooks/signoz/[integrationId]/route.ts` checks both headers
- Bearer token is primary method (SigNoz's default webhook header)
- X-API-Key fallback maintains backward compatibility

## Verification Results

1. ✅ SigNoz section in integrations.mdx between Grafana and Generic with 6 setup steps
2. ✅ SigNoz section in webhooks.mdx between Grafana and Generic with full API reference
3. ✅ Severity mapping matches DEFAULT_SIGNOZ_MAPPING exactly (10 labels + default)
4. ✅ Required fields match signozWebhookSchema (receiver, status, alerts with required nested fields)
5. ✅ Authentication documents both Bearer (primary) and X-API-Key (fallback)
6. ✅ curl example includes Authorization Bearer header
7. ✅ Rate limits table includes SigNoz alerts-per-request row

## Self-Check: PASSED

### Created Files
None - documentation updates only.

### Modified Files
```bash
$ [ -f "content/docs/features/integrations.mdx" ] && echo "FOUND" || echo "MISSING"
FOUND
$ [ -f "content/docs/api/webhooks.mdx" ] && echo "FOUND" || echo "MISSING"
FOUND
```

### Commits
```bash
$ git log --oneline --all | grep -q "d77eb68" && echo "FOUND: d77eb68" || echo "MISSING: d77eb68"
FOUND: d77eb68
$ git log --oneline --all | grep -q "3b5e64c" && echo "FOUND: 3b5e64c" || echo "MISSING: 3b5e64c"
FOUND: 3b5e64c
```

### Content Verification
```bash
$ grep -q "### SigNoz" content/docs/features/integrations.mdx && echo "FOUND" || echo "MISSING"
FOUND
$ grep -q "## SigNoz" content/docs/api/webhooks.mdx && echo "FOUND" || echo "MISSING"
FOUND
$ grep -q "Authorization: Bearer" content/docs/api/webhooks.mdx && echo "FOUND" || echo "MISSING"
FOUND
$ grep -q "Alerts per request (SigNoz)" content/docs/api/webhooks.mdx && echo "FOUND" || echo "MISSING"
FOUND
```

All files exist, all commits present, all content verified.

## Impact

### User Experience
- SigNoz users can now find complete setup instructions in the integrations feature page
- API reference provides full webhook payload specification for implementation and testing
- Clear authentication documentation (Bearer token primary, X-API-Key fallback)
- Severity mapping table helps users understand how SigNoz severities translate to NearIRM levels

### Documentation Completeness
- SigNoz now has parity with Grafana Alertmanager in documentation coverage
- All three inbound integrations (Grafana, SigNoz, Generic) fully documented
- Quick tasks 19, 20, and 22 complete the SigNoz integration lifecycle (implementation → enhancement → documentation)

## Notes

- Documentation follows existing patterns from Grafana section for consistency
- Severity mappings verified against actual implementation (normalize.ts)
- Required fields verified against Zod schemas (schemas.ts)
- Both authentication methods documented per route implementation
- SigNoz uses Prometheus Alertmanager format (same as Grafana but with Bearer token auth)
