# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-01-31)

**Core value:** Alerts reach the right person, reliably, every time.
**Current focus:** v1.2 Marketing Site & Public Presence

## Current Position

Phase: Not started (defining requirements)
Plan: —
Status: Defining requirements
Last activity: 2026-01-31 — Milestone v1.2 started

Progress: [░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░] 0%

## Previous Milestone Performance (v1.0 + v1.1)

**Velocity:**
- Total plans completed: 46
- Average duration: 5.5min
- Total execution time: 182min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-infrastructure-teams | 4/4 | 12min | 3min |
| 02-alert-ingestion | 6/6 | 21min | 3.5min |
| 03-schedules-user-preferences | 10/10 | 26.4min | 2.64min |
| 04-notification-policies | 5/5 | 12.2min | 2.44min |
| 05-alert-lifecycle-escalation | 7/7 | 22.4min | 3.2min |
| 06-foundation-pages | 4/4 | 53min | 13.3min |
| 07-complex-configuration | 6/6 | 24min | 4min |
| 08-alert-management | 4/4 | 10min | 2.5min |
| 09-settings-hub | 5/5 | 16min | 3.2min |

*v1.2 metrics will be tracked from Phase 10 onwards*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Phase 1: Simple weekly rotations only (Reduces schedule complexity, covers 80% use case)
- Phase 1: Standard vs Important notification tiers (User controls urgency without per-alert configuration)
- Phase 1: Policy-based routing over direct assignment (Enables automation and reduces manual intervention)
- Phase 1: No SMS in v1 (Carrier integration complexity, other channels sufficient)
- 01-01: Dual Redis connections for queues vs workers (Different retry requirements)
- 01-01: 5 retry attempts with exponential backoff (Balance reliability with failure visibility)
- 01-01: Keep completed jobs 1 hour, failed jobs indefinitely (Debugging vs storage tradeoff)
- 01-02: No cascade delete on audit log foreign keys - preserve audit trail even if users deleted
- 01-02: Archive pattern via isArchived boolean instead of soft delete
- 01-02: Unique constraint enforced at database level for team membership
- 01-03: Drizzle transactions for atomic multi-table operations (team + member + audit)
- 01-03: Helper function pattern for consistent audit log creation
- 01-03: Admin protection via count queries before removal/demotion
- 02-02: xxHash64 for incident keys (15x faster than SHA-256 for non-crypto use)
- 02-02: Sort labels before hashing to ensure order-independent fingerprinting
- 02-02: Default severity mapping handles common formats (P1-P5, critical/high/medium/low/info)
- 02-02: Missing or unmapped severity defaults to 'medium'
- 02-01: 5-level severity scale (critical/high/medium/low/info) matches Grafana/Prometheus standards
- 02-01: Incident key (xxHash64) + dedupWindowHours as deduplication primitives
- 02-01: State-based alert lifecycle (firing → acknowledged → resolved) instead of boolean flags
- 02-01: Audit log with nullable actorId supports both user and system actions
- 02-03: 1s base retry for alert queue (faster than notification queue) due to time sensitivity
- 02-03: 3 attempts for alert processing (vs 5 for notifications) for faster failure visibility
- 02-03: Grafana alerts processed individually even when sent as array
- 02-03: Resolved status updates existing alerts even when deduplicated
- 02-04: HMAC-SHA256 for API key hashing prevents rainbow table attacks
- 02-04: Timing-safe comparison prevents timing attacks on key verification
- 02-04: Integration type validated at endpoint level (prevents wrong webhook URL usage)
- 02-04: 202 Accepted pattern returns immediately after enqueueing (no sync DB work)
- 02-04: API_KEY_SECRET falls back to BETTER_AUTH_SECRET if not set
- 02-05: orgGuard pattern for organization scoping (consistent with teams router)
- 02-05: API key returned only on create/regenerateKey for security (never retrievable)
- 02-05: Subscription enforcement on write operations (monetization at API layer)
- 03-01: Store timezone as IANA string for DST handling in rotation schedules
- 03-01: Store handoff time as local time string (HH:MM:SS) in schedule's timezone
- 03-01: No cascade delete on override team references to preserve shift swap audit trail
- 03-01: Unique constraint on (layerId, orderIndex) enforces rotation order integrity
- 03-03: WhatsApp env vars optional for graceful degradation (app works without WhatsApp)
- 03-03: Template-only messaging for WhatsApp compliance (requires Meta approval)
- 03-03: Defer WhatsApp calling API to v1.1 (requires Meta partner integration)
- 03-03: Use @great-detail/whatsapp SDK for type safety over raw Graph API
- 03-02: Separate enum columns per severity tier (standard/important/critical channels)
- 03-02: Inline enum definitions to avoid Drizzle ORM column name collision
- 03-02: WhatsApp phone in E.164 format (varchar 20) for international compatibility
- 03-02: Default channel is 'push' for all tiers (safe fallback)
- 03-05: Use Intl.supportedValuesOf for timezone validation (always up-to-date with runtime)
- 03-05: Weekly rotation length hardcoded to 604800 seconds (7 days) per Phase 1 decision
- 03-05: getCurrentOnCall placeholder until 03-04 completes (dependency-aware implementation)
- 03-05: updateRotation replaces all teams atomically via delete+insert pattern
- 03-06: E.164 phone number format required for WhatsApp (international compatibility and Meta API requirements)
- 03-06: Soft validation for unverified WhatsApp numbers (log warning but allow save for better UX)
- 03-06: Graceful fallback to push when WhatsApp unavailable (ensures notifications always delivered)
- 03-06: System-wide WhatsApp config check before allowing channel selection (prevents selecting unavailable channels)
- 03-04: date-fns over moment.js (moment deprecated, date-fns is modern and ESM-native)
- 03-04: Vitest for unit tests (faster than Jest, better ESM support)
- 03-04: Single layer support for v1 (multi-layer deferred, covers 90% of use cases)
- 03-04: Combined schedule/layers query for performance (reduces DB roundtrips)
- 03-07: Auto-approve team-to-team shift swaps (v1 simplification, approval workflow deferred to v2)
- 03-07: Detect overlapping time ranges during validation (prevents double-booking)
- 03-07: Prevent cancelling active overrides (protects audit trail integrity)
- 03-08: Phase 3 complete with known gaps documented (WhatsApp verification and test suite incomplete but don't block Phase 4)
- 03-09: WAHA replaces Meta Cloud API (eliminates template approval requirement, enables direct text messaging)
- 03-09: Self-hosted WhatsApp via Docker QR code auth (simpler than Meta Business Suite setup)
- 03-09: Single 'default' session model for v1 (multi-session deferred if multiple WhatsApp accounts needed)
- 03-10: 6-digit numeric codes with 10-minute expiry (balance security vs usability)
- 03-10: One pending code per user/org (unique constraint prevents spam, overwrites old codes)
- 03-10: Delete expired codes on verification attempt (cleanup strategy)
- 03-10: Delete used codes immediately after successful verification (prevent reuse)
- 04-01: JSON matching rules with severity, source, and label matchers (flexible policy criteria)
- 04-01: Position-based policy priority with lower = higher priority (simple ordering model)
- 04-01: Three target types (team/schedule/user) with nullable FKs (flexible routing targets)
- 04-01: No cascade delete on alertEscalations->policy FK (preserve escalation history even if policy deleted)
- 04-02: Empty or null matching rules match all alerts (catch-all pattern for default policies)
- 04-02: Label matching supports both "equals" and "exists" operators (key presence vs exact value)
- 04-02: Default policy serves as fallback when no policies match (ensures alerts never unrouted)
- 04-02: Multiple severity/source values are OR'd, but rule types are AND'd (flexible matching logic)
- 04-03: Position normalization after delete and reorder (ensures sequential positions for predictable ordering)
- 04-03: Default policy protection at multiple levels (cannot delete, deactivate, or reorder)
- 04-03: Atomic step replacement via delete+insert (simpler than diff-based updates)
- 04-03: Target validation during updateSteps (prevents broken references to teams/schedules/users)
- 04-03: UTC time storage with future-only validation (prevents creating expired suppression windows)
- 04-04: Race condition defense via escalation status check (prevents notifications after acknowledgment)
- 04-04: Dynamic schedule resolution at escalation time via getCurrentOnCallTeam (respects real-time on-call rotation)
- 04-04: BullMQ jobId pattern `{escalationId}_step_{stepNumber}` for deduplication (prevents duplicate delayed jobs)
- 04-04: Escalation status "exhausted" when no more steps (final state for completed chains)
- 04-04: Worker concurrency 10 for escalation (higher than alert worker due to lighter operations)
- 04-05: Alert routing happens after transaction commits (ensures alert exists before routing)
- 04-05: Only NEW firing alerts trigger routing (deduplicated=false, state=firing)
- 04-05: Suppression check before policy matching (organization-wide suppression blocks all alerts)
- 04-05: Nullable policyId for suppressed alerts (no policy matched when suppressed)
- 05-01: Store tokenHash (HMAC-SHA256) instead of plaintext tokens for security (prevents token theft from database breach)
- 05-01: Track usedAt timestamp to prevent token reuse (one-time use enforcement)
- 05-01: Inline enum definition for reAckBehavior to avoid Drizzle column name collision (per 03-02 decision)
- 05-01: Null autoResolveTimeoutMinutes defaults to organization-wide 60-minute timeout (policy can override)
- 05-03: Manual resolution requires comment for audit trail (enforced at function level)
- 05-03: Idempotent state updates prevent duplicate audit entries using ne(alerts.state, "resolved") and rowsAffected check
- 05-03: Auto-resolve uses policy timeout or 60min default (reads from notificationPolicies.autoResolveTimeoutMinutes)
- 05-03: Resolution worker only processes acknowledged alerts (race condition defense via state check)
- 05-02: Deferred import pattern for scheduleAutoResolution to avoid circular dependency with 05-03 (parallel plan execution)
- 05-02: BETTER_AUTH_SECRET fallback to 'dev-secret-insecure' for development environments (optional in non-production per env schema)
- 05-02: Token consumption before transaction to prevent duplicate consumption attempts (idempotent acknowledgment handles already-acknowledged)
- 05-04: Use BETTER_AUTH_URL for deep link base URL (reuses existing environment variable, consistent with auth flow)
- 05-04: Delivery status updated inline during send (provides real-time status tracking, handles partial failures gracefully)
- 05-04: Channel dispatch switch statement for all channels (simple, type-safe, easy to add new channels)
- 05-04: Provider message ID tracking enables webhook confirmation matching for read receipts
- 05-05: Business logic delegation from API to business layer (acknowledgeAlert, resolveAlert) for centralized logic
- 05-05: Organization membership verification in tRPC endpoints prevents cross-org access
- 05-05: Token-based authorization for deep links enables unauthenticated acknowledgment flow
- 05-05: External resolution in worker delegates to resolveAlert for consistent escalation cleanup
- 05-06: Use autoResolveTimeoutMinutes for re-escalation timeout (same timeout applies to both auto-resolve and re-escalation)
- 05-06: Default re-escalation timeout 30 minutes, max 3 cycles before exhausted (balances persistence vs alert fatigue)
- 05-06: Re-escalation notifies at important tier (higher urgency than normal escalation steps)
- 05-06: Re-fire behavior follows policy reAckBehavior (clear_on_fire resets, keep_acknowledged logs only)
- 05-06: Worker job.name routing pattern for multiple job types in single queue (cleaner than separate queues)
- 06-01: Route groups for authenticated layout (enables shared layout without affecting URL structure)
- 06-01: Server layout for auth, client layout for UI interactivity (separates concerns for security and performance)
- 06-01: Exact match for '/', startsWith for other routes (correct active state for nested routes)
- 06-02: TanStack React Table for sortable data tables (industry standard, type-safe)
- 06-02: Controlled forms without React Hook Form (simpler for small forms)
- 06-02: Validation on blur with Zod safeParse (immediate feedback without spam)
- 06-02: Optimistic updates for create team (instant UI feedback)
- 06-02: Row click navigation to detail page (intuitive UX pattern)
- 06-02: Actions dropdown with stopPropagation (prevents row click interference)
- 06-02: ColumnMeta extension for responsive design (type-safe metadata)
- 06-03: listOrgMembers with excludeTeamId filter prevents showing users already in team
- 06-03: Member interface accepts string role from DB, type guards ensure safety before mutation
- 06-03: Archive redirects to /teams immediately after success
- 06-03: Role dropdown disabled during mutation to prevent race conditions
- 07-01: dnd-kit over react-dnd (better TypeScript support, smaller bundle, modern hooks API)
- 07-01: TouchSensor with 250ms delay prevents accidental drags on mobile
- 07-01: Optimistic updates for reorder with onMutate snapshot and onError rollback
- 07-01: Default policy drag disabled via useSortable disabled prop
- 07-02: Timezone selection shows common timezones at top (UX improvement)
- 07-02: Team order in rotation determined by selection order (numbered badges)
- 07-02: Intl.supportedValuesOf for timezone list (runtime-native, always up-to-date)
- 07-02: Checkbox-based team selection over multi-select (clearer rotation order)
- 07-04: eachDayOfInterval with startOfWeek/endOfWeek for full calendar grid
- 07-04: Team color assignment via index into TEAM_COLORS array (system-assigned)
- 07-04: Override detection via date overlap check (startOfDay/endOfDay)
- 07-04: Sheet component for day detail panel (right slide-out)
- 07-05: Suppression windows displayed as table with computed status (active/scheduled/expired)
- 07-05: On-call widget fetches primary schedule (first in list) for dashboard display
- 07-05: Dashboard uses 3-column grid with 2:1 split (main content vs sidebar)
- 07-05: Countdown updates every 60 seconds using setInterval
- 08-01: Default to firing status filter for most common use case
- 08-01: Debounce search at 300ms to prevent lag on keystroke
- 08-01: Use button element for banner for accessibility
- 08-02: Optional comment for resolve (changed from required to optional per CONTEXT.md)
- 08-02: Timeline events sorted newest first for easier scanning
- 08-02: Optimistic updates with query key pattern [['alert', 'get'], { input: {...} }]
- 08-04: Expand alert.get with full nested relations (escalations > policy > escalationSteps > targetSchedule)
- 08-04: Find first escalation step with targetScheduleId to determine schedule for on-call query
- 08-04: Inline CurrentOnCallCard component for simplicity (only used in one place)
- 09-01: URL-based active state using usePathname with startsWith check (enables deep-linking and correct active state for nested routes)
- 09-01: Server-side redirect from /settings to /settings/preferences (ensures users always land on valid section)
- 09-02: Test notification button shows toast (PREF-05 deferred - no backend endpoint exists)
- 09-02: WhatsApp options disabled until verified for UX safety
- 09-02: Dialog state resets on close to prevent stale state on reopen
- 09-03: Alert stats use SQL aggregation with date boundaries for efficient single-query retrieval
- 09-03: Two-phase create dialog shows webhook URL and API key only on success step
- 09-03: Activity stats display logic: show today/week when recent, otherwise total
- 09-05: Indented Members nav item under Organization with pl-7 padding for visual hierarchy
- 09-05: Type assertion for better-auth getFullOrganization response due to dynamic typing
- 09-05: AlertDialog for remove confirmation instead of inline confirm
- 09-04: InlineEditInput keeps edit state internal to prevent focus loss on parent re-render
- 09-04: Subscription data fetched via authClient.subscription.list with query params
- 09-04: Billing portal uses auto-redirect via window.location.href for seamless Stripe flow
- quick-005: WAHA_API_KEY optional for graceful degradation (WAHA can run without auth in development)
- quick-005: X-Api-Key header format per WAHA documentation (not Authorization: Bearer)
- quick-005: Centralized header construction via getWahaHeaders() for consistency

### Pending Todos

None yet.

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|
| 001 | Docker and Docker Compose setup for Coolify production deployment | 2026-01-29 | f06e494 | [001-docker-coolify-production](./quick/001-docker-coolify-production/) |
| 002 | Send verification email on unverified login attempt | 2026-01-29 | 48820d0 | [002-send-verification-email-on-unverified-lo](./quick/002-send-verification-email-on-unverified-lo/) |
| 003 | Add SMTP logging and connection verification for debugging | 2026-01-29 | f19c94f | [003-investigate-smtp-not-sending-betterauth](./quick/003-investigate-smtp-not-sending-betterauth/) |
| 004 | Generate Phase 7 VERIFICATION.md from existing evidence | 2026-01-31 | 9282370 | [004-generate-phase-7-verification](./quick/004-generate-phase-7-verification/) |
| 005 | Fix WAHA 401 unauthorized error by adding API key authentication | 2026-01-31 | 3a9d8ed | [005-fix-waha-401-unauthorized-error-in-whats](./quick/005-fix-waha-401-unauthorized-error-in-whats/) |

### Blockers/Concerns

**v1.0 + v1.1 Complete:**
- v1.0 Backend: 5 phases, 32 plans — full alerting loop operational
- v1.1 Frontend: 4 phases, 14 plans — complete management UI
- All success criteria met across 9 phases (46 plans total)

**v1.2 Marketing Site — Starting:**
- No public marketing presence currently
- Root page redirects to auth
- No documentation or SEO infrastructure
- Need to research docs framework and SEO best practices

**Infrastructure Ready:**
- Next.js 16 App Router with shadcn/ui
- MDX support needs to be added for blog/docs
- Stripe billing already integrated
- All backend functionality complete

## Session Continuity

Last session: 2026-01-31
Stopped at: Started v1.2 milestone
Resume file: None
Next: Research → Requirements → Roadmap

Config:
{
  "mode": "yolo",
  "depth": "standard",
  "parallelization": true,
  "commit_docs": true,
  "model_profile": "balanced",
  "workflow": {
    "research": true,
    "plan_check": true,
    "verifier": true
  }
}
