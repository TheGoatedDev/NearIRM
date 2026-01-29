# Phase 4: Notification Policies - Context

**Gathered:** 2026-01-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Policy-based alert routing and escalation rules. Alerts route through policies to correct teams/users based on severity, labels, and schedules. Includes suppression rules for maintenance windows.

</domain>

<decisions>
## Implementation Decisions

### Matching rules
- First match wins — policies have explicit order; first matching policy handles the alert
- Match criteria: severity + source + labels (no regex on title/description)
- Label matching supports both modes: exact match (env=prod) and key-exists (env=*)
- Default policy handles unmatched alerts — can be configured for silent drop if desired

### Escalation flow
- Per-step timeout — each step has its own wait time before escalating
- No limit on escalation steps per policy
- Single target per step — each step targets ONE thing (team, schedule, or user)
- End of chain: stop escalating — mark as "escalation exhausted", no more notifications

### Notification tier
- Per-step tier configuration — each step can be standard, important, OR critical
- Three tiers supported (matches Phase 3 user preference schema)
- Default tier for new steps: standard
- No severity override — step tier setting always applies, even for P1 alerts

### Suppression rules
- One-time windows only — fixed start and end datetime for planned maintenance
- Organization-wide scope — suppression applies to all alerts in the org
- Suppressed alerts: record + mark as 'suppressed' — visible in dashboard but no push/WhatsApp
- Overlapping windows allowed — multiple windows can be active simultaneously (union of suppression)

### Claude's Discretion
- Policy ordering UI/UX
- Exact database schema for matching conditions
- How "escalation exhausted" state appears in UI
- Suppression window timezone handling

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 04-notification-policies*
*Context gathered: 2026-01-29*
