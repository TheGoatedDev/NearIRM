# Pitfalls Research

**Domain:** Incident Response Management / On-Call Alerting
**Researched:** 2026-01-24
**Confidence:** HIGH

## Critical Pitfalls

### Pitfall 1: Silent Webhook Failures (The "Everything Looks Fine" Problem)

**What goes wrong:**
Webhook receivers appear to work during development but silently drop alerts in production. Alerts from Grafana, monitoring tools, or external services fail to reach users, but the sender receives 200 OK responses. No one knows alerts were lost until users complain about missing notifications.

**Why it happens:**
Developers implement webhook receivers that synchronously process alerts before responding. When processing fails (database timeout, notification service error, validation failure), the error occurs after the 200 OK was sent. Monitoring tools interpret the 200 as success and don't retry.

**How to avoid:**
Implement "verify → enqueue → ACK" pattern:
1. Validate webhook payload minimally (signature, basic schema)
2. Write to queue (or database) with tenant_id and raw payload
3. Return 200 OK within 2-3 seconds
4. Process asynchronously from queue
5. Route processing failures to Dead Letter Queue with alerting

Never do business logic (deduplication, escalation, notification) before responding to webhook.

**Warning signs:**
- Webhook endpoint response time > 2 seconds
- No separate queue/job processor architecture
- Processing errors logged but webhook returns 200
- Missing Dead Letter Queue monitoring
- "It worked in testing" but production has gaps

**Phase to address:**
Phase 1 (Alert Ingestion) - Non-negotiable architecture decision. Cannot be retrofitted easily.

---

### Pitfall 2: Deduplication Without State Recovery (The "Lost Context" Problem)

**What goes wrong:**
Alert deduplication works great until the server restarts, deployments happen, or the process crashes. After recovery, duplicate alerts flood users because deduplication state was lost. Or worse: alerts are incorrectly deduplicated because stale fingerprints persist across incident resolution.

**Why it happens:**
Developers store deduplication fingerprints in-memory (Redis, application cache) without persistence or proper TTL management. When state is lost, the system has no memory of which alerts are duplicates. When state persists too long, resolved incidents get incorrectly merged with new ones.

**How to avoid:**
1. Store deduplication state in primary database with `created_at`, `last_seen_at`, and `resolved_at` timestamps
2. Set deduplication window explicitly (e.g., 5 minutes for most alerts, 1 hour for flapping services)
3. When alert arrives, check if matching fingerprint exists WHERE resolved_at IS NULL AND last_seen_at > NOW() - deduplication_window
4. On incident resolution, set resolved_at timestamp to close deduplication window
5. Add monitoring: alert when deduplication window is bypassed (sudden spike in unique incidents from same source)

Never rely solely on Redis/cache for deduplication state without database backing.

**Warning signs:**
- Deduplication logic in cache layer only
- No explicit deduplication window configuration
- Same alert creates multiple incidents after deployment
- Users complain about "alert storms" that "suddenly started working again"
- No monitoring on incident creation rate by source

**Phase to address:**
Phase 1 (Alert Ingestion) - Architecture must include persistent deduplication state from day one.

---

### Pitfall 3: Escalation Without Idempotency (The "Triple Page" Problem)

**What goes wrong:**
Scheduler process triggers escalation, sends notification, then crashes before marking escalation as complete. On restart, it sees the same unacknowledged alert and sends notification again. User receives duplicate pages at 2am. In worst case, job runs 3x before state is finally updated, sending triple notifications.

**Why it happens:**
Escalation logic follows pattern: "if timeout reached AND not acknowledged → send notification → mark as escalated". Between sending notification and updating database, failure occurs (crash, deployment, network partition). Database still shows "not escalated" so next scheduler run repeats the process.

**How to avoid:**
Make escalation attempts idempotent with status transitions:
1. Create escalation_attempts table with unique constraint on (alert_id, escalation_level, user_id)
2. BEFORE sending notification: INSERT attempt record with status='pending' (unique constraint prevents duplicates)
3. Send notification
4. UPDATE attempt status='completed' with notification_id and timestamp
5. Retry jobs that have status='pending' for > 5 minutes (likely stuck due to earlier failure)

Scheduler queries for alerts needing escalation by checking for MISSING escalation_attempts, not by checking alert state.

**Warning signs:**
- No escalation_attempts audit table
- State updates happen after external calls (notification API)
- Users report receiving "the same page twice"
- No unique constraints preventing duplicate escalations
- Scheduler logic uses "if not exists" checks without transactions

**Phase to address:**
Phase 2 (Escalation Policies) - Must be designed into escalation system from start.

---

### Pitfall 4: Multi-Tenant Data Leakage (The "Org A Sees Org B's Alerts" Problem)

**What goes wrong:**
User from Organization A logs in and sees alerts belonging to Organization B. Or worse: User A acknowledges an alert, but the acknowledgment applies to a different organization's incident. This is a Code Red security incident that destroys customer trust immediately.

**Why it happens:**
Queries filter by alert_id, user_id, or schedule_id without verifying tenant_id/organization_id. Connection pooling, shared caches, or async job contexts contaminate queries with wrong tenant context. Row-level security (RLS) policies miss edge cases or fail silently during async operations.

**How to avoid:**
Defense-in-depth approach:
1. **Database layer:** Add organization_id to EVERY table, include in ALL indexes, enforce foreign key constraints
2. **Application layer:** Create TenantContext that must be set for every request; throw error if missing
3. **Query layer:** Add `WHERE organization_id = ?` to EVERY query as a code review requirement
4. **RLS layer:** Implement PostgreSQL Row-Level Security as backup defense (not primary)
5. **Test layer:** Create multi-tenant integration tests that verify tenant isolation for EVERY feature
6. **Monitoring:** Alert when query returns data for org_id not matching authenticated user's org_id

Critical: Never trust application-layer filtering alone. Database constraints must prevent cross-tenant queries.

**Warning signs:**
- organization_id not in every table
- Queries that don't reference organization_id
- No multi-tenant integration tests
- Connection pooling without context clearing
- Async jobs that inherit wrong tenant context
- Cache keys without org_id prefix

**Phase to address:**
Phase 0 (Foundation) - Multi-tenant architecture must be established before ANY features are built. Cannot be retrofitted.

---

### Pitfall 5: Schedule Gaps During DST Transitions (The "No One On-Call" Problem)

**What goes wrong:**
On-call schedule rotations work perfectly for months, then Daylight Saving Time changes. Suddenly there's a 1-hour gap where no one is on-call, or a 1-hour overlap where two people are both on-call. Alerts during the gap go unhandled; alerts during overlap cause confusion about ownership.

**Why it happens:**
Developers calculate shift times using naive datetime math ("start time + 24 hours = end time"). During DST transitions, "24 hours later" doesn't equal "same time tomorrow" in local time. Application assumes "9am-9am rotation" is always 24 hours, but it's 23 hours when DST starts, 25 hours when DST ends.

**How to avoid:**
1. Store schedule configurations with timezone (e.g., "America/Los_Angeles") not UTC offset
2. Store rotation START time in local timezone, but calculate shift boundaries using timezone-aware libraries
3. When calculating "next shift", use date arithmetic not duration arithmetic: "tomorrow at 9am" not "now + 24 hours"
4. Before any DST transition date (March/November in US), run validation check:
   - Generate schedule for week including DST transition
   - Verify no gaps (every minute has exactly one person on-call)
   - Verify no overlaps (no minute has multiple people on-call)
5. Add monitoring: alert if schedule query returns zero users for current time

Use libraries: Luxon (JS), date-fns-tz (JS), Arrow (Python), Joda-Time (Java) - NOT native Date objects.

**Warning signs:**
- Storing times as UTC timestamps without timezone context
- Using Date math (adding hours) instead of calendar math (adding days)
- No DST transition tests
- Single timezone assumption (always UTC)
- Schedule generation doesn't account for local time rules

**Phase to address:**
Phase 2 (Schedules) - Must be designed with timezone awareness from start. Very difficult to fix retroactively.

---

### Pitfall 6: Notification Delivery Without Fallback (The "Silent Failure" Problem)

**What goes wrong:**
Push notification to mobile app fails (user uninstalled app, device token expired, user disabled notifications). System logs the error but doesn't try alternative channels. User never receives critical alert. From the user's perspective: "the system didn't alert me." From the system's perspective: "we sent the notification."

**Why it happens:**
Developers implement single-channel notification without considering channel reliability. Push notification API returns success, but success only means "submitted to delivery queue" not "delivered to user." Actual delivery happens later and failures are reported asynchronously (if at all).

**How to avoid:**
Implement graduated fallback policy:
1. Try primary channel (push notification) - timeout: 10 seconds
2. If primary fails OR not confirmed delivered within 30 seconds → try secondary channel (SMS)
3. If secondary fails OR not acknowledged within 2 minutes → try tertiary channel (phone call)
4. Track notification attempts in database with channel, status, and timestamp
5. Monitor delivery confirmation webhooks from providers (FCM, APNs, Twilio)
6. Surface escalation failures to admin dashboard immediately

Critical: "Sent" ≠ "Delivered" ≠ "Acknowledged". Track all three states separately.

**Warning signs:**
- Single notification channel per user
- No retry or fallback logic
- "Sent successfully" logged when provider returns 200 (not delivery confirmation)
- Missing delivery confirmation webhook handlers
- No monitoring for delivery failure rate
- Users configure contact preferences but system doesn't respect priority order

**Phase to address:**
Phase 2 (Notification Policies) - Fallback channels should be part of initial notification architecture.

---

### Pitfall 7: Alert Fatigue From Poor Grouping (The "100 Alerts For One Outage" Problem)

**What goes wrong:**
Service has an outage affecting 50 endpoints. Monitoring system sends 50 individual alerts. Each alert triggers separate notification. User receives 50 push notifications in 30 seconds. They silence notifications or become desensitized. Next time, they ignore the REAL critical alert buried in the noise.

**Why it happens:**
Alert grouping uses fingerprints that are too specific (including hostname, endpoint, timestamp). Each variation creates unique incident. Developers focus on deduplication (exact matches) but ignore grouping (similar alerts that should be combined).

**How to avoid:**
Implement two-tier alert management:
1. **Deduplication:** Exact match on fingerprint (prevents "same alert 5 times")
   - Include: alert_name, severity, source, key labels
   - Exclude: timestamp, instance_id, specific host
2. **Grouping:** Similar alerts combined into incident
   - Group by: service, cluster, root cause indicator
   - Time window: 5 minutes (configurable per alert type)
   - Example: "api.checkout service - high error rate" groups all checkout endpoint alerts
3. Send ONE notification per incident (not per alert)
4. Notification includes: "5 alerts grouped into this incident"
5. Allow users to configure grouping rules per integration

Prometheus Alertmanager pattern: Use `group_by` labels that match your service architecture.

**Warning signs:**
- Notification count matches alert count (1:1 ratio)
- Users complain about "alert storms"
- Fingerprints include timestamps, hostnames, or instance IDs
- No grouping configuration in alert ingestion
- Single service outage creates dozens of incidents
- No "group_by" or "group_wait" configuration

**Phase to address:**
Phase 1 (Alert Ingestion) - Grouping strategy must be part of initial alert architecture.

---

### Pitfall 8: Acknowledgment Race Conditions (The "Who's Handling This?" Problem)

**What goes wrong:**
Alert arrives. User A and User B both see unacknowledged alert at same time. Both click "acknowledge." Both receive confirmations. Both think they're handling it. Neither actually handles it because each assumes the other is working on it. Or opposite problem: both start working on it simultaneously, duplicating effort.

**Why it happens:**
Acknowledgment logic checks "if status = 'unacknowledged' then update status = 'acknowledged'" without atomic compare-and-swap. Between check and update, another user's acknowledgment completes. Database ends up with last-writer-wins, both users see success message.

**How to avoid:**
Make acknowledgment atomic with ownership claim:
```sql
UPDATE incidents
SET status = 'acknowledged',
    acknowledged_by = $user_id,
    acknowledged_at = NOW()
WHERE id = $incident_id
  AND organization_id = $org_id
  AND status = 'firing'  -- critical: only acknowledge if still firing
RETURNING *;
```
1. If UPDATE returns zero rows → someone else already acknowledged → return error or "already acknowledged by {other_user}"
2. If UPDATE returns one row → this user successfully claimed ownership
3. Broadcast acknowledgment to all viewers via websocket/SSE so UIs update in real-time
4. Add audit log entry with user_id, timestamp, and incident state before/after

Never check-then-update. Always update-with-condition.

**Warning signs:**
- Acknowledgment uses SELECT then UPDATE (two queries)
- No optimistic locking or version field
- Multiple users can acknowledge same alert
- No real-time updates when someone else acknowledges
- "Already acknowledged" shows wrong user name
- No audit trail of acknowledgment attempts

**Phase to address:**
Phase 3 (Acknowledgment Flow) - Must be designed with atomic operations from start.

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Skip Dead Letter Queue | Faster development | Lost alerts, no visibility into failures | Never - DLQ is critical for reliability |
| In-memory deduplication only | Simpler architecture | Data loss on restart, no audit trail | Proof-of-concept only, never production |
| Single notification channel | Easier to implement | Silent failures when channel unavailable | MVP if users understand limitations |
| No timezone support (UTC only) | Avoid datetime complexity | Scheduling bugs, poor UX for global teams | Single-timezone organizations only |
| Synchronous webhook processing | Simpler code flow | Timeout issues, scaling problems, lost alerts | Never - this pattern causes alert loss |
| Alert grouping disabled | One less thing to configure | Alert fatigue, user burnout | Only if handling very low alert volumes (< 5/day) |
| Skip escalation idempotency | Fewer database tables | Duplicate notifications, poor user experience | Never - creates 2am duplicate pages |
| No multi-tenant tests | Faster test suite | Data leakage, security incidents | Only for single-tenant deployments |

## Integration Gotchas

Common mistakes when connecting to external services.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Grafana webhooks | Process alert synchronously before returning 200 | Enqueue immediately, process async, return 200 within 2s |
| Grafana signatures | Skip HMAC validation "for now" | Always validate HMAC signatures with timestamp check to prevent replay attacks |
| Push notifications (FCM/APNs) | Assume 200 response means delivered | Track device token lifecycle, handle token refresh, monitor delivery confirmations |
| SMS (Twilio) | Retry failed SMS immediately | Use exponential backoff, respect rate limits, implement carrier-level fallback |
| Email notifications | Send email synchronously in webhook handler | Queue emails, use transactional email service, monitor delivery webhooks |
| Prometheus Alertmanager | Import alerts without preserving group_by labels | Respect grouping labels, maintain time windows for group_wait and group_interval |
| Webhook receivers | Trust client-provided organization_id | Extract tenant context from authenticated webhook token, never trust payload |

## Performance Traps

Patterns that work at small scale but fail as usage grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Fetching all org alerts to filter client-side | Slow page loads, high memory usage | Add organization_id to WHERE clause, database indexes on (org_id, created_at) | > 1,000 total alerts across all orgs |
| Polling database for escalations | High CPU, scheduler drift, missed escalations | Use job queue (BullMQ) or database event triggers for time-based escalations | > 100 active incidents |
| Synchronous notification in request path | Slow API responses, timeouts | Queue notifications, process async, return immediately | > 10 concurrent alerts/min |
| Single background job processing all alerts | Alert processing delays, backlog growth | Parallel job workers, partition by organization_id or priority | > 50 alerts/min |
| No database connection pooling | Slow queries, connection exhaustion | Configure connection pool (min 10, max 50 for typical app) | > 20 concurrent users |
| Recalculating schedule on every page load | Slow dashboard loads | Cache calculated schedule with TTL, invalidate on schedule changes | > 10 schedules or > 50 rotations |
| Full-text search on alert descriptions | Query timeouts, lock contention | Use dedicated search index (Postgres GIN, Elasticsearch) | > 10,000 total incidents |

## Security Mistakes

Domain-specific security issues beyond general web security.

| Mistake | Risk | Prevention |
|---------|------|------------|
| No webhook authentication | Attackers create fake alerts, DDoS via alert spam | Require HMAC signatures (Grafana pattern) or shared secrets per integration |
| organization_id from client request | Multi-tenant data leakage, users see other orgs' alerts | Extract org_id from authenticated session, add to all queries, enforce with RLS |
| No rate limiting on alert ingestion | Alert spam, database overload, cost explosion | Rate limit per integration (100/min), per org (500/min), with alerting |
| Storing notification tokens unencrypted | Token theft allows impersonation, unauthorized notifications | Encrypt FCM/APNs tokens at rest, use key management service |
| No audit logging | Cannot investigate "who acknowledged what" or security incidents | Log all state changes (created, acknowledged, resolved) with user_id, IP, timestamp |
| Webhook URLs without secrets | Webhook URL leaked → anyone can view alert stream | Include random token in webhook URL, rotate on compromise |
| No IP allowlisting for webhooks | Attackers brute-force webhook endpoints | Allow webhook source IPs only (Grafana Cloud, monitoring providers) |
| Exposing internal system details in alerts | Information disclosure to users who shouldn't see infrastructure | Sanitize alert messages, remove internal hostnames/IPs, map to user-friendly names |

## UX Pitfalls

Common user experience mistakes in this domain.

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| No "who's on-call now" widget | Users don't know who will receive their escalation | Show current on-call person with countdown to next rotation on every relevant page |
| Alert details require clicking through multiple screens | Slow incident response, missed context | Show key alert info (severity, source, message, time) in list view and notification |
| No "test notification" button | Users configure contact methods but unsure if they work | Add "send test alert" for users to verify SMS/push/email delivery |
| Can't silence alerts without acknowledging | Users silence important alerts to stop noise | Separate "acknowledge" (I'm handling this) from "snooze" (remind me in 30min) |
| Timezone displayed in UTC only | Confusion about schedule rotations, escalation times | Display times in user's local timezone with explicit timezone indicator |
| No incident timeline | Impossible to understand "what happened when" | Show timeline: alert fired → escalated → acknowledged → resolved with timestamps |
| Generic error messages | "Webhook failed" with no details prevents debugging | Show detailed error: "Grafana webhook failed: invalid HMAC signature" with troubleshooting link |
| No bulk operations | Acknowledging 20 alerts from same outage requires 20 clicks | Bulk acknowledge, bulk resolve, with confirmation dialog |

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **Webhook receiver:** Often missing HMAC validation — verify signature check exists and test with invalid signature
- [ ] **Notification delivery:** Often missing fallback channels — verify SMS fallback exists when push fails
- [ ] **Escalation policies:** Often missing idempotency — verify duplicate escalation is prevented in race conditions
- [ ] **Alert deduplication:** Often missing persistence — verify deduplication survives server restart
- [ ] **Schedule rotations:** Often missing DST handling — verify no gaps/overlaps during spring/fall DST transitions
- [ ] **Multi-tenant queries:** Often missing organization_id filter — verify all queries include org_id WHERE clause
- [ ] **Acknowledgment:** Often missing race condition handling — verify only one user can acknowledge each alert
- [ ] **Dead Letter Queue:** Often missing monitoring — verify DLQ has alerting when entries added
- [ ] **Webhook async processing:** Often missing timeout handling — verify jobs timeout and retry with backoff
- [ ] **Database indexes:** Often missing composite indexes — verify (org_id, created_at) indexes exist on incident tables
- [ ] **Alert grouping:** Often missing group_by configuration — verify similar alerts combine into single incident
- [ ] **Notification preferences:** Often missing validation — verify test notification works before saving preferences

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Webhook synchronous processing causing timeouts | MEDIUM | 1. Deploy queue-based architecture 2. Replay webhooks from provider's retry queue 3. Check provider logs for permanent failures |
| Lost deduplication state after restart | LOW | 1. Deploy database-backed deduplication 2. Manually merge duplicate incidents created during gap 3. Communicate to users about temporary duplication |
| Escalation duplicates (triple paging) | LOW | 1. Add escalation_attempts table with unique constraints 2. Manually deduplicate notification logs 3. Apologize to on-call engineers |
| Multi-tenant data leakage | CRITICAL | 1. Immediately revoke affected sessions 2. Audit all data access in last 7 days 3. Notify affected customers 4. Add RLS + app-layer filters 5. Full security review |
| DST schedule gaps | MEDIUM | 1. Manually cover gaps with on-call overrides 2. Deploy timezone-aware scheduling 3. Validate all future schedules for gaps |
| Notification channel failures | LOW | 1. Add fallback channels to user preferences 2. Retry failed notifications via alternate channel 3. Verify user contact info is current |
| Alert fatigue from poor grouping | LOW | 1. Configure grouping rules per integration 2. Retroactively group historical alerts 3. Survey users on signal-to-noise ratio |
| Acknowledgment race conditions | LOW | 1. Add optimistic locking with version field 2. Show "acknowledged by X" message to second user 3. Add real-time updates via websocket |

## Pitfall-to-Phase Mapping

How roadmap phases should address these pitfalls.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Silent webhook failures | Phase 1: Alert Ingestion | Test webhook with forced processing failures; verify DLQ receives failed events |
| Deduplication state loss | Phase 1: Alert Ingestion | Restart server during active deduplication window; verify no duplicates created |
| Escalation duplicates | Phase 2: Escalation Policies | Kill job worker mid-escalation; verify no duplicate notifications sent on restart |
| Multi-tenant data leakage | Phase 0: Foundation | Multi-tenant integration tests for every query; attempt to access other org's data |
| DST schedule gaps | Phase 2: Schedules | Generate schedule for week including DST; verify no gaps or overlaps |
| Notification delivery failures | Phase 2: Notification Policies | Disable user's push notifications; verify SMS fallback triggers |
| Alert grouping failures | Phase 1: Alert Ingestion | Send 10 similar alerts rapidly; verify single incident created with 10 grouped alerts |
| Acknowledgment race conditions | Phase 3: Acknowledgment Flow | Two users acknowledge simultaneously; verify only one succeeds, other sees "already ack'd" |

## Sources

### Incident Management Research
- [5 Incident Management Lessons To Carry Into 2026 - The New Stack](https://thenewstack.io/5-incident-management-lessons-to-carry-into-2026/)
- [Incident Response in 2026: A Step-by-Step Playbook - Nucamp](https://www.nucamp.co/blog/incident-response-in-2026-a-step-by-step-playbook-with-checklists)
- [Google SRE - Root Cause Analysis for Probing Incident](https://sre.google/workbook/incident-response/)

### On-Call Best Practices
- [Save your engineers' sleep: best practices for on-call processes - Ably](https://ably.com/blog/best-practices-for-on-call-processes)
- [A manager's guide to improving on-call - Atlassian](https://www.atlassian.com/incident-management/on-call/improving-on-call)
- [Best practices for on-call scheduling and management - Cortex](https://www.cortex.io/post/best-practices-for-on-call-scheduling-and-management)

### Platform Reliability Issues
- [PagerDuty (and OpsGenie) alternatives - The Pragmatic Engineer](https://blog.pragmaticengineer.com/pagerduty-alternatives/)
- [Opsgenie Alternatives 2026 - Rootly](https://rootly.com/sre/opsgenie-alternatives-2026-compare-features-cost-roi)

### Webhook Reliability Patterns
- [Build Reliable Webhooks - Inngest](https://www.inngest.com/patterns/build-reliable-webhooks)
- [How to Take Control of Your Webhook Reliability - Hookdeck](https://hookdeck.com/webhooks/guides/taking-control-of-your-webhook-reliability)
- [Webhook Best Practices: Production-Ready Implementation - InventiveHQ](https://inventivehq.com/blog/webhook-best-practices-guide)
- [Webhooks at Scale: Best Practices and Lessons Learned - Hookdeck](https://hookdeck.com/blog/webhooks-at-scale)

### Alert Deduplication
- [Alert Deduplication Rules - Squadcast](https://support.squadcast.com/services/alert-deduplication-rules/alert-deduplication-rules)
- [Inside Alertmanager: How Alert Grouping and Deduplication Work](https://ac-programming.com/projects/Alertmanager/Project10/project10.html)
- [Reduce Alert Noise with Key-Based Deduplication - Squadcast](https://medium.com/@squadcast/reduce-alert-noise-and-streamline-incident-management-with-key-based-deduplication-11ccdbcbdd82)

### Escalation Policies
- [Escalation Policies - PagerDuty Documentation](https://support.pagerduty.com/main/docs/escalation-policies)
- [Escalation Policy Basics - PagerDuty](https://support.pagerduty.com/main/docs/escalation-policies-and-schedules)
- [Proven escalation policy framework - Hyperping](https://hyperping.com/blog/escalation-policies-guide)
- [2026 buyer's guide: Top on-call scheduling tools - incident.io](https://incident.io/blog/2026-buyers-guide-top-on-call-scheduling-tools-every-team-needs)

### Multi-Tenant Security
- [Multi-Tenant Leakage: When Row-Level Security Fails in SaaS - Medium](https://medium.com/@instatunnel/multi-tenant-leakage-when-row-level-security-fails-in-saas-da25f40c788c)
- [Tenant Data Isolation: Patterns and Anti-Patterns - Propelius](https://propelius.ai/blogs/tenant-data-isolation-patterns-and-anti-patterns)
- [Architecting Secure Multi-Tenant Data Isolation - Medium](https://medium.com/@justhamade/architecting-secure-multi-tenant-data-isolation-d8f36cb0d25e)

### Notification Delivery
- [Push Notification Fallbacks - Courier](https://www.courier.com/blog/push-notification-fallbacks-ensuring-message-delivery-with-email-slack-sms)
- [10 Reasons Why Your Push Notifications Are Not Delivered - FlareLane](https://blog.flarelane.com/10-reasons-why-your-push-notifications-are-not-delivered-common-causes-and-solutions/)
- [Why Most Mobile Push Notification Architecture Fails - Netguru](https://www.netguru.com/blog/why-mobile-push-notification-architecture-fails)

### Timezone and DST
- [Building On-call: Time, timezones, and scheduling - incident.io](https://incident.io/hubs/building-on-call/time-time-zones-and-scheduling)
- [Troubleshooting: schedules with Daylight saving time - Talend](https://help.qlik.com/talend/en-US/management-console-user-guide/Cloud/scheduling-with-dst-daylight-saving-time)

### Grafana Integration
- [Configure the webhook notifier for Alerting - Grafana](https://grafana.com/docs/grafana/latest/alerting/configure-notifications/manage-contact-points/integrations/webhook-notifier/)
- [Configure Incident incoming webhooks - Grafana Cloud](https://grafana.com/docs/grafana-cloud/alerting-and-irm/irm/configure/integrations/webhooks/incoming-webhooks/incident-webhooks/)
- [Webhooks in Grafana IRM - Grafana Cloud](https://grafana.com/docs/grafana-cloud/alerting-and-irm/irm/configure/integrations/webhooks/)

### Database Consistency
- [ACID Properties in DBMS - GeeksforGeeks](https://www.geeksforgeeks.org/dbms/acid-properties-in-dbms/)
- [Consistency in Database Transactions - Adam Djellouli](https://adamdjellouli.com/articles/databases_notes/04_acid_properties_and_transactions/03_consistency)

---
*Pitfalls research for: Incident Response Management / On-Call Alerting*
*Researched: 2026-01-24*
