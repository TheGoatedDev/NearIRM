# Codebase Concerns

**Analysis Date:** 2026-02-24

## Tech Debt

**Email Verification Token Format (Better Auth):**
- Issue: Email verification endpoint uses internal token format that cannot be replicated for E2E testing
- Files: `e2e/tests/auth/email-verification.spec.ts` (line 38-44, skipped test)
- Impact: Cannot properly test email verification flow end-to-end; relies on production-like email service integration
- Fix approach: Either integrate mail trap service (Mailhog), use Better Auth's internal token generation mechanism, or accept limited coverage for this flow

**Alert Processing Concurrency Risk:**
- Issue: Multiple alert workers (concurrency: 5) process same alert.incidentKey simultaneously during race conditions
- Files: `src/server/alerts/worker.ts` (line 571-574), `src/server/queue/queues.ts`
- Impact: Duplicate incident key checks may race; deduplication window logic assumes sequential processing
- Fix approach: Add database-level unique constraint on (incidentKey, integrationId) with conflict resolution, or implement distributed locking via Redis

**Manual Circular Dependency Workaround:**
- Issue: Dynamic import in acknowledge.ts to avoid circular dependency with resolve.ts
- Files: `src/server/alerts/acknowledge.ts` (line 55-69)
- Impact: Auto-resolution scheduling deferred until resolve.ts loads; error silently caught and logged; potential missing auto-resolution if module fails to load
- Fix approach: Refactor shared logic to separate module (`src/server/alerts/shared.ts`), eliminate circular dependency

**Missing Auto-Resolution Scheduling Documentation:**
- Issue: Code comments reference "plan 05-03" suggesting auto-resolution scheduling was phased
- Files: `src/server/alerts/acknowledge.ts` (line 64-68), `src/server/alerts/resolve.ts`
- Impact: Unclear if auto-resolution is fully implemented or incomplete; creates maintenance confusion
- Fix approach: Remove phase references; document current state clearly

## Known Bugs

**Email Verification Flow Incomplete:**
- Symptoms: Email verification endpoint cannot be tested; token format unknown
- Files: `e2e/tests/auth/email-verification.spec.ts`
- Trigger: User attempts email verification via link in email
- Workaround: Manual verification testing required; consider using alternative auth flows (magic link works)

**Re-Escalation Logic Complexity:**
- Symptoms: Alert re-fire behavior depends on policy.reAckBehavior; logic branches create inconsistent states
- Files: `src/server/alerts/worker.ts` (line 367-461)
- Trigger: Acknowledged alert receives new firing event
- Workaround: Ensure policy.reAckBehavior is always set to known value before relying on re-escalation

## Security Considerations

**API Key Secret Fallback:**
- Risk: API_KEY_SECRET can fall back to BETTER_AUTH_SECRET if not explicitly set
- Files: `src/env.js` (line 18)
- Current mitigation: Optional field; produces runtime error if missing
- Recommendations: Either make API_KEY_SECRET required or document fallback behavior clearly; audit all webhook authentication code

**Token Hash Validation:**
- Risk: Acknowledgment tokens compared via hash; token generation must use consistent algorithm
- Files: `src/server/alerts/tokens.ts`, `src/server/alerts/acknowledge.ts`
- Current mitigation: Tokens generated with crypto.subtle.digest("SHA-256")
- Recommendations: Verify token expiration is enforced; ensure index on expiresAt for cleanup jobs

**Webhook Authentication Gaps:**
- Risk: Generic webhook ingestion requires integration authentication but validation not visible
- Files: `src/app/api/webhooks/generic/[integrationId]/route.ts`
- Current mitigation: Integration lookup by ID; assumes integrationId is secret enough
- Recommendations: Implement HMAC signature verification for webhook payloads; add rate limiting per integration

**Environment Variable Exposure Risk:**
- Risk: BETTER_AUTH_SECRET optional in development; BYPASS_SUBSCRIPTION_CHECK defaults to false but exists
- Files: `src/env.js` (lines 11-14, 57-60)
- Current mitigation: Validation at build time; .env not committed
- Recommendations: Rotate BETTER_AUTH_SECRET in production; audit BYPASS_SUBSCRIPTION_CHECK usage in billing router

## Performance Bottlenecks

**Alert Deduplication Window Query:**
- Problem: findFirst() on large alert tables without full index utilization
- Files: `src/server/alerts/worker.ts` (line 268-274)
- Cause: Query filters by (incidentKey, integrationId, lastSeenAt) with 24-hour window; lastSeenAt index may not be selective enough
- Improvement path: Add composite index (incidentKey, integrationId, lastSeenAt DESC) and consider limiting result set to most recent only

**Escalation Step Resolution:**
- Problem: getCurrentOnCallTeam() called for each escalation step; may hit schedule API repeatedly
- Files: `src/lib/policies/escalation.ts`
- Cause: No caching of on-call team within single escalation flow
- Improvement path: Cache on-call team lookups within single escalation context (e.g., pass resolved team to step processor)

**Notification Delivery Status Tracking:**
- Problem: Update delivery status with separate DB calls (pending → sending → sent/failed)
- Files: `src/server/notifications/send.ts` (lines 137-140, 275-282, 294-300)
- Cause: Three sequential updates per notification; could be single upsert
- Improvement path: Batch status updates; consider single transactional update with payload

**Large JSON Fields Storage:**
- Problem: Alert.rawPayload stores complete webhook payload; scales with large Grafana/SigNoz payloads
- Files: `src/server/alerts/worker.ts` (line 327)
- Cause: No filtering or truncation of raw payload
- Improvement path: Store only essential fields from raw payload; archive full payload separately if audit trail needed

## Fragile Areas

**Alert State Transitions:**
- Files: `src/server/alerts/worker.ts`, `src/server/alerts/acknowledge.ts`, `src/server/alerts/resolve.ts`
- Why fragile: State transitions (firing → acknowledged → resolved) must be atomic; multiple handlers (worker, acknowledge, resolve, refirehandler) can modify same alert
- Safe modification: Always use transactions (db.$transaction); never modify alert state outside transaction; test all state paths (firing→ack, ack→firing, firing→resolved, ack→resolved)
- Test coverage: Alert state machine tests missing; verify all transitions in Vitest

**Policy Escalation Matching:**
- Files: `src/lib/policies/match.ts`, `src/server/alerts/worker.ts` (line 504-508)
- Why fragile: Policy matching uses alert.severity, alert.source, alert.labels; labels are unstructured; adding new label matching rules breaks existing patterns
- Safe modification: Test label matching with example Grafana/SigNoz/generic webhook payloads; document label format expectations
- Test coverage: Policy matching has limited E2E test coverage; add fixtures for each alert source

**Database Connection Pooling:**
- Files: `src/server/db/index.ts` (line 22)
- Why fragile: MariaDB adapter connectionLimit hardcoded to 10; production workload may exceed limit
- Safe modification: Make connectionLimit configurable via env var with conservative default; monitor connection pool exhaustion
- Test coverage: Load test alert processing with 5 concurrent workers

**BullMQ Job Configuration:**
- Files: `src/server/queue/queues.ts`
- Why fragile: Retry strategies (exponential backoff) may not suit all job types; removal policies (removeOnComplete) may lose debugging info
- Safe modification: Test backoff strategy with realistic network latency; consider separate queues for different failure modes
- Test coverage: Global setup starts workers but doesn't test failure recovery scenarios

## Scaling Limits

**Alert Ingestion Queue Capacity:**
- Current capacity: Single BullMQ worker with concurrency 5; alertIngestionQueue keeps max 1000 completed jobs
- Limit: Breaks when alert rate exceeds 5 jobs/second sustained (assuming 1s processing time per job)
- Scaling path: Increase concurrency value; add horizontal scaling with multiple worker processes; implement job batching for high-volume sources

**Notification Delivery Backoff:**
- Current capacity: notificationQueue with 5 attempts, exponential backoff (2s, 4s, 8s, 16s, 32s)
- Limit: Total retry window = ~62 seconds; if delivery service down > 62s, notifications permanently lost
- Scaling path: Increase backoff delays for sustained outages; add circuit breaker to fail fast and re-queue; implement dead letter queue

**On-Call Schedule Resolution:**
- Current capacity: Each escalation step resolves current on-call team synchronously
- Limit: If team has N members and each receives notification, notification queue grows O(N) per escalation
- Scaling path: Batch notifications per escalation step; consider async resolution with job deduplication

**Database Connection Pool:**
- Current capacity: 10 connections from each process
- Limit: With 5 concurrent alert workers + tRPC API + other operations, pool exhaustion at ~200-300 RPS
- Scaling path: Use connection pooling service (PgBouncer for PostgreSQL, ProxySQL for MySQL); increase connectionLimit with separate pool per worker

## Dependencies at Risk

**Better Auth Email Verification Token Format:**
- Risk: Undocumented internal format; cannot create test tokens without reverse-engineering
- Impact: Email verification flow cannot be fully tested; users cannot verify emails without real email service
- Migration plan: Consider switching to Clerk.com (better test support), Auth0, or implementing custom email verification

**BullMQ Job Format Volatility:**
- Risk: Job data serialized to Redis; SuperJSON transformer used but format may break across versions
- Impact: Jobs enqueued with old data format may fail after library upgrade
- Migration plan: Version job payloads; add migration step to transform old formats on dequeue

**MariaDB Adapter for Prisma:**
- Risk: MariaDB adapter relatively new; MySQL compatibility not guaranteed across versions
- Impact: Database migrations may fail; introspection may produce different schemas
- Migration plan: Keep detailed migration logs; test in staging before production upgrades; maintain MariaDB version parity across environments

## Missing Critical Features

**Webhook Signature Verification:**
- Problem: Generic webhook endpoint accepts unsigned payloads; anyone with integrationId can inject alerts
- Blocks: Secure multi-tenant alert ingestion; compliance requirements (SOC 2, ISO 27001)
- Recommendation: Implement HMAC-SHA256 signature on webhook payload; document in integration API

**Alert Deduplication Tuning UI:**
- Problem: Deduplication window (dedupWindowHours) set at integration creation; no runtime configuration
- Blocks: Users cannot adjust deduplication for specific alert types without API call
- Recommendation: Add dashboard UI to edit integration settings post-creation

**Dead Letter Queue for Failed Jobs:**
- Problem: Failed jobs kept in queue indefinitely (removeOnFail: false); no manual intervention workflow
- Blocks: Visibility into persistent failures; requires direct Redis inspection
- Recommendation: Add DLQ table; implement job replay mechanism with retry policy updates

**Alert Fingerprint Configuration:**
- Problem: Incident key computed from alertname + labels; no way to customize fingerprinting logic per integration
- Blocks: Handling alert sources with volatile labels (e.g., container IDs that change per restart)
- Recommendation: Add fingerprinting strategy field to integration; support multiple fingerprinting modes

## Test Coverage Gaps

**Alert State Machine Transitions:**
- What's not tested: State transition rules (firing→ack, ack→firing via refirehandler, ack→resolved)
- Files: `src/server/alerts/worker.ts`, `src/server/alerts/acknowledge.ts`, `src/server/alerts/resolve.ts`
- Risk: State corruption on edge cases (simultaneous acknowledgment + external resolution)
- Priority: HIGH - State machine is critical path for alert lifecycle

**Deduplication Logic:**
- What's not tested: Race conditions during deduplication (concurrent identical alerts); boundary cases (alert at dedup window cutoff)
- Files: `src/server/alerts/worker.ts` (line 263-312)
- Risk: Duplicate alerts slip through; occurrence count incorrect
- Priority: HIGH - Affects alert correlation accuracy

**Policy Matching with Complex Labels:**
- What's not tested: Label matching with special characters, Unicode, null/undefined values
- Files: `src/lib/policies/match.ts`
- Risk: Policy matching fails silently for edge case label values
- Priority: MEDIUM - Rare in practice but breaks for specific alert sources

**Escalation Timeout Scheduling:**
- What's not tested: Re-escalation job execution; timeout accuracy; cycle counting (max 3 cycles)
- Files: `src/server/alerts/acknowledge.ts`, `src/server/queue/workers/`
- Risk: Re-escalation never fires or fires incorrectly; infinite escalation cycles possible
- Priority: HIGH - User-facing timeout guarantees

**Database Transaction Failures:**
- What's not tested: Partial transaction failures; db.$transaction rollback behavior; orphaned audit logs
- Files: `src/server/alerts/worker.ts` (line 280-293, 315-343)
- Risk: Inconsistent state if transaction partially succeeds
- Priority: MEDIUM - Good transaction handling but not explicitly tested

**Email HTML Escaping:**
- What's not tested: XSS prevention in email templates; special characters in alert names/annotations
- Files: `src/server/notifications/send.ts` (line 22-29)
- Risk: Stored XSS if HTML escaping incomplete
- Priority: MEDIUM - Current implementation covers basics but edge cases untested

---

*Concerns audit: 2026-02-24*
