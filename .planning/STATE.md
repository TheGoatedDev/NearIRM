# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-01-24)

**Core value:** Alerts reach the right person, reliably, every time.
**Current focus:** Phase 4 complete, ready for Phase 5

## Current Position

Phase: 5 of 5 (Alert Lifecycle & Escalation)
Plan: 7 of 7
Status: **MILESTONE COMPLETE**
Last activity: 2026-01-29 — Completed quick task 002: Send verification email on unverified login

Progress: [████████████] 100% (32 of 32 plans complete)

## Performance Metrics

**Velocity:**
- Total plans completed: 30
- Average duration: 3.1min
- Total execution time: 94min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-infrastructure-teams | 4/4 | 12min | 3min |
| 02-alert-ingestion | 6/6 | 21min | 3.5min |
| 03-schedules-user-preferences | 10/10 | 26.4min | 2.64min |
| 04-notification-policies | 5/5 | 12.2min | 2.44min |
| 05-alert-lifecycle-escalation | 7/7 | 22.4min | 3.2min |

**Recent Trend:**
- Last 5 plans: 05-02 (3min), 05-04 (4min), 05-05 (2.5min), 05-06 (4.7min), 05-07 (2min)
- Trend: Excellent velocity - Phase 5 complete with strong performance

*Updated after each plan completion*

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

### Pending Todos

None yet.

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|
| 001 | Docker and Docker Compose setup for Coolify production deployment | 2026-01-29 | f06e494 | [001-docker-coolify-production](./quick/001-docker-coolify-production/) |
| 002 | Send verification email on unverified login attempt | 2026-01-29 | 48820d0 | [002-send-verification-email-on-unverified-lo](./quick/002-send-verification-email-on-unverified-lo/) |
| 003 | Add SMTP logging and connection verification for debugging | 2026-01-29 | f19c94f | [003-investigate-smtp-not-sending-betterauth](./quick/003-investigate-smtp-not-sending-betterauth/) |

### Blockers/Concerns

**Infrastructure Decision:**
- Research recommends PostgreSQL + Graphile Worker, but PROJECT.md constraint is "stay on MySQL"
- Proceeding with MySQL + Redis + BullMQ per user's explicit technical constraint

**Database Setup:**
- ✅ MySQL running and migrations applied (pnpm db:push)
- ✅ Phase 2 schema complete (integrations, alerts, alertAuditLog)
- ✅ Phase 3 schedules schema complete (schedules, scheduleLayers, scheduleLayerTeams, scheduleOverrides)
- ✅ Phase 3 preferences schema complete (userNotificationPreferences with per-tier channels)
- ✅ End-to-end webhook flow verified
- ⚠️ Fresh migration baseline generated - user needs to apply migration when ready

**WhatsApp Setup:**
- ✅ WAHA integration complete (03-09) - replaces Meta Cloud API
- ⚠️ Requires WAHA Docker container: `docker run -p 3000:3000 devlikeapro/waha`
- ⚠️ QR code authentication needed (scan via WhatsApp app)
- ⚠️ Env var required: WAHA_API_URL (e.g., http://localhost:3000)

**Schedule Resolution:**
- ✅ Schedule resolution algorithm complete (03-04) with timezone handling and override support
- ✅ 100% test coverage via TDD with 12 comprehensive tests
- ✅ DST transition handling verified
- Next: Integrate resolution into schedules API (03-05)

**Phase 3 Complete:**
- ✅ All 10 plans executed (including gap closure plans 03-09 and 03-10)
- ✅ Build and typecheck pass
- ✅ Database schema verified (6 tables including whatsappVerificationCodes)
- ✅ All API endpoints working (schedules: 9, preferences: 5)
- ✅ Schedule resolution: 100% test coverage (12 tests via TDD)
- ✅ Shift swap functionality complete
- ✅ Preferences API complete with graceful fallback
- ✅ WAHA integration complete (direct text messaging without templates)
- ✅ WhatsApp verification flow complete (6-digit codes with expiry)
- ⚠️ Known gaps: Test suite incomplete (needs cleanup before production)
- ✅ Phase 4 ready to proceed

**Phase 4 Complete:**
- ✅ 04-01 complete: Notification policies schema (4 tables: policies, escalation steps, alert escalations, suppression windows)
- ✅ 04-02 complete: Policy matching and suppression logic (first-match-wins routing, maintenance window checks)
- ✅ 04-03 complete: Policies tRPC router (12 procedures: CRUD, position ordering, step management, suppression windows)
- ✅ 04-04 complete: Escalation engine (BullMQ delayed jobs, dynamic schedule resolution, race condition defense)
- ✅ 04-05 complete: Alert worker policy integration (automatic routing, suppression enforcement, dual worker startup)
- ✅ All verification passed: typecheck, build, schema, API procedures, module exports
- ✅ Success criteria met: policy creation, escalation steps, target routing, timeout configuration, notification tiers, suppression rules

**Phase 5 Complete:**
- ✅ 05-01 complete: Schema extensions (acknowledgment_tokens, notification_delivery, policy lifecycle config, resolutionQueue)
- ✅ 05-02 complete: Acknowledgment token generation and validation (crypto.randomBytes, timing-safe comparison, escalation cancellation)
- ✅ 05-03 complete: Alert resolution logic (resolveAlert, scheduleAutoResolution, cancelAutoResolution, resolution worker)
- ✅ 05-04 complete: Notification delivery worker (sendNotification, multi-channel dispatch, delivery tracking, notification worker)
- ✅ 05-05 complete: Acknowledgment & resolution endpoints (tRPC procedures, token-based route, external resolution)
- ✅ 05-06 complete: Re-escalation & re-fire handling (scheduleReEscalation, executeReEscalation, handleAlertRefire, cycle tracking)
- ✅ 05-07 complete: Integration testing & verification (all success criteria verified)
- ✅ All 6 Phase 5 success criteria verified: acknowledgment flow, auto-resolution, external resolution, status tracking, re-escalation, delivery confirmation
- **Phase 5: 7 of 7 plans complete - Alert lifecycle and escalation complete**

## Session Continuity

Last session: 2026-01-29T22:38:02Z
Stopped at: Quick task 003 complete
Resume file: None
Next: Milestone complete - Ready for /gsd:complete-milestone or production deployment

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
