# Phase 4: Notification Policies - Research

**Researched:** 2026-01-29
**Domain:** Alert routing policies, escalation management, suppression rules
**Confidence:** HIGH

## Summary

Phase 4 implements notification policies that route alerts to teams/users based on matching criteria (severity, source, labels) with escalation timeouts and suppression rules for maintenance windows. Research reveals this is a well-established domain with clear patterns from platforms like PagerDuty, Grafana, and Rootly.

The standard approach uses ordered policy evaluation with "first match wins" semantics, per-step escalation timeouts using delayed job queues, and organization-wide suppression windows for maintenance. Policy matching evaluates severity (enum), source (string), and labels (JSON key-value pairs with exact match or key-exists modes). Each escalation step targets a single entity (team, schedule, or user) and has its own timeout and notification tier.

Key architectural decisions: policies are evaluated top-to-bottom until first match, each step schedules a delayed job for escalation, suppression windows are time-bound (start/end datetime), and label matching requires either generated columns or application-level filtering due to MySQL JSON indexing limitations.

**Primary recommendation:** Use ordered policy table with position/priority column, BullMQ delayed jobs for escalation timeouts, store matching rules as JSON columns with application-level filtering, and implement suppression as organization-scoped time windows with alert state tracking.

## Standard Stack

The established libraries/tools for this domain:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| BullMQ | 5.67+ | Escalation timeout scheduling | Already in project, supports delayed jobs natively, Redis-backed reliability |
| Drizzle ORM | 0.45+ | Database queries and transactions | Already in project, MySQL support, TypeScript-native |
| Zod | 4.3+ | Input validation for policy rules | Already in project via tRPC, schema validation |
| date-fns | 4.1+ | Time window calculations | Already in project, lightweight, tree-shakeable |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| date-fns-tz | 3.2+ | Timezone-aware suppression windows | Already in project (Phase 3), maintenance window scheduling |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| BullMQ delayed jobs | node-cron with DB polling | BullMQ provides built-in delayed job support, better for distributed systems |
| Application-level label matching | MySQL JSON functional indexes | Functional indexes complex with wildcard matching, application-level more flexible |
| JSON matching rules | Separate tables per rule type | JSON more flexible for schema changes, separate tables more queryable |

**Installation:**
```bash
# All dependencies already installed
# BullMQ: 5.67.0
# Drizzle ORM: 0.45.1
# Zod: 4.3.5
# date-fns: 4.1.0
# date-fns-tz: 3.2.0
```

## Architecture Patterns

### Recommended Database Schema Structure

```sql
-- Notification policies: ordered routing rules
notification_policies
├── id (varchar, cuid2)
├── organization_id (varchar, FK)
├── name (varchar, 255)
├── description (text, nullable)
├── position (int) -- Order for evaluation (lower = higher priority)
├── is_active (boolean, default: true)
├── is_default (boolean, default: false) -- One default policy per org
├── matching_rules (json) -- { severity: [], sources: [], labels: [] }
├── created_at (datetime UTC)
└── updated_at (datetime UTC)

-- Policy escalation steps: who gets notified and when
policy_escalation_steps
├── id (varchar, cuid2)
├── policy_id (varchar, FK cascade)
├── step_number (int) -- 1, 2, 3... (order of escalation)
├── target_type (enum: "team", "schedule", "user")
├── target_team_id (varchar, FK, nullable)
├── target_schedule_id (varchar, FK, nullable)
├── target_user_id (varchar, FK, nullable)
├── timeout_minutes (int) -- Wait time before escalating to next step
├── notification_tier (enum: "standard", "important", "critical")
├── created_at (datetime UTC)
└── updated_at (datetime UTC)

-- Alert escalations: tracks escalation state per alert
alert_escalations
├── id (varchar, cuid2)
├── alert_id (varchar, FK cascade)
├── policy_id (varchar, FK)
├── current_step_number (int)
├── escalation_status (enum: "active", "acknowledged", "exhausted", "suppressed")
├── started_at (datetime UTC)
├── last_escalated_at (datetime UTC, nullable)
├── acknowledged_at (datetime UTC, nullable)
├── acknowledged_by (varchar, FK user, nullable)
├── created_at (datetime UTC)
└── updated_at (datetime UTC)

-- Alert suppression windows: maintenance mode
suppression_windows
├── id (varchar, cuid2)
├── organization_id (varchar, FK)
├── name (varchar, 255)
├── reason (text, nullable)
├── start_time (datetime UTC)
├── end_time (datetime UTC)
├── created_by (varchar, FK user)
├── created_at (datetime UTC)
└── updated_at (datetime UTC)

-- Indexes
CREATE INDEX policy_org_position_idx ON notification_policies(organization_id, position);
CREATE INDEX policy_active_idx ON notification_policies(is_active);
CREATE INDEX policy_default_idx ON notification_policies(organization_id, is_default);
CREATE INDEX step_policy_idx ON policy_escalation_steps(policy_id, step_number);
CREATE INDEX escalation_alert_idx ON alert_escalations(alert_id);
CREATE INDEX escalation_status_idx ON alert_escalations(escalation_status);
CREATE INDEX suppression_org_time_idx ON suppression_windows(organization_id, start_time, end_time);
```

**Key design decisions:**
- Policy position determines evaluation order (lower = higher priority)
- One default policy per organization (catches unmatched alerts)
- Matching rules stored as JSON for flexibility
- Each step has single target (team OR schedule OR user, not multiple)
- Escalation state tracked separately from alert state
- Suppression windows are organization-wide, time-bounded

### Pattern 1: Policy Matching and Evaluation

**What:** Find first matching policy for an alert based on severity, source, and labels

**When to use:** When a new alert is created or re-fires after resolution

**Example:**
```typescript
// Source: Based on Grafana, Rootly, and PagerDuty patterns
interface MatchingRules {
  severity?: string[]; // ["critical", "high"]
  sources?: string[]; // ["grafana", "prometheus"]
  labels?: LabelMatcher[]; // [{ key: "env", value: "prod" }]
}

interface LabelMatcher {
  key: string;
  value: string | "*"; // "*" = key exists, any value
  operator: "equals" | "exists";
}

async function findMatchingPolicy(
  organizationId: string,
  alert: {
    severity: string;
    source: string;
    labels: Record<string, string>;
  }
): Promise<Policy | null> {
  // Fetch active policies ordered by position
  const policies = await db.query.notificationPolicies.findMany({
    where: and(
      eq(notificationPolicies.organizationId, organizationId),
      eq(notificationPolicies.isActive, true)
    ),
    orderBy: asc(notificationPolicies.position),
  });

  // Evaluate top-to-bottom, first match wins
  for (const policy of policies) {
    const rules = policy.matchingRules as MatchingRules;

    // Empty rules = match all
    if (!rules || Object.keys(rules).length === 0) {
      return policy;
    }

    // Check severity match
    if (rules.severity && rules.severity.length > 0) {
      if (!rules.severity.includes(alert.severity)) {
        continue; // No match, try next policy
      }
    }

    // Check source match
    if (rules.sources && rules.sources.length > 0) {
      if (!rules.sources.includes(alert.source)) {
        continue;
      }
    }

    // Check label matchers
    if (rules.labels && rules.labels.length > 0) {
      const labelsMatch = rules.labels.every((matcher) => {
        const alertValue = alert.labels[matcher.key];

        if (matcher.operator === "exists" || matcher.value === "*") {
          // Key exists check
          return alertValue !== undefined;
        } else {
          // Exact match
          return alertValue === matcher.value;
        }
      });

      if (!labelsMatch) {
        continue;
      }
    }

    // All criteria matched
    return policy;
  }

  // No policy matched, try default policy
  const defaultPolicy = await db.query.notificationPolicies.findFirst({
    where: and(
      eq(notificationPolicies.organizationId, organizationId),
      eq(notificationPolicies.isDefault, true),
      eq(notificationPolicies.isActive, true)
    ),
  });

  return defaultPolicy;
}
```

**Critical considerations:**
- Evaluate policies in order (position ASC)
- First match wins, stop evaluation
- Empty matching rules = match all alerts
- Default policy catches unmatched alerts
- All conditions are AND (severity AND source AND labels)
- Within each condition, matchers are OR (any severity in list)

### Pattern 2: Escalation Step Execution with BullMQ

**What:** Schedule delayed jobs for each escalation step, tracking state

**When to use:** When policy matched and escalation starts, or when previous step times out

**Example:**
```typescript
// Source: BullMQ delayed jobs documentation + PagerDuty escalation patterns
import { Queue } from "bullmq";
import { notificationQueue, escalationQueue } from "@/server/queue/queues";

interface EscalationJobData {
  alertId: string;
  escalationId: string;
  policyId: string;
  stepNumber: number;
}

async function startEscalation(
  alertId: string,
  policyId: string
): Promise<void> {
  // Load policy with steps
  const policy = await db.query.notificationPolicies.findFirst({
    where: eq(notificationPolicies.id, policyId),
    with: {
      escalationSteps: {
        orderBy: asc(policyEscalationSteps.stepNumber),
      },
    },
  });

  if (!policy || policy.escalationSteps.length === 0) {
    throw new Error(`Policy ${policyId} has no escalation steps`);
  }

  // Create escalation tracking record
  const escalationId = createId();
  await db.insert(alertEscalations).values({
    id: escalationId,
    alertId,
    policyId,
    currentStepNumber: 1,
    escalationStatus: "active",
    startedAt: new Date(),
  });

  // Execute first step immediately
  await executeEscalationStep({
    alertId,
    escalationId,
    policyId,
    stepNumber: 1,
  });

  // Schedule next step if exists
  const firstStep = policy.escalationSteps[0];
  const secondStep = policy.escalationSteps[1];

  if (secondStep) {
    const delayMs = firstStep.timeoutMinutes * 60 * 1000;
    await escalationQueue.add(
      "escalation-timeout",
      {
        alertId,
        escalationId,
        policyId,
        stepNumber: 2,
      },
      { delay: delayMs }
    );
  }
}

async function executeEscalationStep(
  data: EscalationJobData
): Promise<void> {
  const { alertId, escalationId, policyId, stepNumber } = data;

  // Check if escalation still active
  const escalation = await db.query.alertEscalations.findFirst({
    where: eq(alertEscalations.id, escalationId),
  });

  if (!escalation || escalation.escalationStatus !== "active") {
    // Alert was acknowledged or suppressed, stop escalation
    return;
  }

  // Load step details
  const step = await db.query.policyEscalationSteps.findFirst({
    where: and(
      eq(policyEscalationSteps.policyId, policyId),
      eq(policyEscalationSteps.stepNumber, stepNumber)
    ),
  });

  if (!step) {
    // Mark as exhausted - no more steps
    await db
      .update(alertEscalations)
      .set({
        escalationStatus: "exhausted",
        updatedAt: new Date(),
      })
      .where(eq(alertEscalations.id, escalationId));
    return;
  }

  // Resolve target (team, schedule, or user)
  const targets = await resolveEscalationTarget(step);

  // Send notifications to each target
  for (const target of targets) {
    await notificationQueue.add("send-notification", {
      userId: target.userId,
      alertId,
      tier: step.notificationTier,
      channel: target.preferredChannel,
    });
  }

  // Update escalation state
  await db
    .update(alertEscalations)
    .set({
      currentStepNumber: stepNumber,
      lastEscalatedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(alertEscalations.id, escalationId));

  // Schedule next step if exists
  const nextStep = await db.query.policyEscalationSteps.findFirst({
    where: and(
      eq(policyEscalationSteps.policyId, policyId),
      eq(policyEscalationSteps.stepNumber, stepNumber + 1)
    ),
  });

  if (nextStep) {
    const delayMs = step.timeoutMinutes * 60 * 1000;
    await escalationQueue.add(
      "escalation-timeout",
      {
        alertId,
        escalationId,
        policyId,
        stepNumber: stepNumber + 1,
      },
      { delay: delayMs }
    );
  } else {
    // No more steps, mark as exhausted
    await db
      .update(alertEscalations)
      .set({
        escalationStatus: "exhausted",
        updatedAt: new Date(),
      })
      .where(eq(alertEscalations.id, escalationId));
  }
}

async function resolveEscalationTarget(
  step: PolicyEscalationStep
): Promise<Array<{ userId: string; preferredChannel: string }>> {
  if (step.targetType === "user") {
    // Direct user targeting
    const prefs = await getUserPreferences(step.targetUserId!);
    return [{
      userId: step.targetUserId!,
      preferredChannel: prefs[step.notificationTier],
    }];
  }

  if (step.targetType === "team") {
    // Get all team members
    const members = await db.query.teamMembers.findMany({
      where: eq(teamMembers.teamId, step.targetTeamId!),
    });

    return Promise.all(
      members.map(async (member) => {
        const prefs = await getUserPreferences(member.userId);
        return {
          userId: member.userId,
          preferredChannel: prefs[step.notificationTier],
        };
      })
    );
  }

  if (step.targetType === "schedule") {
    // Resolve current on-call team from schedule (Phase 3 pattern)
    const resolution = await resolveCurrentOnCall(
      step.targetScheduleId!,
      new Date()
    );

    // Get team members from resolved team
    const members = await db.query.teamMembers.findMany({
      where: eq(teamMembers.teamId, resolution.currentTeamId),
    });

    return Promise.all(
      members.map(async (member) => {
        const prefs = await getUserPreferences(member.userId);
        return {
          userId: member.userId,
          preferredChannel: prefs[step.notificationTier],
        };
      })
    );
  }

  return [];
}
```

**Critical considerations:**
- Check escalation status before executing (may be acknowledged)
- BullMQ delayed jobs handle timeout scheduling
- Each step schedules next step after execution
- End of chain marks escalation as "exhausted"
- Notification tier from step, channel from user preferences
- Schedule resolution uses Phase 3 on-call logic

### Pattern 3: Suppression Window Checking

**What:** Check if alert should be suppressed based on active maintenance windows

**When to use:** Before starting escalation, check if organization has active suppression

**Example:**
```typescript
// Source: Datadog downtimes, ServiceNow maintenance windows, SolarWinds muting
async function isAlertSuppressed(
  organizationId: string,
  atTime: Date = new Date()
): Promise<boolean> {
  const activeWindows = await db.query.suppressionWindows.findFirst({
    where: and(
      eq(suppressionWindows.organizationId, organizationId),
      lte(suppressionWindows.startTime, atTime),
      gte(suppressionWindows.endTime, atTime)
    ),
  });

  return activeWindows !== null;
}

async function createSuppression(
  organizationId: string,
  name: string,
  startTime: Date,
  endTime: Date,
  userId: string,
  reason?: string
): Promise<SuppressionWindow> {
  // Validate time range
  if (startTime >= endTime) {
    throw new Error("Start time must be before end time");
  }

  // Create suppression window
  const windowId = createId();
  await db.insert(suppressionWindows).values({
    id: windowId,
    organizationId,
    name,
    reason,
    startTime,
    endTime,
    createdBy: userId,
  });

  // Find and mark active escalations as suppressed
  const activeEscalations = await db.query.alertEscalations.findMany({
    where: and(
      eq(alertEscalations.escalationStatus, "active")
    ),
    with: {
      alert: {
        columns: {
          organizationId: true,
        },
      },
    },
  });

  for (const escalation of activeEscalations) {
    if (escalation.alert.organizationId === organizationId) {
      await db
        .update(alertEscalations)
        .set({
          escalationStatus: "suppressed",
          updatedAt: new Date(),
        })
        .where(eq(alertEscalations.id, escalation.id));
    }
  }

  return windowId;
}

async function processSuppressedAlert(
  alertId: string,
  organizationId: string
): Promise<void> {
  // Check if currently suppressed
  const suppressed = await isAlertSuppressed(organizationId);

  if (suppressed) {
    // Create escalation record marked as suppressed
    const escalationId = createId();
    await db.insert(alertEscalations).values({
      id: escalationId,
      alertId,
      policyId: null, // No policy matched since suppressed
      currentStepNumber: 0,
      escalationStatus: "suppressed",
      startedAt: new Date(),
    });

    // Record in audit log
    await db.insert(alertAuditLog).values({
      id: createId(),
      alertId,
      action: "alert_suppressed",
      metadata: JSON.stringify({
        reason: "active_suppression_window",
      }),
    });
  } else {
    // Not suppressed, start normal escalation
    const policy = await findMatchingPolicy(organizationId, alert);
    if (policy) {
      await startEscalation(alertId, policy.id);
    }
  }
}
```

**Critical considerations:**
- Suppression is organization-wide (not per-policy)
- Overlapping windows are allowed (union of suppression)
- Suppressed alerts recorded but no notifications sent
- Active escalations paused during suppression
- When suppression ends, don't auto-resume (user must re-acknowledge)

### Anti-Patterns to Avoid

- **Pre-computing policy matches:** Don't store "matched policy ID" on alert. Policy evaluation should happen at escalation time to respect policy changes.
- **Mutating policy order without transactions:** Position reordering must be atomic to prevent evaluation race conditions.
- **Hardcoded timeout values:** Always use per-step timeout configuration, never global defaults.
- **Circular escalation chains:** Validate that escalation steps don't reference same schedule/team multiple times.
- **Forgetting timezone handling:** Suppression windows must account for organization timezone when displaying to users.

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Delayed job execution | Custom cron + DB polling | BullMQ delayed jobs | Built-in delay support, Redis-backed reliability, retry logic |
| Policy ordering/reordering | Manual position updates | Transaction with position recalculation | Race conditions, position gaps, concurrent edits |
| JSON label querying | Raw SQL string building | Drizzle sql`` + validation | SQL injection risk, type safety, parameter binding |
| Timezone conversion | Manual UTC offset math | date-fns-tz | DST transitions, timezone database updates, edge cases |
| Escalation state machine | Custom state tracking | Explicit status enum + transitions | State transition validation, audit trail, race conditions |

**Key insight:** Alert routing involves complex state machines (escalation status transitions), timing (delayed escalations, suppression windows), and matching logic (label wildcards). Each has established patterns that handle edge cases better than custom implementations.

## Common Pitfalls

### Pitfall 1: JSON Label Matching Performance

**What goes wrong:** Querying alerts by label values becomes slow as alert count grows, even with indexes.

**Why it happens:** MySQL JSON columns don't support wildcard matching with functional indexes. Generated columns work for exact paths but not for "any label with key X" patterns.

**How to avoid:**
- Use application-level filtering for policy matching (load alerts, filter in-memory)
- For high-volume scenarios, consider denormalizing common labels to columns
- Add index on `organization_id` + `created_at` for efficient time-range queries
- Cache policy matching results in Redis (TTL: 5 minutes)

**Warning signs:**
- Policy matching queries taking >500ms
- DB CPU spike when new alerts arrive
- Timeout errors in alert ingestion worker

### Pitfall 2: Escalation Race Conditions

**What goes wrong:** Alert acknowledged but escalation job already scheduled, sends duplicate notifications.

**Why it happens:** BullMQ delayed jobs execute even if state changed. No built-in cancellation when escalation acknowledged.

**How to avoid:**
- Check escalation status at start of executeEscalationStep
- Use optimistic locking with updatedAt timestamp
- Remove pending escalation jobs when alert acknowledged
- Idempotent notification sending (dedupe on userId + alertId + tier)

**Warning signs:**
- Users report notifications after acknowledging
- Escalation status shows "acknowledged" but jobs still running
- Duplicate notification records in database

### Pitfall 3: Policy Position Gaps and Reordering

**What goes wrong:** Policy positions have gaps (1, 2, 5, 8) or duplicates after multiple edits, breaking evaluation order.

**Why it happens:** Manual position updates without gap normalization. Concurrent edits without locking.

**How to avoid:**
- Normalize positions after every create/delete/reorder (1, 2, 3, 4...)
- Use database transactions for position updates
- Lock policy table during reordering (SELECT FOR UPDATE)
- Provide "move to position X" API, not "set position to X"

**Warning signs:**
- Policies evaluated in wrong order
- Position values not sequential
- Race condition errors during policy reordering

### Pitfall 4: Suppression Window Timezone Confusion

**What goes wrong:** Suppression window starts/ends at wrong times for users in different timezones.

**Why it happens:** Storing suppression times in user's local timezone instead of UTC. Not accounting for DST transitions.

**How to avoid:**
- Always store start_time and end_time in UTC
- Accept timezone parameter from client (IANA format)
- Convert to UTC on server before storage
- Display in user's timezone on frontend
- Use date-fns-tz for conversion, never manual offset math

**Warning signs:**
- Suppression starts 1 hour early/late
- Windows don't match expected time during DST transition
- Users in different timezones see different window times

### Pitfall 5: Default Policy Edge Cases

**What goes wrong:** No default policy configured, unmatched alerts disappear silently. Or multiple default policies, evaluation order breaks.

**Why it happens:** Application assumes default policy exists. No validation on create/update.

**How to avoid:**
- Enforce exactly one default policy per organization (unique index)
- Create default policy automatically when organization created
- Validate is_default changes in transaction
- Default policy can't be deleted, only disabled
- UI clearly shows "catch-all" vs "specific match" policies

**Warning signs:**
- Alerts with no escalation record
- Multiple policies marked as default
- Policy evaluation returns null

## Code Examples

Verified patterns from official sources:

### BullMQ Delayed Job for Escalation

```typescript
// Source: https://docs.bullmq.io/guide/jobs/delayed
import { Queue, Worker } from "bullmq";
import { redisConnection } from "./connection";

// Add delayed escalation job
await escalationQueue.add(
  "escalation-timeout",
  {
    alertId: "alert_123",
    escalationId: "esc_456",
    policyId: "policy_789",
    stepNumber: 2,
  },
  {
    delay: 15 * 60 * 1000, // 15 minutes in milliseconds
    jobId: `esc_456_step_2`, // Unique ID for deduplication
  }
);

// Worker processes delayed jobs after delay expires
const worker = new Worker(
  "escalations",
  async (job) => {
    await executeEscalationStep(job.data);
  },
  { connection: redisConnection }
);
```

### Drizzle Transaction for Policy Reordering

```typescript
// Source: https://orm.drizzle.team/docs/rqb-v2
import { db } from "@/server/db";

async function reorderPolicies(
  organizationId: string,
  policyId: string,
  newPosition: number
): Promise<void> {
  await db.transaction(async (tx) => {
    // Get current policies ordered by position
    const policies = await tx.query.notificationPolicies.findMany({
      where: eq(notificationPolicies.organizationId, organizationId),
      orderBy: asc(notificationPolicies.position),
    });

    // Remove policy from current position
    const policy = policies.find((p) => p.id === policyId);
    const filtered = policies.filter((p) => p.id !== policyId);

    // Insert at new position
    filtered.splice(newPosition, 0, policy!);

    // Update all positions
    for (let i = 0; i < filtered.length; i++) {
      await tx
        .update(notificationPolicies)
        .set({ position: i, updatedAt: new Date() })
        .where(eq(notificationPolicies.id, filtered[i].id));
    }
  });
}
```

### Zod Schema for Policy Matching Rules

```typescript
// Source: https://trpc.io/docs/server/procedures + https://zod.dev
import { z } from "zod";

const labelMatcherSchema = z.object({
  key: z.string().min(1),
  value: z.string(), // "*" for key-exists, specific value for exact match
  operator: z.enum(["equals", "exists"]),
});

const matchingRulesSchema = z.object({
  severity: z.array(z.enum(["critical", "high", "medium", "low", "info"])).optional(),
  sources: z.array(z.string()).optional(),
  labels: z.array(labelMatcherSchema).optional(),
});

// tRPC mutation
export const policyRouter = createTRPCRouter({
  create: protectedProcedure
    .input(
      z.object({
        organizationId: z.string(),
        name: z.string().min(1).max(255),
        matchingRules: matchingRulesSchema,
      })
    )
    .mutation(async ({ input, ctx }) => {
      // Validation ensures matching rules are well-formed
      // Create policy with validated rules
    }),
});
```

### Date-fns Suppression Window Check

```typescript
// Source: https://date-fns.org/docs/Getting-Started
import { isWithinInterval, parseISO } from "date-fns";

function isWithinSuppressionWindow(
  suppressionWindow: {
    startTime: Date;
    endTime: Date;
  },
  checkTime: Date = new Date()
): boolean {
  return isWithinInterval(checkTime, {
    start: suppressionWindow.startTime,
    end: suppressionWindow.endTime,
  });
}

// Query for active suppression windows
const now = new Date();
const activeWindows = await db.query.suppressionWindows.findMany({
  where: and(
    eq(suppressionWindows.organizationId, organizationId),
    lte(suppressionWindows.startTime, now),
    gte(suppressionWindows.endTime, now)
  ),
});

const isSuppressed = activeWindows.length > 0;
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Static routing rules | Dynamic policy evaluation with ordering | 2020+ (PagerDuty v3, Grafana v9) | More flexible routing, easier updates |
| Global escalation timeouts | Per-step timeout configuration | 2019+ (industry standard) | Flexible escalation chains, different urgencies |
| Regex label matching | Exact match + key-exists wildcard | 2021+ (Grafana, Alertmanager) | Simpler, more predictable, less error-prone |
| Permanent suppression | Time-bounded suppression windows | 2018+ (all major platforms) | Prevents forgotten mutes, safer maintenance |
| Multiple targets per step | Single target per step | 2020+ (PagerDuty best practices) | Clearer ownership, better tracking |

**Deprecated/outdated:**
- **Complex regex in policy matching:** Too error-prone, modern systems use simple equality + wildcards
- **Nested policy trees:** Flat ordered list with first-match wins is simpler and more predictable
- **Pre-computed escalation chains:** Dynamic resolution at escalation time respects policy changes
- **Broadcast to all teams:** Single target per step with explicit escalation is clearer

## Open Questions

Things that couldn't be fully resolved:

1. **Label matching performance at scale**
   - What we know: MySQL JSON indexes don't support wildcard matching efficiently
   - What's unclear: At what alert volume does application-level filtering become bottleneck
   - Recommendation: Start with application-level filtering, monitor query times, add denormalized columns if needed (>10k alerts/day)

2. **Escalation job cleanup**
   - What we know: BullMQ retains completed jobs based on removeOnComplete config
   - What's unclear: Best practice for cleaning up obsolete delayed jobs (acknowledged alerts)
   - Recommendation: Set removeOnComplete age to 1 hour, implement job cancellation on acknowledgment

3. **Policy versioning**
   - What we know: Policies can change while escalations in-flight
   - What's unclear: Should in-flight escalations use policy version at start time or current version
   - Recommendation: Use current policy version (simpler), accept that changes affect in-flight escalations

## Sources

### Primary (HIGH confidence)
- [BullMQ Delayed Jobs](https://docs.bullmq.io/guide/jobs/delayed) - Official documentation for delayed job scheduling
- [Drizzle ORM MySQL](https://orm.drizzle.team/docs/column-types/mysql) - JSON column types and querying
- [PagerDuty Escalation Policies](https://support.pagerduty.com/main/docs/escalation-policies) - Industry standard escalation patterns
- [Grafana Notification Policies](https://grafana.com/docs/grafana/latest/alerting/fundamentals/notifications/notification-policies/) - Policy evaluation and ordering
- [MySQL JSON Search Functions](https://dev.mysql.com/doc/refman/8.4/en/json-search-functions.html) - Official MySQL JSON querying documentation

### Secondary (MEDIUM confidence)
- [Rootly Alert Routing](https://docs.rootly.com/alerts/alert-routing) - First match wins implementation (2026)
- [Datadog Monitor Notification Rules](https://www.datadoghq.com/blog/monitor-notification-rules/) - Tag-based routing best practices
- [Optimizing JSON Queries in MySQL](https://medium.com/chat2db/optimizing-json-queries-with-advanced-indexing-in-mysql-8-0-392f2fdfd842) - Generated columns and functional indexes
- [Building Scalable Notifications Database Design](https://medium.com/@aboud-khalaf/building-scalable-notifications-a-journey-to-the-perfect-database-design-part-1-a7818edad0ba) - Database schema patterns (January 2026)
- [Grafana Labels and Annotations](https://grafana.com/docs/grafana/latest/alerting/fundamentals/alert-rules/annotation-label/) - Label matching semantics

### Tertiary (LOW confidence)
- [ServiceNow Alert Suppression](https://www.servicenow.com/community/itom-blog/alert-suppression-during-maintenance-windows-and-change/ba-p/2273469) - Maintenance window patterns
- [Squadcast Alert Routing](https://support.squadcast.com/services/alert-routing) - Routing rules implementation

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All libraries already in project, well-documented
- Architecture: HIGH - Industry patterns from PagerDuty, Grafana, established practices
- Database schema: HIGH - Based on existing project patterns (Phase 1-3)
- Policy matching: MEDIUM - Application-level filtering not verified at scale
- Escalation timing: HIGH - BullMQ delayed jobs well-documented, proven pattern
- Suppression windows: HIGH - Simple time-range check, standard across platforms

**Research date:** 2026-01-29
**Valid until:** 2026-03-29 (60 days - stable domain, established patterns)
