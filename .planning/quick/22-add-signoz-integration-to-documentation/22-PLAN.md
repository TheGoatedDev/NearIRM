---
phase: quick-22
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - content/docs/features/integrations.mdx
  - content/docs/api/webhooks.mdx
autonomous: true
must_haves:
  truths:
    - "SigNoz appears as an inbound integration option in the integrations docs"
    - "SigNoz webhook format is fully documented with endpoint, payload, fields, and severity mapping"
    - "SigNoz Bearer token authentication is documented"
    - "SigNoz curl example exists in the webhooks reference"
    - "Rate limits table includes SigNoz alerts-per-request entry"
  artifacts:
    - path: "content/docs/features/integrations.mdx"
      provides: "SigNoz integration overview with setup steps"
      contains: "### SigNoz"
    - path: "content/docs/api/webhooks.mdx"
      provides: "SigNoz webhook API reference"
      contains: "## SigNoz"
  key_links:
    - from: "content/docs/features/integrations.mdx"
      to: "content/docs/api/webhooks.mdx"
      via: "See Webhook API Reference link"
      pattern: "/docs/api/webhooks"
---

<objective>
Add SigNoz integration documentation to the existing integrations feature page and webhooks API reference.

Purpose: SigNoz was added as a first-class integration in quick tasks 19 and 20 but documentation was not updated.
Output: Updated integrations.mdx and webhooks.mdx with complete SigNoz documentation.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@content/docs/features/integrations.mdx
@content/docs/api/webhooks.mdx
@src/app/api/webhooks/signoz/[integrationId]/route.ts
@src/server/alerts/schemas.ts
@src/server/alerts/normalize.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add SigNoz section to integrations feature page</name>
  <files>content/docs/features/integrations.mdx</files>
  <action>
Add a "### SigNoz" section between "### Grafana Alertmanager" and "### Generic Webhook" in the "## Inbound Integrations" area. Follow the exact pattern of the Grafana section (numbered setup steps + supported features list).

Setup steps:
1. Create a "SigNoz" integration in **Settings > Integrations**
2. Copy the webhook URL and API key
3. In SigNoz, go to **Settings > Alert Channels > New Channel**
4. Select "Webhook" as channel type
5. Paste the webhook URL
6. Add the API key as a header: `Authorization: Bearer <your-api-key>`

Supported features list (use same bold "Supported features:" label as Grafana):
- Prometheus Alertmanager format
- Bearer token authentication
- Severity mapping (critical, error, warning, info, p1-p5)
- Alert grouping and deduplication
- Resolved events
  </action>
  <verify>Read the file and confirm the SigNoz section appears between Grafana and Generic Webhook with all 6 setup steps and 5 supported features.</verify>
  <done>SigNoz section present in integrations.mdx with numbered setup steps and supported features matching Grafana section pattern.</done>
</task>

<task type="auto">
  <name>Task 2: Add SigNoz section to webhooks API reference</name>
  <files>content/docs/api/webhooks.mdx</files>
  <action>
Add a "## SigNoz" section between "## Grafana Alertmanager" and "## Generic Webhook". Follow the same documentation pattern as Grafana (endpoint, request format, required/optional fields tables, severity mapping table) but include an additional Authentication subsection.

**Endpoint:**
```
POST https://irm.nearlunar.com/api/webhooks/signoz/{integrationId}
```

**Request Format** -- Full JSON example using Prometheus Alertmanager format:
```json
{
  "receiver": "signoz-alert",
  "status": "firing",
  "alerts": [
    {
      "status": "firing",
      "labels": {
        "alertname": "HighMemoryUsage",
        "severity": "critical",
        "service": "payments",
        "env": "production"
      },
      "annotations": {
        "summary": "Memory usage above 90%",
        "description": "Payments service memory at 92%, threshold is 90%"
      },
      "startsAt": "2024-01-15T10:30:00Z",
      "endsAt": "0001-01-01T00:00:00Z",
      "generatorURL": "https://signoz.example.com/alerts/abc123",
      "fingerprint": "abc123def456"
    }
  ],
  "groupLabels": {
    "alertname": "HighMemoryUsage"
  },
  "commonLabels": {
    "alertname": "HighMemoryUsage",
    "severity": "critical"
  },
  "commonAnnotations": {
    "summary": "Memory usage above 90%"
  },
  "externalURL": "https://signoz.example.com",
  "version": "4",
  "groupKey": "{}:{alertname=\"HighMemoryUsage\"}"
}
```

**Required Fields table** (from actual Zod schema in schemas.ts):

| Field | Type | Description |
|-------|------|-------------|
| `receiver` | string | Receiver name |
| `status` | string | `firing` or `resolved` |
| `alerts` | array | List of alert objects (minimum 1) |
| `alerts[].status` | string | `firing` or `resolved` |
| `alerts[].labels` | object | Key-value labels (include `alertname` and `severity`) |
| `alerts[].startsAt` | string | ISO 8601 start timestamp |
| `alerts[].fingerprint` | string | Unique alert fingerprint |

**Optional Fields table:**

| Field | Type | Description |
|-------|------|-------------|
| `alerts[].annotations` | object | Summary and description |
| `alerts[].endsAt` | string | ISO 8601 end timestamp |
| `alerts[].generatorURL` | string | Link back to SigNoz |
| `groupLabels` | object | Labels used for grouping |
| `commonLabels` | object | Labels common to all alerts |
| `commonAnnotations` | object | Annotations common to all alerts |
| `externalURL` | string | SigNoz instance URL |
| `version` | string | API version |
| `groupKey` | string | Group key for deduplication |

**Severity Mapping table** (from DEFAULT_SIGNOZ_MAPPING in normalize.ts):

| SigNoz Label | NearIRM Level |
|--------------|---------------|
| `critical` | Critical |
| `error` | High |
| `warning` | Medium |
| `info` | Info |
| `p1` | Critical |
| `p2` | High |
| `p3` | Medium |
| `p4` | Low |
| `p5` | Info |
| (not set) | Medium |

**Authentication subsection** (### Authentication):
SigNoz sends the API key as a Bearer token. Document both methods:
- Primary: `Authorization: Bearer <api_key>` header (SigNoz default)
- Fallback: `X-API-Key: <api_key>` header (backward compatibility)

**Also update the curl examples section** by adding a "### SigNoz Format" subsection between the Grafana and Generic examples. Include the `-H 'Authorization: Bearer YOUR_API_KEY'` header:
```bash
curl -X POST \
  'https://irm.nearlunar.com/api/webhooks/signoz/abc123def456' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_API_KEY' \
  -d '{
    "receiver": "test",
    "status": "firing",
    "alerts": [{
      "status": "firing",
      "labels": {
        "alertname": "TestAlert",
        "severity": "warning"
      },
      "annotations": {
        "summary": "Test alert from curl"
      },
      "startsAt": "2024-01-15T10:30:00Z",
      "fingerprint": "test-fingerprint-001"
    }]
  }'
```

**Update the Rate Limits table** at the bottom to add SigNoz:

| Limit | Value |
|-------|-------|
| Requests per minute per integration | 100 |
| Payload size | 1 MB |
| Alerts per request (Grafana) | 100 |
| Alerts per request (SigNoz) | 100 |
  </action>
  <verify>Read the file and confirm: (1) SigNoz section appears between Grafana and Generic with all subsections, (2) curl example includes Bearer auth header, (3) rate limits table includes SigNoz row, (4) severity mapping has all 10 entries plus default.</verify>
  <done>Complete SigNoz webhook API reference with endpoint, payload format, required/optional field tables, severity mapping (10 entries + default), authentication section (Bearer + X-API-Key fallback), curl example with auth header, and rate limits row.</done>
</task>

</tasks>

<verification>
1. Read both files and confirm SigNoz sections exist in the correct positions
2. Verify all severity mappings match the source code in normalize.ts (10 named + 1 default)
3. Verify required fields match the Zod schema in schemas.ts (receiver, status, alerts required; startsAt and fingerprint required on alert objects)
4. Verify Bearer token auth is documented as primary method
</verification>

<success_criteria>
- SigNoz section in integrations.mdx between Grafana and Generic with 6 setup steps and 5 features
- SigNoz section in webhooks.mdx between Grafana and Generic with full API reference
- Severity mapping matches DEFAULT_SIGNOZ_MAPPING exactly (critical->Critical, error->High, warning->Medium, info->Info, p1-p5 mapped, default Medium)
- Authentication documents both Bearer (primary) and X-API-Key (fallback)
- curl example includes Authorization Bearer header
- Rate limits table includes SigNoz alerts-per-request row
</success_criteria>

<output>
After completion, create `.planning/quick/22-add-signoz-integration-to-documentation/22-SUMMARY.md`
</output>
