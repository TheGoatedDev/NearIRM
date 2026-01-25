# Phase 2: Alert Ingestion - Context

**Gathered:** 2026-01-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Reliably receive webhooks from Grafana and custom sources, deduplicate alerts by computed incident key, normalize alert data with severity/labels/source, and maintain audit trail of state changes. Creating notification policies or routing alerts is out of scope.

</domain>

<decisions>
## Implementation Decisions

### Webhook Authentication
- API key in header (Bearer token or X-API-Key)
- One API key per integration — Grafana gets one key, custom webhook gets another
- Revoke individually per integration
- Invalid/unauthenticated webhooks return 401 + logged to audit for security review
- Immediate key swap on rotation (no dual-key window)

### Deduplication Logic
- Incident key computed from fields (hash of alertname + all labels)
- All labels included in uniqueness check — different label values = different alert
- Duplicate arrivals update timestamps only (lastSeenAt), preserve original data
- Time-bounded deduplication — after X hours of no activity, new alert creates new incident

### Severity Mapping
- Normalize source severity to internal scale via configurable mapping rules
- Severity mapping configured per integration
- Internal scale: Critical / High / Medium / Low / Info (5 named levels)
- Missing or unmapped severity defaults to Medium

### Alert Data Structure
- Required fields: alertname, severity, source, timestamp (minimal core)
- Extra/unknown fields preserved in rawPayload JSON blob
- Labels stored as JSON column (query with JSON functions)
- Alert states: firing → acknowledged → resolved (standard 3-state workflow)

### Claude's Discretion
- Exact hash algorithm for incident key computation
- Deduplication time window duration (suggest sensible default)
- Database column types and indexes
- Webhook endpoint URL structure
- Grafana-specific payload parsing details

</decisions>

<specifics>
## Specific Ideas

- Should feel reliable like PagerDuty — webhook arrives, 202 returned fast, processing happens async
- Audit log entries should be useful for debugging "why didn't this alert fire?"

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 02-alert-ingestion*
*Context gathered: 2026-01-25*
