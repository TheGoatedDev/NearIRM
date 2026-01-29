# Webhook Integrations

**Created:** 2026-01-29
**Last Updated:** 2026-01-29

<overview>
## Overview

Webhook Integrations receives alerts from Grafana and generic sources via API key-authenticated webhooks with configurable severity mapping and dedup windows. Each integration has its own endpoint URL and API key.

</overview>

<current_state>
## Current State

- **Integration Types**: Grafana, Generic
- **API Key Security**:
  - HMAC-SHA256 hashing with API_KEY_SECRET (falls back to BETTER_AUTH_SECRET)
  - Timing-safe comparison to prevent timing attacks
  - Store only hash + prefix (e.g., "irm_abc1...")
- **Severity Mapping**: Custom per-integration mapping from source severity to internal scale
- **Deduplication**: Configurable window (default 24 hours) using incident keys
- **Response Pattern**: 202 Accepted returns immediately after enqueueing (no sync DB work)

</current_state>

<rules>
## Rules/Conventions

- **API Key Return**: Only return plaintext key on create or regenerateKey (never retrievable after)
- **Timing-Safe Auth**: Use crypto.timingSafeEqual for key comparison (prevents timing attacks)
- **Type Validation**: Validate integration type at endpoint level (prevents wrong webhook URL usage)
- **Resolved Updates**: External "resolved" status updates existing alerts even when deduplicated
- **Grafana Processing**: Process alerts individually even when sent as array
- **Subscription Enforcement**: Write operations (create, update, regenerate) require active subscription
- **202 Accepted**: Return immediately after queue.add() - actual processing is async

</rules>

<related_files>
## Related Files

### Schema
- `src/server/db/schema/integrations.ts` - integrations table with apiKeyHash, severityMapping

### Webhook Endpoints
- `src/app/api/webhooks/grafana/[integrationId]/route.ts` - Grafana Alertmanager webhook
- `src/app/api/webhooks/generic/[integrationId]/route.ts` - Generic webhook for custom sources

### Authentication
- `src/server/alerts/auth.ts` - API key verification (hashApiKey, verifyApiKey)

### Validation
- `src/server/alerts/schemas.ts` - Zod schemas for Grafana and Generic payloads

### API
- `src/server/api/routers/integrations.ts` - Integration CRUD and key management

</related_files>
