---
phase: 14-documentation
plan: 04
title: API Reference and Migration Guides
subsystem: documentation
tags: [api, webhooks, migration, pagerduty, opsgenie]

dependency_graph:
  requires:
    - 14-01  # Fumadocs infrastructure
  provides:
    - API reference documentation (authentication, webhooks, errors)
    - Migration guides for PagerDuty and Opsgenie competitors
  affects:
    - 14-05  # May reference API docs

tech_stack:
  added: []
  patterns:
    - Concept mapping tables for competitor comparison
    - Migration checklists with actionable steps

file_tracking:
  key_files:
    created:
      - content/docs/api/authentication.mdx
      - content/docs/api/webhooks.mdx
      - content/docs/api/errors.mdx
      - content/docs/migration/from-pagerduty.mdx
      - content/docs/migration/from-opsgenie.mdx
    modified:
      - content/docs/api/meta.json
      - content/docs/migration/meta.json

decisions:
  - id: url-based-auth
    description: Document integrationId in URL as authentication token
    rationale: Matches actual implementation, simpler than API keys
  - id: migration-focus
    description: Focus migration guides on essential alerting, not all features
    rationale: Users migrate for core alerting, NearIRM intentionally simpler

metrics:
  duration: 3min
  completed: 2026-02-01
---

# Phase 14 Plan 04: API Reference and Migration Guides Summary

API reference documenting webhook formats (Grafana and generic) with curl examples, authentication via URL-based integration IDs, and error codes with troubleshooting. Migration guides for PagerDuty and Opsgenie with concept mapping tables and step-by-step checklists.

## What Was Built

### API Reference Section

**Authentication (`authentication.mdx`):**
- Webhook URL authentication (integrationId in URL)
- Security best practices (private URLs, rotation, IP allowlisting)
- Dashboard session-based authentication
- Future API access notes

**Webhooks (`webhooks.mdx`):**
- Grafana Alertmanager format with complete JSON example
- Generic webhook format for custom integrations
- Required and optional field tables
- Severity mapping table
- Deduplication behavior explained
- curl examples for both formats
- Rate limits documentation

**Errors (`errors.mdx`):**
- Standard error response format
- HTTP status codes: 400, 401, 404, 429, 500
- Common causes and fixes for each
- Troubleshooting guides for common issues
- Support contact information

### Migration Guides

**PagerDuty (`from-pagerduty.mdx`):**
- Concept mapping table (Service -> Integration, Escalation Policy -> Notification Policy, etc.)
- What's different section highlighting simpler model
- 6-step migration checklist with actionable items
- Example migration from PagerDuty to NearIRM
- Key gotchas (no service-level routing, simpler schedules, no stakeholders)
- What NearIRM does better section

**Opsgenie (`from-opsgenie.mdx`):**
- Concept mapping table (Escalation -> Notification Policy, Alert Policy -> Matching Rule, etc.)
- What's different section highlighting unified policies
- 6-step migration checklist
- Example migration scenario
- Key gotchas (no responders, no alert actions, no heartbeat)
- What NearIRM does better section (no Atlassian tax)

## Key Artifacts

| File | Purpose | Key Content |
|------|---------|-------------|
| `content/docs/api/authentication.mdx` | Auth documentation | integrationId URL auth |
| `content/docs/api/webhooks.mdx` | Webhook formats | Grafana + generic, curl examples |
| `content/docs/api/errors.mdx` | Error codes | 401, 404, 429, 500 handling |
| `content/docs/migration/from-pagerduty.mdx` | PagerDuty migration | Concept mapping, checklist |
| `content/docs/migration/from-opsgenie.mdx` | Opsgenie migration | Concept mapping, checklist |

## Commits

| Hash | Description |
|------|-------------|
| df01c2e | feat(14-04): create API Reference documentation |
| 6c9030b | feat(14-04): create migration guides for PagerDuty and Opsgenie |

## Decisions Made

1. **URL-based authentication** - Documented integrationId in URL as the authentication mechanism (no separate API keys), matching actual implementation and keeping it simple.

2. **Migration focus on essentials** - Migration guides focus on core alerting functionality, not every competitor feature. NearIRM is intentionally simpler, so guides help users map the 80% they actually use.

3. **Cross-linking** - Added links between docs (webhooks -> authentication, PagerDuty guide -> webhooks) to satisfy key_links requirements and improve navigation.

## Deviations from Plan

### Auto-added Cross-links

**[Rule 2 - Missing Critical]** Added cross-references between documents:
- Webhooks page links to authentication (security best practices)
- PagerDuty migration links to webhooks (format reference)

These links were specified in the plan's key_links section but not in the task content.

## Verification

All must_haves verified:
- [x] Webhooks page documents Grafana and generic formats with examples
- [x] Authentication page explains URL-based integration ID auth
- [x] Errors page lists 401, 404, 429, 500 with troubleshooting
- [x] PagerDuty migration guide has concept mapping table
- [x] Opsgenie migration guide has concept mapping table
- [x] All artifacts contain required patterns (curl, mapping, 401)
- [x] Cross-links implemented between documents
- [x] Build succeeds with all pages rendering

## Next Phase Readiness

Phase 14 Plan 05 can proceed. API reference and migration guides are complete and indexed in search.

**Remaining for Phase 14:**
- Plan 05: Final documentation polish (if any)

**Phase 15 ready after Phase 14 complete.**
