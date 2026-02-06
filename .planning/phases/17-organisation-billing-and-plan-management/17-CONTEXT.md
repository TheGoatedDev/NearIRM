# Phase 17: Organisation Billing & Plan Management - Context

**Gathered:** 2026-02-06
**Status:** Ready for planning

<domain>
## Phase Boundary

Billing is scoped to organisations (not individual users). Org admins can select and change subscription plans (monthly/yearly). All org members inherit subscription status. Includes trial management, plan switching, cancellation flow, and expired-state handling.

</domain>

<decisions>
## Implementation Decisions

### Plan Selection Experience
- Single plan ("NearIRM Pro") with two billing intervals: monthly and yearly
- Plan selection page shows price and interval toggle only — no feature comparison list
- 14-day free trial starts automatically when an organisation is created
- During trial: show countdown with option to subscribe early
- No free tier — after trial, org must subscribe or enters read-only mode

### Claude's Discretion (Plan Selection)
- Whether plan selection lives on a dedicated billing page or inline in org settings (pick based on existing patterns)

### Plan Change Behavior
- Switching intervals (monthly ↔ yearly) takes effect immediately with proration
- Cancellation: org keeps access until end of current billing period, then enters read-only
- Expired/post-trial state: read-only mode — org can log in and view data but cannot create/modify alerts, policies, schedules, etc.

### Claude's Discretion (Plan Changes)
- Whether to show a confirmation dialog before plan change (pick best UX approach)

### Org-Member Billing Visibility
- Non-admin members see plan name + status only (e.g., "Pro Plan (Active)" or "Trial: 8 days left")
- No pricing, invoices, or management controls visible to non-admins
- Trial/expiry banner visible to ALL members (not just admins)
- Non-admin banner CTA: "Ask your organisation admin to subscribe" (no link to billing page)
- Only the org owner can manage billing (select/change plan, access Polar portal) — not any admin role

### Subscription Ownership
- Each organisation has its own independent subscription
- One subscription per org — if a user owns multiple orgs, each pays separately
- Trial is per-org (auto-starts on org creation)
- No migration needed for existing subscriptions — no active subs exist, treat any dev subs as disposable

</decisions>

<specifics>
## Specific Ideas

- Trial should feel low-friction: org creation → immediate trial → no extra steps
- Read-only mode after expiry preserves data access (important for incident management — orgs need to see historical alerts even if expired)
- "Contact your admin" messaging for non-admin members keeps billing concerns away from regular users

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 17-organisation-billing-and-plan-management*
*Context gathered: 2026-02-06*
