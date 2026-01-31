# Phase 9: Settings Hub - Context

**Gathered:** 2026-01-31
**Status:** Ready for planning

<domain>
## Phase Boundary

Users configure notification preferences, manage webhook integrations, and view organization/billing settings through a unified settings interface. Covers preferences (channel selection, WhatsApp verification, test notifications), integrations (webhook URLs, testing, creation), and organization (details, subscription status, Stripe portal access).

</domain>

<decisions>
## Implementation Decisions

### Settings Navigation
- Vertical tabs layout — left sidebar with sections, content area on right (like GitHub/Linear settings)
- URL changes per section (e.g., /settings/preferences, /settings/integrations) for deep-linking and back button support

### Preferences Form
- Grid of cards layout — each tier (standard/important/critical) displayed as a card with channel dropdown inside
- Test notification feedback: toast shows "Sending...", then card displays "Last test: X ago" or "Failed" as inline status
- WhatsApp verification uses multi-step wizard modal: 1) Enter phone, 2) Enter code, 3) Success
- WhatsApp channel disabled/hidden until verified — show "Set up WhatsApp" prompt to guide users

### Integration Management
- Card grid layout — each integration as a card showing type, name, webhook URL, and actions
- Webhook URL display: truncated (first/last with ...) + copy icon — click to copy, tooltip confirms
- Integration type visually distinct with logo icon + colored type badge (Grafana, Generic)
- Activity stats shown: alerts received today, last 7 days, last 30 days on each card
- Card actions: Copy URL, Test, Regenerate, Delete
- URL regeneration available with confirmation warning about breaking existing configurations
- Test webhook sends sample alert, shows success/failure toast
- Create new integration via dialog form: name + type dropdown → shows generated URL

### Organization & Billing
- Subscription status displayed as colored banner with expandable details section
- "Manage Billing" as primary button that opens Stripe portal in new tab
- Organization name editable inline (click to edit, save in place)

### Claude's Discretion
- Section groupings in settings sidebar (e.g., whether to separate Profile from Preferences)
- Entry points to settings (single sidebar link vs contextual shortcuts)
- Organization details to display (name, owner, member count, dates, usage)
- Card styling and spacing details
- Empty states for integrations list

</decisions>

<specifics>
## Specific Ideas

- Settings navigation should feel like GitHub or Linear settings — familiar vertical tab pattern
- Test notification feedback should be both immediate (toast) and persistent (inline status on card)
- WhatsApp setup needs clear guided flow — wizard prevents confusion about verification steps

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 09-settings-hub*
*Context gathered: 2026-01-31*
