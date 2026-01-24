# Phase 1: Infrastructure & Teams - Context

**Gathered:** 2026-01-24
**Status:** Ready for planning

<domain>
## Phase Boundary

Redis and BullMQ are operational, teams can be created and managed within organizations. This phase establishes the queue infrastructure foundation and team CRUD operations. Schedules, policies, and alert routing are separate phases.

</domain>

<decisions>
## Implementation Decisions

### Team Membership Model
- Direct add by org admin — no invitation flow, admins select existing org users and add immediately
- Users cannot self-remove from teams — admin must remove them
- Cannot remove last admin from team — must transfer/add another admin first
- No limit on how many teams a user can belong to
- When user is removed from team, their on-call shifts become unassigned and team is notified
- Full audit log of membership changes — who added/removed whom, when, visible to org admins
- Teams can have multiple admins
- Only org admins can promote members to team admin

### Team Structure & Roles
- Flat membership within teams — all team members are equal, no internal role hierarchy
- All team management (add/remove members, edit team) requires org admin permissions
- Teams are flat at org level — no nesting or sub-teams
- Archive only, no delete — teams can be archived (hidden, not assignable) but never hard-deleted

### Queue Observability
- Status indicator only — simple green/yellow/red health dot in admin settings
- Both in-app banner + email notification when queue health degrades
- Public /health endpoint for external monitoring
- Health endpoint returns status only (healthy/unhealthy) — no component details or metrics

### Failure Handling
- Degrade gracefully when Redis unavailable — app continues, queue operations fail silently, retry when Redis returns
- Auto-retry failed jobs with exponential backoff (3-5 attempts), then move to dead letter queue
- Org admins can view failed jobs in dead letter queue but not retry/delete (ops team handles)
- Log critical failures for monitoring, no active internal alerting

### Claude's Discretion
- Retry count and backoff timing specifics
- Health indicator threshold values
- Audit log retention period
- Banner/email notification copy

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches for queue infrastructure and team management patterns.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 01-infrastructure-teams*
*Context gathered: 2026-01-24*
