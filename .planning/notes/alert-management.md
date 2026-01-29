# Alert Management

**Created:** 2026-01-29
**Last Updated:** 2026-01-29

<overview>
## Overview

Alert Management handles the full lifecycle from ingestion to resolution. Alerts flow through a 3-state lifecycle (firing → acknowledged → resolved) with deduplication based on xxHash64 incident keys. The system supports multiple ingestion sources (Grafana, Generic webhooks) and resolution types (auto, manual, external).

</overview>

<current_state>
## Current State

- **State Machine**: 3 states (firing, acknowledged, resolved) with strict transition rules
- **Fingerprinting**: xxHash64 for deterministic incident keys from alertname + sorted labels
- **Severity Normalization**: 5-level scale (critical/high/medium/low/info) with mapping for Grafana and generic formats
- **Acknowledgment**: Via user action (authenticated) or deep-link token (from notification)
- **Resolution**: Auto (timeout), manual (requires comment), external (webhook from source)
- **Transactions**: Atomic state changes with Drizzle transactions
- **Idempotent Updates**: All state changes use ne() guards to prevent duplicate processing
- **Audit Trail**: All actions logged with actor, method, and metadata

</current_state>

<rules>
## Rules/Conventions

- **Transaction Safety**: All alert state changes MUST use Drizzle transactions for atomicity
- **Idempotent Updates**: Use `ne(alerts.state, targetState)` guard to prevent duplicate updates
- **Audit Logging**: Every state change creates an audit log entry with action, actor, and metadata
- **Incident Keys**: Use xxHash64 (not SHA-256) for non-cryptographic fingerprinting - 15x faster
- **Label Sorting**: Always sort labels alphabetically before hashing for deterministic keys
- **Default Severity**: Missing or unmapped severity defaults to 'medium'
- **Manual Resolution**: Always requires a comment for audit trail
- **Post-Transaction Actions**: Stop escalation and schedule jobs AFTER transaction commits

</rules>

<related_files>
## Related Files

### Core Files
- `src/server/alerts/acknowledge.ts` - Alert acknowledgment logic (user action + token-based)
- `src/server/alerts/resolve.ts` - Resolution logic (auto/manual/external)
- `src/server/alerts/normalize.ts` - Severity normalization and mapping
- `src/server/alerts/fingerprint.ts` - xxHash64 incident key computation
- `src/server/alerts/tokens.ts` - Acknowledgment token generation/validation
- `src/server/alerts/audit.ts` - Audit logging helpers
- `src/server/alerts/auth.ts` - Alert API key authentication
- `src/server/alerts/schemas.ts` - Zod schemas for webhook validation
- `src/server/alerts/worker.ts` - Alert processing queue worker

### Schema
- `src/server/db/schema/alerts.ts` - Database schema (alerts, alertAuditLog)

</related_files>
