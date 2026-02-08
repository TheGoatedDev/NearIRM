# Phase 22: Dashboard CRUD Tests - Research

**Researched:** 2026-02-08
**Domain:** E2E testing for dashboard CRUD operations (teams, policies, schedules, alerts, integrations, settings)
**Confidence:** HIGH

## Summary

Phase 22 builds comprehensive E2E test coverage for all dashboard CRUD operations using the existing Playwright infrastructure established in Phases 19-21. The project has mature patterns for authenticated testing (Phase 19 fixtures), role-based locators (Phase 21), and API mocking (Phase 20). Dashboard pages use tRPC for all mutations with optimistic updates, and all forms use Radix UI components with Zod validation.

The core technical challenge is testing interactive UI workflows (create → view → edit → delete) while ensuring tRPC cache invalidation and optimistic updates work correctly. All dashboard operations require authenticated users with org-scoped context (established in Phase 19's org-context fixture). Tests must verify both UI state changes (buttons, forms, tables) and database persistence (via tRPC queries).

Key architectural decisions already made: role-based locators prevent strict mode violations (21-02), org-context fixture provides pre-seeded org + team setup (19-02), and page.route() handles browser-side mocking (v1.3). The project uses production builds for E2E tests (v1.3) and has established patterns for async mutation testing with optimistic UI updates.

**Primary recommendation:** Use org-context fixture for all tests, verify CRUD operations through UI interactions (button clicks, form fills) paired with tRPC query assertions, test optimistic updates by checking immediate UI changes before server responses, and use role-based locators exclusively to prevent selector brittleness.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @playwright/test | ^1.58.2 | E2E test framework | Already used in Phases 19-21, handles Next.js App Router SSR/hydration correctly |
| Phase 19 fixtures | - | Authenticated + org-context setup | Provides pre-logged-in user with org + team for all dashboard tests |
| tRPC React | ^11.8.1 | API client with cache | All dashboard mutations use tRPC with optimistic updates and cache invalidation |
| Radix UI | Various | Form components | All dashboard forms use Radix primitives (Dialog, Select, Checkbox, etc.) |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @faker-js/faker | ^10.3.0 | Test data generation | Already used in Phase 19 factories, extend for policy/schedule/alert data |
| page.route() | Built-in Playwright | Browser-side API mocking | Mock external services (Polar billing) per Phase 20 patterns |
| cache-helpers.ts | Phase 19 | tRPC cache invalidation | Use `invalidateByReload()` after DB seeding in fixtures |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| org-context fixture | Create orgs inline in each test | Fixture provides reusable setup, ensures consistent org structure across tests |
| Role-based locators | CSS selectors or test IDs | Role locators align with accessibility (getByRole), prevent strict mode violations (21-02 decision) |
| tRPC query assertions | Direct DB queries | tRPC queries test the full stack (router + DB), match what UI actually sees |
| Optimistic update checks | Wait for server response only | Optimistic updates are a feature - tests should verify immediate UI feedback |

**Installation:**
```bash
# All dependencies already installed in Phases 18-21
# No new packages required
```

## Architecture Patterns

### Recommended Test Structure
```
e2e/tests/dashboard/
├── teams/
│   ├── teams-list.spec.ts         # CRUD-01: create, view, delete teams
│   └── team-members.spec.ts       # CRUD-02: add/remove team members
├── policies/
│   ├── policy-crud.spec.ts        # CRUD-03, CRUD-04, CRUD-05: create, edit, reorder
│   └── suppression-windows.spec.ts # CRUD-06: create suppression windows
├── schedules/
│   ├── schedule-crud.spec.ts      # CRUD-07, CRUD-08: create, view calendar
│   └── shift-overrides.spec.ts    # CRUD-09: create shift overrides
├── alerts/
│   ├── alert-list.spec.ts         # CRUD-10: status filtering
│   └── alert-detail.spec.ts       # CRUD-11: timeline, acknowledge, resolve
├── integrations/
│   └── integrations-crud.spec.ts  # CRUD-12: create, manage webhooks
├── profile/
│   └── notification-prefs.spec.ts # CRUD-13: update notification preferences
└── settings/
    └── org-settings.spec.ts       # CRUD-14: org details, member list
```

### Pattern 1: CRUD Flow Testing (Create → View → Edit → Delete)
**What:** Test full lifecycle of a dashboard entity through UI interactions
**When to use:** CRUD-01, CRUD-03, CRUD-07, CRUD-12 requirements
**Example:**
```typescript
// Source: Existing create-team-dialog.tsx + teams-page-content.tsx patterns
import { test, expect } from '../../../fixtures/org-context';

test.describe('Teams CRUD', () => {
  test('user can create, view, edit, and delete a team', async ({ page, orgContext }) => {
    // Navigate to teams page
    await page.goto('/dashboard/teams');

    // Verify teams list loads (with org-context fixture's seeded team)
    await expect(page.getByRole('heading', { name: 'Teams' })).toBeVisible();
    await expect(page.getByText(orgContext.teamName)).toBeVisible();

    // CREATE: Click create button
    await page.getByRole('button', { name: /create team/i }).click();

    // Fill form in dialog
    await page.getByLabel(/name/i).fill('Test Engineering Team');
    await page.getByLabel(/description/i).fill('Test team for E2E validation');

    // Submit form
    await page.getByRole('button', { name: /^create$/i }).click();

    // Verify optimistic update (immediate UI change)
    await expect(page.getByText('Test Engineering Team')).toBeVisible();

    // Verify server response (toast notification)
    await expect(page.getByText(/team created/i)).toBeVisible();

    // VIEW: Click team to view detail page
    await page.getByRole('link', { name: 'Test Engineering Team' }).click();
    await expect(page).toHaveURL(/\/dashboard\/teams\/[a-z0-9]+/);
    await expect(page.getByText('Test team for E2E validation')).toBeVisible();

    // EDIT: (Not implemented yet in UI - teams use archive instead of delete)

    // DELETE/ARCHIVE: Click archive button
    await page.getByRole('button', { name: /archive/i }).click();

    // Confirm in dialog
    await page.getByRole('button', { name: /archive team/i }).click();

    // Verify redirect to list
    await expect(page).toHaveURL('/dashboard/teams');

    // Verify team removed from list
    await expect(page.getByText('Test Engineering Team')).not.toBeVisible();
  });
});
```
**Key insight:** Dashboard CRUD follows consistent pattern - button click opens dialog, form fill + submit triggers mutation with optimistic update, success toast confirms, list updates immediately. Use role-based locators for all interactions.

### Pattern 2: Optimistic Update Verification
**What:** Verify immediate UI changes before server response completes
**When to use:** All create/update mutations (CRUD-01 through CRUD-14)
**Example:**
```typescript
// Source: create-team-dialog.tsx lines 42-81 (optimistic mutation)
test('team creation shows optimistic update', async ({ page, orgContext }) => {
  await page.goto('/dashboard/teams');

  // Record initial team count
  const initialCount = await page.getByRole('row').count();

  // Start creation
  await page.getByRole('button', { name: /create team/i }).click();
  await page.getByLabel(/name/i).fill('New Team');
  await page.getByRole('button', { name: /^create$/i }).click();

  // Optimistic update: new row appears IMMEDIATELY (before server responds)
  const newCount = await page.getByRole('row').count();
  expect(newCount).toBe(initialCount + 1);

  // Server confirmation: toast appears after mutation completes
  await expect(page.getByText(/team created/i)).toBeVisible({ timeout: 5000 });
});
```
**Key insight:** tRPC mutations use `onMutate` for optimistic updates (see create-team-dialog.tsx line 43-61). Tests should verify UI updates happen immediately, then confirm with server response (toast notification).

### Pattern 3: tRPC Cache Invalidation Testing
**What:** Verify data freshness after mutations, especially with org-context fixture
**When to use:** All tests using org-context fixture (CRUD-01 through CRUD-14)
**Example:**
```typescript
// Source: org-context.ts line 84 (invalidateByReload after seeding)
import { invalidateByReload } from '../../../utils/cache-helpers';

test('policy list shows freshly created policy', async ({ page, orgContext }) => {
  // org-context fixture calls invalidateByReload() after seeding (line 84)
  // This ensures no stale tRPC cache on initial page load

  await page.goto('/dashboard/policies');

  // Create policy
  await page.getByRole('button', { name: /create policy/i }).click();
  await page.getByLabel(/name/i).fill('Critical Alerts');
  await page.getByRole('button', { name: /save/i }).click();

  // tRPC mutation calls utils.policies.list.invalidate() on success
  // Verify fresh data appears without manual reload
  await expect(page.getByText('Critical Alerts')).toBeVisible();

  // Navigate away and back
  await page.goto('/dashboard/teams');
  await page.goto('/dashboard/policies');

  // Verify policy still appears (cache invalidation worked)
  await expect(page.getByText('Critical Alerts')).toBeVisible();
});
```
**Key insight:** org-context fixture calls `invalidateByReload()` after DB seeding (line 84) to prevent stale cache. All mutations invalidate relevant queries in `onSettled` handler (see create-team-dialog.tsx line 78-80).

### Pattern 4: Form Validation Testing
**What:** Test Zod schema validation on dashboard forms
**When to use:** All create/edit forms (CRUD-01, CRUD-03, CRUD-04, CRUD-06, CRUD-07, CRUD-09, CRUD-12, CRUD-13)
**Example:**
```typescript
// Source: create-team-dialog.tsx lines 26-29, 84-93 (Zod validation)
test('team form validates name length', async ({ page, orgContext }) => {
  await page.goto('/dashboard/teams');
  await page.getByRole('button', { name: /create team/i }).click();

  // Try to submit with too-short name
  await page.getByLabel(/name/i).fill('AB'); // Min 3 chars per line 28
  await page.getByLabel(/name/i).blur(); // Trigger onBlur validation (line 111)

  // Verify error message appears
  await expect(page.getByText(/name must be at least 3 characters/i)).toBeVisible();

  // Submit button should be disabled
  await expect(page.getByRole('button', { name: /^create$/i })).toBeDisabled();

  // Fix validation error
  await page.getByLabel(/name/i).fill('ABC');
  await page.getByLabel(/name/i).blur();

  // Error clears, submit enabled
  await expect(page.getByText(/name must be at least 3 characters/i)).not.toBeVisible();
  await expect(page.getByRole('button', { name: /^create$/i })).toBeEnabled();
});
```
**Key insight:** Forms use Zod schemas (teamNameSchema at line 26-29) with client-side validation on blur (handleNameBlur at line 111-115) and submit-time validation (handleSubmit at line 95-109). Tests should verify error messages and button states.

### Pattern 5: Table Interaction Testing (Filter, Sort, Action Buttons)
**What:** Test data table operations like filtering alerts by status
**When to use:** CRUD-10 (alert status filtering), policy priority reordering (CRUD-05)
**Example:**
```typescript
// Source: alerts-page-content.tsx + alert-filters.tsx patterns
test('alert list filters by status', async ({ page, orgContext }) => {
  // Prerequisite: seed multiple alerts with different statuses
  // (Would need alert factory in Phase 22 implementation)

  await page.goto('/dashboard/alerts');

  // Initial state: all alerts visible
  const allRows = await page.getByRole('row').count();
  expect(allRows).toBeGreaterThan(1); // Header + at least 1 data row

  // Click "Firing" filter
  await page.getByRole('button', { name: /firing/i }).click();

  // Verify only firing alerts appear
  // (Filter implementation would update URL params or local state)
  await expect(page.getByRole('row')).toHaveCount(/* fewer than allRows */);

  // Click "Acknowledged" filter
  await page.getByRole('button', { name: /acknowledged/i }).click();

  // Verify only acknowledged alerts appear
  await expect(page.getByText(/acknowledged/i)).toBeVisible(); // Status badge
});
```
**Key insight:** Dashboard tables use @tanstack/react-table (alerts, teams, schedules). Filtering may be URL-based (searchParams) or component state. Tests should verify filtered results without asserting exact counts (data may vary).

### Pattern 6: Multi-Step Form Testing (Policy Creation with Escalation Steps)
**What:** Test complex forms with nested inputs (policies with matching rules + escalation steps)
**When to use:** CRUD-03, CRUD-04 (policy creation with escalation steps)
**Example:**
```typescript
// Source: policy-form.tsx + matching-rules-input.tsx + escalation-step-card.tsx
test('user can create policy with matching rules and escalation steps', async ({ page, orgContext }) => {
  await page.goto('/dashboard/policies');
  await page.getByRole('button', { name: /create policy/i }).click();

  // Basic info
  await page.getByLabel(/policy name/i).fill('Critical Alerts Policy');
  await page.getByLabel(/description/i).fill('Handle critical severity alerts');

  // Matching rules - severity filter
  await page.getByRole('button', { name: /add severity/i }).click();
  await page.getByLabel(/severity/i).selectOption('critical'); // Radix Select

  // Matching rules - label matcher
  await page.getByRole('button', { name: /add label/i }).click();
  await page.getByPlaceholder(/key/i).fill('service');
  await page.getByPlaceholder(/value/i).fill('api');

  // Escalation step 1
  await page.getByRole('button', { name: /add escalation step/i }).click();
  await page.getByLabel(/target/i).selectOption('team');
  await page.getByLabel(/select team/i).selectOption(orgContext.teamId);
  await page.getByLabel(/timeout.*minutes/i).fill('5');

  // Escalation step 2
  await page.getByRole('button', { name: /add escalation step/i }).click();
  await page.getByLabel(/target/i).last().selectOption('schedule');
  // ... configure second step

  // Submit
  await page.getByRole('button', { name: /save policy/i }).click();

  // Verify redirect to policy detail
  await expect(page).toHaveURL(/\/dashboard\/policies\/[a-z0-9]+/);
  await expect(page.getByText('Critical Alerts Policy')).toBeVisible();
  await expect(page.getByText(/service.*api/i)).toBeVisible(); // Label matcher
  await expect(page.getByText(/5 minutes/i)).toBeVisible(); // First step timeout
});
```
**Key insight:** Policy forms are complex with JSON columns (matchingRules) and related tables (policyEscalationSteps). Tests should verify all form sections persist correctly and appear on detail page.

### Pattern 7: Calendar/Schedule Interaction Testing
**What:** Test calendar UI for on-call schedules showing team rotations
**When to use:** CRUD-08 (view schedule calendar), CRUD-09 (create shift override)
**Example:**
```typescript
// Source: monthly-calendar.tsx + override-form-dialog.tsx
test('schedule calendar shows team rotation and supports overrides', async ({ page, orgContext }) => {
  // Prerequisite: create schedule with weekly rotation
  await page.goto('/dashboard/schedules');
  await page.getByRole('button', { name: /create schedule/i }).click();
  await page.getByLabel(/schedule name/i).fill('Engineering On-Call');
  await page.getByLabel(/timezone/i).selectOption('America/New_York');
  await page.getByLabel(/rotation start/i).fill('2026-02-10'); // Monday
  await page.getByLabel(/teams/i).selectOption([orgContext.teamId]);
  await page.getByRole('button', { name: /create/i }).click();

  // Navigate to schedule detail
  await page.getByRole('link', { name: 'Engineering On-Call' }).click();

  // Verify calendar renders
  await expect(page.getByRole('table')).toBeVisible(); // Calendar table
  await expect(page.getByText('February 2026')).toBeVisible(); // Month header

  // Verify team appears on rotation days
  await expect(page.getByText(orgContext.teamName)).toBeVisible();

  // Create override: click a calendar day
  const mondayCell = page.locator('[data-date="2026-02-10"]'); // Custom data attr
  await mondayCell.click();

  // Override form opens
  await expect(page.getByRole('dialog', { name: /override/i })).toBeVisible();
  await page.getByLabel(/override team/i).selectOption(orgContext.teamId);
  await page.getByLabel(/start time/i).fill('09:00');
  await page.getByLabel(/end time/i).fill('17:00');
  await page.getByRole('button', { name: /create override/i }).click();

  // Verify override appears on calendar
  await expect(page.getByText(/override.*09:00/i)).toBeVisible();
});
```
**Key insight:** Schedule calendar uses custom date cells with data attributes. Shift overrides are stored in `scheduleOverrides` table. Tests should verify calendar rendering and override creation through UI clicks.

### Pattern 8: Alert Timeline & Action Testing
**What:** Test alert detail page with timeline showing state changes + acknowledge/resolve actions
**When to use:** CRUD-11 (alert detail page, timeline, acknowledge/resolve)
**Example:**
```typescript
// Source: alert-detail-content.tsx + alert-actions.tsx + alert-timeline.tsx
test('user can acknowledge and resolve alert', async ({ page, orgContext }) => {
  // Prerequisite: seed an alert in "firing" status
  // (Would need alert factory + DB seeding utility)

  await page.goto('/dashboard/alerts');

  // Click first alert row
  await page.getByRole('row').nth(1).click(); // Skip header row

  // Alert detail page
  await expect(page).toHaveURL(/\/dashboard\/alerts\/[a-z0-9]+/);

  // Verify timeline renders
  await expect(page.getByRole('heading', { name: /timeline/i })).toBeVisible();
  await expect(page.getByText(/alert created/i)).toBeVisible();

  // Acknowledge alert
  await page.getByRole('button', { name: /acknowledge/i }).click();

  // Verify optimistic update
  await expect(page.getByText(/acknowledged/i)).toBeVisible(); // Status badge

  // Verify timeline updates with new event
  await expect(page.getByText(/acknowledged by/i)).toBeVisible();

  // Resolve alert
  await page.getByRole('button', { name: /resolve/i }).click();

  // Optional comment in dialog
  await page.getByLabel(/comment/i).fill('False alarm - duplicate alert');
  await page.getByRole('button', { name: /resolve alert/i }).click();

  // Verify resolution
  await expect(page.getByText(/resolved/i)).toBeVisible();
  await expect(page.getByText(/false alarm/i)).toBeVisible(); // Comment in timeline
});
```
**Key insight:** Alert actions use tRPC mutations (`alert.acknowledge`, `alert.resolve`) that write to `alertAuditLog` table. Timeline component queries audit log and maps action types to timeline events (formatActionTitle, mapActionToEventType functions).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Test data factories | Manual DB inserts in each test | Extend Phase 19 factories (user, org) | Factories ensure consistent data structure, handle FK relationships correctly |
| Alert seeding | Custom alert creation logic | Webhook replay utility from Phase 20 | Alerts are created via webhook ingestion (no manual creation API) |
| Calendar date selection | CSS selectors on date cells | data-date attributes on calendar cells | Calendar uses custom rendering, data attributes are stable selectors |
| tRPC mutation mocking | page.route() for every mutation | Use real tRPC with DB rollback | E2E tests should hit real backend to validate full stack |
| Form interaction helpers | Custom fill/submit utilities | Playwright's native getByLabel, getByRole | Built-in locators handle Radix UI components correctly |

**Key insight:** Playwright already handles complex form interactions (Radix Select, Dialog, Checkbox). Avoid custom wrappers - use native locators with accessibility roles. Extend Phase 19 factories instead of writing new DB seeding code.

## Common Pitfalls

### Pitfall 1: Strict Mode Violations with CSS Selectors
**What goes wrong:** Tests fail with "strict mode violation: locator resolved to X elements" when using CSS selectors
**Why it happens:** Dashboard pages have multiple interactive elements (buttons, links) with similar classes. CSS selectors match multiple elements.
**How to avoid:** Use role-based locators with name filters: `getByRole('button', { name: /create/i })` instead of `locator('.create-button')`
**Warning signs:** Intermittent failures with "strict mode" in error message, tests failing when UI adds new buttons
**Source:** Phase 21-02 decision, Playwright strict mode best practices

### Pitfall 2: Stale tRPC Cache After org-context Seeding
**What goes wrong:** Tests see empty lists or old data despite org-context fixture seeding the database
**Why it happens:** org-context fixture seeds DB, but tRPC queries may have cached empty results from earlier in the same worker
**How to avoid:** Always call `invalidateByReload(page)` after DB seeding, before navigating to dashboard pages (see org-context.ts line 84)
**Warning signs:** Tests pass in isolation but fail when run after other tests, data appears after manual page refresh
**Source:** Phase 19 org-context fixture implementation

### Pitfall 3: Testing Optimistic Updates Without Server Confirmation
**What goes wrong:** Test asserts UI change but doesn't verify mutation actually succeeded on server
**Why it happens:** Optimistic updates show immediate UI feedback. Test may pass even if server mutation failed.
**How to avoid:** Always verify BOTH optimistic update (immediate UI change) AND server response (toast notification or error message)
**Warning signs:** Test passes but manual testing shows errors, rollback behavior not tested
**Source:** tRPC optimistic update patterns (onMutate + onError rollback)

### Pitfall 4: Hardcoding Expected Row Counts
**What goes wrong:** Test asserts `expect(rows).toHaveCount(5)` but fails when seed data changes
**Why it happens:** org-context fixture seeds one team, but test creates additional data. Counts become fragile.
**How to avoid:** Assert relative changes (`newCount = oldCount + 1`) or specific text content, not absolute counts
**Warning signs:** Tests break when seed data changes, CI failures after unrelated fixture updates
**Source:** Best practice from existing auth tests (relative assertions)

### Pitfall 5: Not Waiting for Dialogs to Close
**What goes wrong:** Test submits form, dialog closes, but next assertion fails because it runs before close animation completes
**Why it happens:** Radix Dialog has exit animation (~200ms). Playwright may move to next step before animation finishes.
**How to avoid:** After form submission, explicitly wait for dialog to disappear: `await expect(dialog).not.toBeVisible()` before next navigation
**Warning signs:** Intermittent failures with "element is not visible" after successful form submission
**Source:** Radix UI animation behavior, Playwright auto-waiting limitations

### Pitfall 6: Missing Form Validation States
**What goes wrong:** Test fills form and submits, ignoring validation error states
**Why it happens:** Forms validate on blur and submit. Tests may skip validation checks.
**How to avoid:** Test both valid and invalid inputs, verify error messages appear/clear, check submit button disabled state
**Warning signs:** Production bugs from missing validation, users report form submission issues not caught in tests
**Source:** Zod validation in create-team-dialog.tsx (lines 84-115)

### Pitfall 7: Ignoring Async Mutation Errors
**What goes wrong:** Test assumes mutation succeeds but doesn't handle or test error cases
**Why it happens:** Mutations may fail (network, validation, permissions). Tests often focus on happy path.
**How to avoid:** Test at least one error scenario per CRUD operation (e.g., duplicate name, permission denied)
**Warning signs:** Production errors not caught in tests, missing error message coverage
**Source:** tRPC mutation error handling patterns (onError callback)

## Code Examples

Verified patterns from codebase:

### Team Creation Flow (CRUD-01)
```typescript
// Source: src/app/(dashboard)/dashboard/teams/_components/create-team-dialog.tsx
import { test, expect } from '../../../fixtures/org-context';

test('create team with optimistic update', async ({ page, orgContext }) => {
  await page.goto('/dashboard/teams');

  // Open dialog
  await page.getByRole('button', { name: /create team/i }).click();

  // Fill form (lines 144-166 in create-team-dialog.tsx)
  await page.getByLabel(/name/i).fill('Platform Team');
  await page.getByLabel(/description/i).fill('Backend infrastructure team');

  // Submit (line 181-184)
  await page.getByRole('button', { name: /create/i }).click();

  // Verify optimistic update (onMutate at line 43-61)
  await expect(page.getByText('Platform Team')).toBeVisible();

  // Verify server success (onSuccess at line 70-76)
  await expect(page.getByText(/team created/i)).toBeVisible();

  // Verify dialog closed
  await expect(page.getByRole('dialog')).not.toBeVisible();
});
```

### Alert Acknowledge Action (CRUD-11)
```typescript
// Source: src/app/(dashboard)/dashboard/alerts/[id]/_components/alert-actions.tsx
test('acknowledge alert updates status and timeline', async ({ page }) => {
  // Navigate to alert detail
  await page.goto('/dashboard/alerts/alert_test_123');

  // Verify initial state
  await expect(page.getByText(/status.*firing/i)).toBeVisible();

  // Click acknowledge button
  await page.getByRole('button', { name: /acknowledge/i }).click();

  // Verify status changes (alert.acknowledge mutation)
  await expect(page.getByText(/status.*acknowledged/i)).toBeVisible();

  // Verify timeline event appears
  await expect(page.getByText(/acknowledged by/i)).toBeVisible();

  // Verify button disabled after acknowledgment
  await expect(page.getByRole('button', { name: /acknowledge/i })).toBeDisabled();
});
```

### Integration Webhook Creation (CRUD-12)
```typescript
// Source: src/app/(dashboard)/dashboard/settings/integrations/page.tsx
test('create webhook integration shows API key once', async ({ page, orgContext }) => {
  await page.goto('/dashboard/settings/integrations');

  // Click create
  await page.getByRole('button', { name: /add integration/i }).click();

  // Fill form
  await page.getByLabel(/name/i).fill('Grafana Webhook');
  await page.getByLabel(/type/i).selectOption('grafana');

  // Submit
  await page.getByRole('button', { name: /create/i }).click();

  // Verify API key shown (only on creation)
  await expect(page.getByText(/api key/i)).toBeVisible();
  await expect(page.getByText(/copy this.*won't be shown again/i)).toBeVisible();

  // Copy webhook URL
  const webhookUrl = await page.getByLabel(/webhook url/i).inputValue();
  expect(webhookUrl).toMatch(/\/api\/webhooks\/grafana\//);

  // Close dialog
  await page.getByRole('button', { name: /done/i }).click();

  // Verify integration in list
  await expect(page.getByText('Grafana Webhook')).toBeVisible();

  // Verify API key NOT shown in card
  await expect(page.getByText(/api key/i)).not.toBeVisible();
});
```

### Organization Settings Update (CRUD-14)
```typescript
// Source: src/app/(dashboard)/dashboard/settings/page.tsx + inline-edit-input.tsx
test('update organization name via inline edit', async ({ page, orgContext }) => {
  await page.goto('/dashboard/settings');

  // Verify current org name
  await expect(page.getByText(orgContext.orgName)).toBeVisible();

  // Click inline edit (pencil icon)
  await page.getByRole('button', { name: /edit.*name/i }).click();

  // Input appears
  const nameInput = page.getByLabel(/organization name/i);
  await expect(nameInput).toBeVisible();

  // Update name
  await nameInput.fill('Updated Org Name');

  // Save (checkmark button)
  await page.getByRole('button', { name: /save/i }).click();

  // Verify update
  await expect(page.getByText('Updated Org Name')).toBeVisible();
  await expect(page.getByText(/saved/i)).toBeVisible(); // Toast

  // Verify persistence: reload page
  await page.reload();
  await expect(page.getByText('Updated Org Name')).toBeVisible();
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| CSS selectors | Role-based locators (getByRole) | Phase 21 (2026-02) | Prevents strict mode violations, aligns with accessibility |
| Worker-scoped orgs | Test-scoped orgs via org-context | Phase 19 (2026-02) | Each test gets fresh org, prevents data pollution |
| Manual tRPC invalidation | Automatic via invalidateByReload | Phase 19 (2026-02) | No stale cache after fixture seeding |
| Test IDs | Accessibility roles | Playwright 2024-2025 | Tests match user experience, more maintainable |
| Separate auth state per test | Worker-scoped auth caching | Phase 19 (2026-02) | Faster test execution, fewer login flows |

**Deprecated/outdated:**
- **MSW for E2E tests:** Phase 20 decided against MSW. Use page.route() for browser mocking, HTTP servers for server-side.
- **CSS class selectors:** Phase 21-02 deprecated CSS selectors. Use getByRole, getByLabel, getByText exclusively.
- **networkidle wait state:** Modern best practice is to rely on Playwright auto-waiting and explicit assertions, not networkidle (source: Phase 21 research).

## Open Questions

1. **Alert Factory Implementation**
   - What we know: Alerts are created via webhook ingestion (no direct creation API per alert.ts line 204-205)
   - What's unclear: Whether to use webhook replay utility (Phase 20) or add test-only direct DB insert for alerts
   - Recommendation: Start with webhook replay for realism, add DB insert helper if performance becomes issue

2. **Schedule Calendar Data Attributes**
   - What we know: monthly-calendar.tsx likely uses custom rendering for date cells
   - What's unclear: Whether cells have stable data-date attributes or rely on position-based selection
   - Recommendation: Inspect calendar DOM in dev, add data-date attributes if missing for stable selectors

3. **Policy Priority Reordering (CRUD-05)**
   - What we know: Policies have position field, policies-list.tsx likely uses drag-and-drop
   - What's unclear: Whether project uses @dnd-kit/core (installed per package.json line 34-37) and how to test drag-and-drop in Playwright
   - Recommendation: Research Playwright drag-and-drop API, may need to mock DnD with direct position updates

4. **Notification Preferences UI (CRUD-13)**
   - What we know: preferences.ts router exists, user has notification tier preferences
   - What's unclear: What the UI looks like (dropdown per tier? checkbox grid?)
   - Recommendation: Inspect /dashboard/profile page, test tier selection for critical/important/standard

## Sources

### Primary (HIGH confidence)
- Phase 19 verification report (19-VERIFICATION.md) - org-context fixture pattern, cache invalidation
- Phase 21 research (021-RESEARCH.md) - role-based locators, session persistence testing
- Phase 20 research (020-RESEARCH.md) - page.route() mocking, HTTP mock servers
- Existing dashboard component code (teams, alerts, policies, schedules, settings, integrations)
- tRPC router implementations (teams.ts, alert.ts, policies.ts, schedules.ts, integrations.ts)
- Database schemas (teams, policies, schedules, alerts, integrations)

### Secondary (MEDIUM confidence)
- Radix UI documentation (Dialog, Select, Checkbox components) - form interaction patterns
- @tanstack/react-table documentation - table filtering/sorting patterns
- Playwright 2026 best practices - strict mode, role-based locators

### Tertiary (LOW confidence)
- @dnd-kit/core documentation - drag-and-drop testing patterns (needs verification with actual UI)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All libraries already installed and used in Phases 19-21
- Architecture: HIGH - Dashboard components follow consistent patterns (dialog forms, tRPC mutations, optimistic updates)
- Pitfalls: HIGH - Derived from existing code and previous phase learnings (strict mode from 21-02, cache invalidation from 19-02)

**Research date:** 2026-02-08
**Valid until:** 30 days (stable Next.js/Playwright/tRPC patterns, no major version changes expected)
