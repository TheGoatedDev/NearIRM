# Phase 5: Alert Lifecycle & Escalation - Context

**Gathered:** 2026-01-29
**Status:** Ready for planning

<domain>
## Phase Boundary

Alerts can be acknowledged (stops escalation), auto-resolve, and maintain complete audit trail. Users acknowledge from any notification channel, system handles auto-resolution and external resolution signals, re-escalates when acknowledgment times out, and tracks delivery confirmation for every notification attempt.

</domain>

<decisions>
## Implementation Decisions

### Acknowledgment Flow
- Both deep link with token AND message reply supported (deep link primary, reply as fallback)
- Acknowledgment tokens expire after 24 hours (user must use web UI after expiry)
- One acknowledgment stops all escalation for the alert (silent stop, no follow-up notifications to other team members)
- Re-acknowledgment behavior configurable per policy (controls whether new firing event clears previous ack)

### Resolution Behavior
- Auto-resolve timeout configurable per policy (how long after ack before auto-resolution)
- External 'resolved' webhook always wins — moves alert to resolved even if already acknowledged
- Users can manually resolve from UI but must provide a comment (audit trail requirement)
- Single 'resolved' status regardless of resolution source (auto, manual, external) — source tracked in audit log

### Re-escalation Logic
- Post-acknowledgment timeout configurable per policy, plus organization-wide default re-escalation period
- Re-escalation notifies the person who originally acknowledged first, then escalates if needed
- Maximum re-escalation cycles configurable per policy with organization-wide global default
- Claude's Discretion: Whether to re-match policies on re-fire or stick with original policy

### Delivery Tracking
- Track sent, delivered, and read as distinct states (where channel supports it)
- Retry with exponential backoff until escalation timeout is hit, then stop trying
- No automatic fallback to alternate channels — stick to user's preferred channel, let escalation handle failures
- Audit granularity: per channel, per user, per attempt (every send/retry logged with timestamp and status)

### Claude's Discretion
- Token generation and storage approach
- Exact exponential backoff intervals for retries
- Re-fire policy matching strategy (same policy vs re-evaluate)
- Default timeout values when not specified

</decisions>

<specifics>
## Specific Ideas

- "Retry on a free trial with exponential backoff" — implies lightweight retry, not aggressive
- Organization-wide settings serve as defaults that policies can override
- Audit trail is comprehensive — every delivery attempt, every state change

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 05-alert-lifecycle-escalation*
*Context gathered: 2026-01-29*
