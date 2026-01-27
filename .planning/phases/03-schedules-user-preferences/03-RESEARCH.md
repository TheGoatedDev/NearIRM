# Phase 3: Schedules & User Preferences - Research

**Researched:** 2026-01-27
**Domain:** On-call scheduling, notification channel preferences, WhatsApp Business API
**Confidence:** MEDIUM

## Summary

Phase 3 implements two interconnected features: on-call schedules with weekly team rotations and user notification channel preferences. Research reveals that on-call scheduling is a well-established domain with clear patterns around weekly rotations, shift swaps, and schedule resolution. WhatsApp Business API underwent significant changes in 2025-2026, with the Cloud API becoming the standard approach and voice calling capabilities now available globally.

The standard approach for weekly rotations involves storing schedule configurations with rotation layers, computing current on-call team using timezone-aware resolution algorithms, and handling special cases like shift swaps and overrides separately. User preferences typically use a property-bag pattern with channel-priority mappings based on notification severity tiers.

**Primary recommendation:** Use WhatsApp Cloud API (@great-detail/whatsapp SDK), store schedules as rotation layers with UTC timestamps, compute current on-call team at notification time (not pre-compute), and store user preferences as JSON with channel priority per severity level.

## Standard Stack

The established libraries/tools for this domain:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @great-detail/whatsapp | 8.x | WhatsApp Cloud API client | Most actively maintained Node.js SDK (updated for v23 API), TypeScript support, ESM-only |
| BullMQ | 5.67+ | Job scheduling for rotation resolution | Already in project, supports cron patterns and job schedulers |
| date-fns-tz | Latest | Timezone handling | Lightweight, tree-shakeable, better TypeScript support than moment-timezone |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| cron-parser | Latest | Parse cron expressions | For validating rotation patterns (BullMQ uses this internally) |
| rrule | Latest | Recurring event rules | If implementing complex schedules beyond weekly (deferred to v2) |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| @great-detail/whatsapp | Official WhatsApp SDK | Official SDK is archived (June 2023), no longer maintained |
| date-fns-tz | moment-timezone | Moment.js is in maintenance mode, much larger bundle size |
| BullMQ | node-cron | BullMQ already in project, better for distributed systems with Redis |

**Installation:**
```bash
pnpm add @great-detail/whatsapp date-fns-tz
# BullMQ already installed (v5.67.0)
```

**Note:** WhatsApp On-Premises API is deprecated as of 2025. Only Cloud API is available for new deployments.

## Architecture Patterns

### Recommended Database Schema Structure

```sql
-- Schedules table: one per rotation configuration
schedules
├── id (varchar, cuid2)
├── organization_id (varchar, FK)
├── name (varchar)
├── timezone (varchar, IANA format: "America/New_York")
├── description (text)
├── is_active (boolean)
├── created_at (datetime UTC)
└── updated_at (datetime UTC)

-- Schedule layers: define rotation rules
schedule_layers
├── id (varchar, cuid2)
├── schedule_id (varchar, FK)
├── name (varchar)
├── rotation_type (enum: "weekly")
├── rotation_start_date (datetime UTC) -- First rotation starts here
├── rotation_length_seconds (int) -- 604800 for weekly (7 days)
├── handoff_time (time) -- Local time in schedule timezone (e.g., "09:00:00")
├── created_at (datetime UTC)
└── updated_at (datetime UTC)

-- Layer team assignments: which teams are in rotation
schedule_layer_teams
├── id (varchar, cuid2)
├── layer_id (varchar, FK)
├── team_id (varchar, FK)
├── order_index (int) -- Position in rotation (0, 1, 2...)
└── created_at (datetime UTC)

-- Shift swaps: temporary overrides
schedule_overrides
├── id (varchar, cuid2)
├── schedule_id (varchar, FK)
├── original_team_id (varchar, FK)
├── replacement_team_id (varchar, FK)
├── start_time (datetime UTC)
├── end_time (datetime UTC)
├── reason (text)
├── requested_by (varchar, FK user)
├── approved_by (varchar, FK user)
├── created_at (datetime UTC)
└── status (enum: "pending", "approved", "rejected")

-- User notification preferences
user_notification_preferences
├── id (varchar, cuid2)
├── user_id (varchar, FK)
├── organization_id (varchar, FK)
├── standard_channel (enum: "push") -- For standard notifications
├── important_channel (enum: "whatsapp_message") -- For important
├── critical_channel (enum: "whatsapp_call") -- For critical
├── whatsapp_phone_number (varchar) -- E.164 format: "+1234567890"
├── whatsapp_verified (boolean)
├── created_at (datetime UTC)
└── updated_at (datetime UTC)
```

**Key design decisions:**
- Store all datetimes in UTC (MySQL DATETIME type)
- Store schedule timezone separately as IANA string
- Store handoff_time as local time (convert to UTC at runtime)
- One-to-many relationship: schedule → layers → teams
- Overrides are time-bound replacements (not mutations)

### Pattern 1: Schedule Resolution Algorithm

**What:** Compute "who is on-call right now" from schedule configuration

**When to use:** Every time a notification needs routing

**Example:**
```typescript
// Source: Based on incident.io blog and PagerDuty API patterns
interface ScheduleResolution {
  scheduleId: string;
  currentTeamId: string;
  rotationIndex: number;
  shiftStartTime: Date;
  shiftEndTime: Date;
  nextHandoffTime: Date;
}

async function resolveCurrentOnCall(
  scheduleId: string,
  atTime: Date = new Date()
): Promise<ScheduleResolution> {
  const schedule = await db.query.schedules.findFirst({
    where: eq(schedules.id, scheduleId),
    with: {
      layers: {
        with: {
          teams: {
            orderBy: asc(scheduleLayerTeams.orderIndex),
          },
        },
      },
    },
  });

  // 1. Convert atTime to schedule timezone
  const scheduleTime = utcToZonedTime(atTime, schedule.timezone);

  // 2. Find active layer (v1: only one layer)
  const layer = schedule.layers[0];

  // 3. Calculate rotation cycles since rotation_start_date
  const rotationStartUTC = parseISO(layer.rotationStartDate);
  const elapsedSeconds = differenceInSeconds(atTime, rotationStartUTC);
  const cyclesPassed = Math.floor(
    elapsedSeconds / layer.rotationLengthSeconds
  );
  const currentRotationIndex = cyclesPassed % layer.teams.length;

  // 4. Find shift boundaries
  const currentCycleStart = addSeconds(
    rotationStartUTC,
    cyclesPassed * layer.rotationLengthSeconds
  );
  const currentCycleEnd = addSeconds(
    currentCycleStart,
    layer.rotationLengthSeconds
  );

  // 5. Apply overrides
  const override = await findActiveOverride(
    scheduleId,
    layer.teams[currentRotationIndex].teamId,
    atTime
  );

  return {
    scheduleId: schedule.id,
    currentTeamId: override?.replacementTeamId ??
      layer.teams[currentRotationIndex].teamId,
    rotationIndex: currentRotationIndex,
    shiftStartTime: currentCycleStart,
    shiftEndTime: currentCycleEnd,
    nextHandoffTime: currentCycleEnd,
  };
}
```

**Critical timezone handling:**
- Always store in UTC
- Convert to schedule timezone only for display/handoff calculation
- Use date-fns-tz `utcToZonedTime` and `zonedTimeToUtc`
- Never rely on system timezone in server code

### Pattern 2: Shift Swap Implementation

**What:** One-click shift swap with approval workflow

**When to use:** User requests to swap their on-call shift

**Example:**
```typescript
// Source: Based on Grafana OnCall shift swap patterns
interface ShiftSwapRequest {
  scheduleId: string;
  originalTeamId: string;
  replacementTeamId: string;
  startTime: Date;
  endTime: Date;
  reason?: string;
  requestedBy: string;
}

async function createShiftSwap(request: ShiftSwapRequest) {
  // 1. Validate teams are in schedule
  const teamsInSchedule = await getScheduleTeams(request.scheduleId);
  if (!teamsInSchedule.includes(request.replacementTeamId)) {
    throw new Error("Replacement team not in schedule rotation");
  }

  // 2. Check for conflicts
  const existingOverride = await db.query.scheduleOverrides.findFirst({
    where: and(
      eq(scheduleOverrides.scheduleId, request.scheduleId),
      // Time ranges overlap
      or(
        between(scheduleOverrides.startTime, request.startTime, request.endTime),
        between(scheduleOverrides.endTime, request.startTime, request.endTime)
      ),
      eq(scheduleOverrides.status, "approved")
    ),
  });

  if (existingOverride) {
    throw new Error("Conflict with existing override");
  }

  // 3. Create override with auto-approval for team-to-team swaps
  const override = await db.insert(scheduleOverrides).values({
    id: createId(),
    scheduleId: request.scheduleId,
    originalTeamId: request.originalTeamId,
    replacementTeamId: request.replacementTeamId,
    startTime: request.startTime,
    endTime: request.endTime,
    reason: request.reason,
    requestedBy: request.requestedBy,
    approvedBy: request.requestedBy, // Auto-approve
    status: "approved",
    createdAt: new Date(),
  });

  // 4. Invalidate schedule resolution cache
  await redis.del(`schedule:${request.scheduleId}:resolution`);

  return override;
}
```

**Key considerations:**
- Overrides don't modify schedule, they layer on top
- Auto-approve for same-rotation team swaps
- Check for overlapping overrides
- Invalidate caches after approval

### Pattern 3: User Notification Preference Resolution

**What:** Determine which channel to use based on severity

**When to use:** Before sending notification

**Example:**
```typescript
// Source: Based on PagerDuty dynamic notifications and Opsgenie priority patterns
type NotificationChannel = "push" | "whatsapp_message" | "whatsapp_call";
type NotificationSeverity = "standard" | "important" | "critical";

interface UserPreference {
  userId: string;
  standardChannel: NotificationChannel;
  importantChannel: NotificationChannel;
  criticalChannel: NotificationChannel;
  whatsappPhoneNumber?: string;
  whatsappVerified: boolean;
}

async function resolveNotificationChannel(
  userId: string,
  severity: NotificationSeverity
): Promise<{ channel: NotificationChannel; destination: string }> {
  const pref = await db.query.userNotificationPreferences.findFirst({
    where: eq(userNotificationPreferences.userId, userId),
  });

  // Default fallback: push for all
  const defaults: Record<NotificationSeverity, NotificationChannel> = {
    standard: "push",
    important: "push",
    critical: "push",
  };

  if (!pref) {
    return { channel: defaults[severity], destination: userId }; // Push to user
  }

  const channelMap: Record<NotificationSeverity, NotificationChannel> = {
    standard: pref.standardChannel ?? defaults.standard,
    important: pref.importantChannel ?? defaults.important,
    critical: pref.criticalChannel ?? defaults.critical,
  };

  const channel = channelMap[severity];

  // Validate WhatsApp availability
  if (
    (channel === "whatsapp_message" || channel === "whatsapp_call") &&
    (!pref.whatsappPhoneNumber || !pref.whatsappVerified)
  ) {
    // Fallback to push if WhatsApp not configured
    return { channel: "push", destination: userId };
  }

  const destination =
    channel === "push" ? userId : pref.whatsappPhoneNumber!;

  return { channel, destination };
}
```

**Best practices:**
- Always have fallback to push notifications
- Verify WhatsApp phone number before using
- Store phone numbers in E.164 format (+country_code + number)
- Don't fail notification if preference missing

### Pattern 4: WhatsApp Message Sending

**What:** Send WhatsApp messages via Cloud API

**When to use:** Important notifications

**Example:**
```typescript
// Source: @great-detail/whatsapp SDK documentation
import Client from "@great-detail/whatsapp";

const whatsapp = new Client({
  request: {
    headers: {
      Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
    },
  },
});

async function sendWhatsAppMessage(
  to: string, // E.164 format: "+1234567890"
  message: string
): Promise<{ messageId: string }> {
  try {
    const response = await whatsapp.message.createMessage({
      phoneNumberID: process.env.WHATSAPP_PHONE_NUMBER_ID!,
      to: to.replace(/\D/g, ""), // Remove non-digits
      type: "text",
      text: {
        body: message,
      },
    });

    return { messageId: response.messages[0].id };
  } catch (error) {
    // Log error but don't fail alert notification
    console.error("WhatsApp send failed:", error);
    throw error; // Let caller handle fallback
  }
}

// For template messages (pre-approved by Meta)
async function sendTemplateMessage(
  to: string,
  templateName: string,
  parameters: string[]
) {
  return await whatsapp.message.createMessage({
    phoneNumberID: process.env.WHATSAPP_PHONE_NUMBER_ID!,
    to: to.replace(/\D/g, ""),
    type: "template",
    template: {
      name: templateName,
      language: { code: "en" },
      components: [
        {
          type: "body",
          parameters: parameters.map((value) => ({
            type: "text",
            text: value,
          })),
        },
      ],
    },
  });
}
```

**Configuration required:**
```bash
# .env
WHATSAPP_ACCESS_TOKEN=EAAxxxxx # From Meta App Dashboard
WHATSAPP_PHONE_NUMBER_ID=123456789 # From WhatsApp > Getting Started
WHATSAPP_BUSINESS_ACCOUNT_ID=987654321
WHATSAPP_CLOUD_API_VERSION=v23.0 # Current as of 2026-01
```

### Anti-Patterns to Avoid

- **Don't pre-compute schedules:** Computing "who's on call" in advance breaks with DST changes and overrides. Always compute at notification time.
- **Don't store local times in database:** Store UTC timestamps, convert to local timezone only for display using schedule's timezone.
- **Don't use TIMESTAMP type in MySQL:** TIMESTAMP has 2038 limit and auto-converts timezones. Use DATETIME and handle timezone conversion in application.
- **Don't hard-code timezone offsets:** Use IANA timezone names ("America/New_York") not offsets (UTC-5), offsets change with DST.
- **Don't block notification on WhatsApp failure:** Always have fallback channel if WhatsApp fails (use push notification).

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Recurring job scheduling | Custom cron parser | BullMQ Job Scheduler | Distributed, persistent, handles missed jobs, already in project |
| Timezone conversion | Manual offset calculation | date-fns-tz | Handles DST rules, IANA timezone database, edge cases |
| WhatsApp API client | Raw HTTP requests | @great-detail/whatsapp SDK | Type-safe, handles auth, rate limits, retries |
| Phone number validation | Regex | google-libphonenumber | International formats, country codes, formatting |
| Schedule conflict detection | Manual date range checks | date-fns interval overlap | Edge cases (midnight, DST, year boundaries) |

**Key insight:** On-call scheduling has many edge cases (DST transitions, leap seconds, timezone rule changes, midnight boundaries). Use battle-tested libraries for time/date operations and phone number handling.

## Common Pitfalls

### Pitfall 1: DST Transitions Breaking Schedules

**What goes wrong:** Handoff times calculated in UTC become wrong when DST transitions happen. A rotation that should hand off at 9:00 AM local time hands off at 8:00 AM or 10:00 AM after DST.

**Why it happens:** Storing handoff time as UTC offset instead of local time, or not accounting for DST when converting between timezones.

**How to avoid:**
- Store handoff time as local time (e.g., "09:00:00")
- Store schedule timezone as IANA string (e.g., "America/New_York")
- Convert to UTC at runtime using date-fns-tz: `zonedTimeToUtc(date, timezone)`
- IANA database knows DST rules for each timezone

**Warning signs:**
- User reports "rotation happened at wrong time" near DST transition
- Tests pass locally but fail in CI (CI runs in UTC)
- Hardcoded offsets like "UTC-5" or "+00:00" in code

**Example:**
```typescript
// WRONG: Storing handoff as UTC
const handoffUTC = new Date("2026-03-08T14:00:00Z"); // 9am EST
// After DST on March 8, this becomes 10am EDT (wrong!)

// RIGHT: Store local time, convert at runtime
const handoffLocal = "09:00:00"; // Local time in schedule timezone
const scheduleTimezone = "America/New_York";

// At runtime, get current date in schedule timezone
const now = new Date();
const zonedNow = utcToZonedTime(now, scheduleTimezone);
const handoffToday = parse(
  `${format(zonedNow, "yyyy-MM-dd")} ${handoffLocal}`,
  "yyyy-MM-dd HH:mm:ss",
  zonedNow
);
const handoffUTC = zonedTimeToUtc(handoffToday, scheduleTimezone);
// Correctly becomes 2pm UTC in winter, 1pm UTC in summer
```

### Pitfall 2: WhatsApp 24-Hour Window Violations

**What goes wrong:** WhatsApp Cloud API only allows free-form messages within 24 hours of user-initiated conversation. Outside this window, you must use pre-approved templates. Sending free-form messages fails with API error.

**Why it happens:** Not tracking last user interaction timestamp, or not having templates approved by Meta.

**How to avoid:**
- **Solution 1 (Recommended for v1):** Only use template messages for all notifications
- Get templates approved by Meta before launch
- Templates for: alert fired, alert acknowledged, shift swap, schedule change
- **Solution 2 (Future):** Track 24-hour window per user
- Store last interaction timestamp
- Fall back to templates outside window

**Warning signs:**
- WhatsApp API returns error code 131026 (message undeliverable)
- Error message: "This message is sent outside of allowed window"
- Works in testing (where you recently messaged the bot) but fails in production

**Example template approval:**
```
Template Name: alert_notification
Category: UTILITY
Language: English
Body:
🚨 Alert: {{1}}
Severity: {{2}}
Source: {{3}}
Time: {{4}}
Details: {{5}}

[Acknowledge] [View Alert]
```

### Pitfall 3: Race Conditions in Shift Swaps

**What goes wrong:** Two users request swaps for overlapping time periods. Both requests appear valid when checked, both get approved, schedule has conflicting overrides.

**Why it happens:** No database-level uniqueness constraint or transaction locking on time range overlaps.

**How to avoid:**
- Use database transactions for override creation
- Check for overlaps within transaction before insert
- Add compound index on (schedule_id, start_time, end_time, status)
- Consider pessimistic locking on schedule row during override creation

**Warning signs:**
- Users report "multiple teams on call at same time"
- Override list shows overlapping approved overrides
- Race condition errors in logs during concurrent swap requests

**Example:**
```typescript
// WRONG: Check then insert (race condition)
const existing = await findOverlaps(scheduleId, startTime, endTime);
if (existing.length > 0) throw new Error("Conflict");
await insertOverride(override); // Another request might insert between these

// RIGHT: Use transaction
await db.transaction(async (tx) => {
  // Lock schedule row
  const schedule = await tx.query.schedules.findFirst({
    where: eq(schedules.id, scheduleId),
    // Pessimistic lock (MySQL: FOR UPDATE)
  }).for(sql`UPDATE`);

  // Check within transaction
  const existing = await tx.query.scheduleOverrides.findMany({
    where: and(
      eq(scheduleOverrides.scheduleId, scheduleId),
      eq(scheduleOverrides.status, "approved"),
      // Check overlap
    ),
  });

  if (existing.length > 0) throw new Error("Conflict");

  // Insert within same transaction
  await tx.insert(scheduleOverrides).values(override);
});
```

### Pitfall 4: Not Validating WhatsApp Phone Numbers

**What goes wrong:** User enters invalid phone number format (missing country code, wrong format). WhatsApp API rejects messages, notifications fail silently.

**Why it happens:** Accepting any string as phone number without validation or formatting.

**How to avoid:**
- Use google-libphonenumber library for validation
- Store in E.164 format: `+[country code][number]` (e.g., "+12025551234")
- Validate before saving preferences
- Show formatted preview to user ("(202) 555-1234")
- Send verification code before marking as verified

**Warning signs:**
- WhatsApp API returns error code 131026 or 131047 (invalid recipient)
- Phone numbers stored inconsistently (with/without +, with spaces/dashes)
- International numbers failing while US numbers work

**Example:**
```typescript
import { parsePhoneNumber } from "libphonenumber-js";

function validateAndFormatPhone(input: string): {
  valid: boolean;
  e164?: string;
  formatted?: string;
} {
  try {
    const phone = parsePhoneNumber(input, "US"); // Default country
    if (!phone.isValid()) {
      return { valid: false };
    }

    return {
      valid: true,
      e164: phone.format("E.164"), // "+12025551234"
      formatted: phone.formatInternational(), // "+1 202 555 1234"
    };
  } catch (error) {
    return { valid: false };
  }
}

// Before saving preference
const result = validateAndFormatPhone(userInput);
if (!result.valid) {
  throw new Error("Invalid phone number");
}

// Save E.164 format
await db.insert(userNotificationPreferences).values({
  whatsappPhoneNumber: result.e164, // "+12025551234"
  whatsappVerified: false, // Require verification
});
```

### Pitfall 5: Timezone Confusion in Tests

**What goes wrong:** Tests pass locally but fail in CI/CD running in UTC. Schedule resolution returns wrong team. Date comparisons off by hours.

**Why it happens:** Tests rely on system timezone (developer's local timezone). CI runs in UTC. Test fixtures use ambiguous time formats.

**How to avoid:**
- Always use UTC in test fixtures
- Explicitly set timezone in test setup: `process.env.TZ = "UTC"`
- Use ISO 8601 with Z suffix in fixtures: `"2026-03-15T14:00:00Z"`
- Test DST transitions explicitly with different schedule timezones
- Mock `new Date()` to control "current time" in tests

**Warning signs:**
- Tests pass on macOS/Windows but fail on Linux CI
- Tests fail at different times of day
- Tests fail only during certain months (DST active)

**Example:**
```typescript
// WRONG: Ambiguous time in test
const schedule = createSchedule({
  rotationStartDate: "2026-03-15 09:00:00", // What timezone?
});

// RIGHT: Explicit UTC
import { setSystemTime, resetSystemTime } from "./test-utils";

beforeEach(() => {
  process.env.TZ = "UTC";
  // Mock current time to fixed UTC time
  setSystemTime(new Date("2026-03-15T14:00:00Z"));
});

afterEach(() => {
  resetSystemTime();
});

const schedule = createSchedule({
  rotationStartDate: "2026-03-15T14:00:00Z", // Explicit UTC
  timezone: "America/New_York", // Schedule timezone
});

// Test DST transition
it("handles DST transition correctly", () => {
  // Before DST (EST = UTC-5)
  setSystemTime(new Date("2026-03-08T13:00:00Z")); // 8am EST
  expect(resolveOnCall(schedule)).toBe("Team A");

  // After DST (EDT = UTC-4)
  setSystemTime(new Date("2026-03-09T13:00:00Z")); // 9am EDT
  expect(resolveOnCall(schedule)).toBe("Team B"); // Should have rotated
});
```

## Code Examples

Verified patterns from research and official sources:

### Schedule Resolution with Override Support

```typescript
// Source: Based on incident.io building on-call patterns and PagerDuty API
import { db } from "~/server/db";
import { schedules, scheduleLayers, scheduleLayerTeams, scheduleOverrides } from "~/server/db/schema";
import { utcToZonedTime, zonedTimeToUtc } from "date-fns-tz";
import { addSeconds, differenceInSeconds, parseISO } from "date-fns";
import { eq, and, lte, gte, asc } from "drizzle-orm";

export async function getCurrentOnCallTeam(
  scheduleId: string,
  atTime: Date = new Date()
): Promise<string> {
  // 1. Fetch schedule with layers and teams
  const schedule = await db.query.schedules.findFirst({
    where: eq(schedules.id, scheduleId),
    with: {
      layers: {
        with: {
          teams: {
            orderBy: asc(scheduleLayerTeams.orderIndex),
          },
        },
      },
    },
  });

  if (!schedule || !schedule.isActive) {
    throw new Error("Schedule not found or inactive");
  }

  const layer = schedule.layers[0]; // v1: single layer only

  // 2. Calculate current rotation position
  const rotationStartUTC = parseISO(layer.rotationStartDate);
  const elapsedSeconds = differenceInSeconds(atTime, rotationStartUTC);
  const cyclesPassed = Math.floor(
    elapsedSeconds / layer.rotationLengthSeconds
  );
  const currentRotationIndex = cyclesPassed % layer.teams.length;
  const baseTeamId = layer.teams[currentRotationIndex].teamId;

  // 3. Check for active overrides
  const override = await db.query.scheduleOverrides.findFirst({
    where: and(
      eq(scheduleOverrides.scheduleId, scheduleId),
      eq(scheduleOverrides.originalTeamId, baseTeamId),
      lte(scheduleOverrides.startTime, atTime),
      gte(scheduleOverrides.endTime, atTime),
      eq(scheduleOverrides.status, "approved")
    ),
  });

  return override?.replacementTeamId ?? baseTeamId;
}
```

### WhatsApp Cloud API Integration

```typescript
// Source: @great-detail/whatsapp SDK v8.x documentation
import Client from "@great-detail/whatsapp";

const whatsappClient = new Client({
  request: {
    headers: {
      Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
    },
  },
  // Optional: specify API version (defaults to v23.0)
  graphVersion: "v23.0",
});

export async function sendWhatsAppAlert(
  phoneNumber: string,
  alertData: {
    title: string;
    severity: string;
    source: string;
    timestamp: string;
    details: string;
  }
): Promise<string> {
  // Using template message (must be pre-approved by Meta)
  const response = await whatsappClient.message.createMessage({
    phoneNumberID: process.env.WHATSAPP_PHONE_NUMBER_ID!,
    to: phoneNumber.replace(/^\+/, ""), // Remove + prefix
    type: "template",
    template: {
      name: "alert_notification", // Pre-approved template name
      language: { code: "en" },
      components: [
        {
          type: "body",
          parameters: [
            { type: "text", text: alertData.title },
            { type: "text", text: alertData.severity },
            { type: "text", text: alertData.source },
            { type: "text", text: alertData.timestamp },
            { type: "text", text: alertData.details },
          ],
        },
      ],
    },
  });

  return response.messages[0].id;
}

// For WhatsApp calls (when available)
export async function initiateWhatsAppCall(
  phoneNumber: string,
  alertTitle: string
): Promise<void> {
  // Note: WhatsApp Calling API requires permission request first
  // This is a placeholder - actual implementation depends on
  // WhatsApp Business Calling API docs (released 2025)

  // According to research: businesses must request permission
  // via WhatsApp to enable outbound call, then initiate call
  // within 72 hours of permission grant

  throw new Error(
    "WhatsApp Calling API not fully documented - requires partner integration"
  );
}
```

### BullMQ Job for Schedule Resolution Cache

```typescript
// Source: BullMQ Job Scheduler documentation
import { Queue, Worker } from "bullmq";
import { connection } from "~/server/redis";

const scheduleResolutionQueue = new Queue("schedule-resolution", {
  connection,
});

// Schedule job to update on-call cache every 15 minutes
await scheduleResolutionQueue.upsertJobScheduler(
  "update-oncall-cache",
  {
    // Cron pattern: every 15 minutes
    pattern: "*/15 * * * *",
  },
  {
    name: "resolve-schedules",
    data: {},
    opts: {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 5000,
      },
    },
  }
);

// Worker to process schedule resolution
const scheduleWorker = new Worker(
  "schedule-resolution",
  async (job) => {
    if (job.name === "resolve-schedules") {
      const now = new Date();

      // Get all active schedules
      const activeSchedules = await db.query.schedules.findMany({
        where: eq(schedules.isActive, true),
      });

      // Resolve current on-call team for each
      for (const schedule of activeSchedules) {
        const teamId = await getCurrentOnCallTeam(schedule.id, now);

        // Cache result in Redis (15 min TTL)
        await redis.setex(
          `schedule:${schedule.id}:current-team`,
          900, // 15 minutes
          teamId
        );
      }
    }
  },
  { connection }
);
```

### User Preference Validation

```typescript
// Source: Based on notification preference patterns from research
import { parsePhoneNumber } from "libphonenumber-js";

interface NotificationPreferenceInput {
  standardChannel: "push";
  importantChannel: "push" | "whatsapp_message";
  criticalChannel: "push" | "whatsapp_message" | "whatsapp_call";
  whatsappPhoneNumber?: string;
}

export function validatePreferences(
  input: NotificationPreferenceInput
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // If WhatsApp channels selected, phone number required
  const needsWhatsApp =
    input.importantChannel !== "push" || input.criticalChannel !== "push";

  if (needsWhatsApp && !input.whatsappPhoneNumber) {
    errors.push("WhatsApp phone number required for WhatsApp channels");
  }

  // Validate phone number format
  if (input.whatsappPhoneNumber) {
    try {
      const phone = parsePhoneNumber(input.whatsappPhoneNumber, "US");
      if (!phone.isValid()) {
        errors.push("Invalid phone number format");
      }
      // Check if mobile (WhatsApp requires mobile)
      if (phone.getType() !== "MOBILE") {
        errors.push("WhatsApp requires a mobile phone number");
      }
    } catch (error) {
      errors.push("Unable to parse phone number");
    }
  }

  // Severity escalation (optional but recommended)
  const channelPriority = { push: 0, whatsapp_message: 1, whatsapp_call: 2 };
  if (
    channelPriority[input.standardChannel] >
    channelPriority[input.importantChannel]
  ) {
    errors.push(
      "Standard notifications should not use higher priority channel than important"
    );
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| WhatsApp On-Premises API | WhatsApp Cloud API | 2025 | On-Premises deprecated, Cloud API is only option for new deployments |
| BullMQ Repeatable Jobs | BullMQ Job Schedulers | v5.16.0 (2024) | Job Schedulers more flexible, better for complex scheduling patterns |
| moment-timezone | date-fns-tz | 2020+ | Moment.js in maintenance mode, date-fns tree-shakeable and smaller |
| Manual cron parsing | cron-parser library | Standard | BullMQ uses cron-parser internally, battle-tested |
| SMS/Twilio for calls | WhatsApp Business Calling API | 2025 | WhatsApp now supports voice calls globally, better international reach |

**Deprecated/outdated:**
- **WhatsApp On-Premises API**: No longer available for new number onboarding (2025). Use Cloud API exclusively.
- **Official WhatsApp Node.js SDK**: Repository archived June 2023. Use @great-detail/whatsapp instead.
- **MySQL TIMESTAMP for future dates**: 2038 limit. Use DATETIME for schedules extending beyond 2038.
- **Storing UTC offset strings**: Doesn't account for DST. Use IANA timezone names with date-fns-tz.

## Open Questions

Things that couldn't be fully resolved:

1. **WhatsApp Business Calling API Implementation**
   - What we know: Feature released globally in 2025, requires permission request before outbound call, 72-hour window to call after permission
   - What's unclear: Exact API endpoint and request format not documented in public sources, may require Business Solution Provider (BSP) partnership
   - Recommendation: Start with template messages for v1, investigate calling API with Meta partner or official docs before Phase 3 implementation. Consider deferring calls to v1.1 if API access requires additional approvals.

2. **WhatsApp Message Rate Limits**
   - What we know: Cloud API supports up to 500 messages per second (send + receive combined), tier-based quality rating affects limits
   - What's unclear: How quality rating affects limits for new accounts, whether alerting use case has special considerations
   - Recommendation: Start with conservative rate limiting (10 messages/second), monitor quality rating, implement exponential backoff and queuing in BullMQ

3. **Multi-Layer Schedule Support**
   - What we know: PagerDuty/Opsgenie support multiple layers per schedule (primary/secondary/tertiary), incident.io uses simple single-layer
   - What's unclear: Whether to implement multi-layer in v1 or defer to v2
   - Recommendation: v1 implements single layer only (simpler, covers 80% use case), design schema to support multi-layer in v2

4. **Schedule Resolution Cache Strategy**
   - What we know: Computing on-call resolution every notification is expensive but always accurate, caching improves performance but can be stale
   - What's unclear: Optimal cache duration (5min? 15min? 60min?) and invalidation strategy
   - Recommendation: Cache with 15-minute TTL, invalidate on override/schedule changes, compute fresh on cache miss

## Sources

### Primary (HIGH confidence)
- [WhatsApp Cloud API Documentation](https://www.postman.com/meta/whatsapp-business-platform/documentation/wlk6lh4/whatsapp-cloud-api) - Official WhatsApp Cloud API reference
- [@great-detail/whatsapp npm package](https://www.npmjs.com/package/@great-detail/whatsapp) - Most actively maintained Node.js SDK
- [WhatsApp-JS-SDK GitHub](https://github.com/great-detail/WhatsApp-JS-SDK) - SDK source and documentation
- [BullMQ Repeatable Jobs Documentation](https://docs.bullmq.io/guide/jobs/repeatable) - Official cron pattern support
- [BullMQ Job Schedulers Documentation](https://docs.bullmq.io/guide/job-schedulers) - New scheduler API
- [MySQL Datetime vs Timestamp - PlanetScale](https://planetscale.com/blog/datetimes-vs-timestamps-in-mysql) - Authoritative MySQL timezone guidance
- [Building On-call: Time, Timezones, and Scheduling - incident.io](https://incident.io/hubs/building-on-call/time-time-zones-and-scheduling) - Production implementation insights

### Secondary (MEDIUM confidence)
- [WhatsApp Business Calling API Blog](https://business.whatsapp.com/blog/whatsapp-business-calling-api) - Official calling feature announcement
- [WhatsApp Business API Guide 2026](https://respond.io/blog/whatsapp-business-api) - Comprehensive integration guide
- [WhatsApp Cloud API vs On-Premises - Clickatell](https://www.clickatell.com/help-center/whatsapp/general-whatsapp/difference-whatsapp-cloud-hosted-api-and-on-premises/) - Cloud vs on-prem comparison
- [PagerDuty Schedule API Reference](https://developer.pagerduty.com/api-reference/3f03afb2c84a4-get-a-schedule) - Schedule structure examples
- [Grafana OnCall Shift Swaps](https://grafana.com/docs/oncall/latest/manage/on-call-schedules/shift-swaps/) - Shift swap implementation patterns
- [PagerDuty Schedule Examples](https://support.pagerduty.com/main/docs/schedule-examples) - Rotation pattern examples
- [On-Call Schedule Best Practices 2026 - incident.io](https://incident.io/blog/2026-buyers-guide-top-on-call-scheduling-tools-every-team-needs) - Industry best practices
- [MySQL Timezone Best Practices - Vertabelo](https://vertabelo.com/blog/the-proper-way-to-handle-multiple-time-zones-in-mysql/) - UTC storage patterns
- [Storing Dates in MySQL - Accreditly](https://accreditly.io/articles/storing-dates-and-times-in-mysql-best-practices-and-pitfalls) - Common pitfalls
- [PagerDuty Dynamic Notifications](https://support.pagerduty.com/main/docs/dynamic-notifications) - Severity to urgency mapping
- [Opsgenie Alert Priority](https://support.atlassian.com/opsgenie/docs/update-alert-priority-level/) - P1-P5 severity levels
- [Datadog On-Call Rotations Blog](https://www.datadoghq.com/blog/on-call-rotations/) - Team size and rotation recommendations
- [On-Call Schedules Guide 2026 - Everhour](https://everhour.com/blog/oncall-schedules/) - Rotation patterns and burnout prevention
- [Open Source On-Call Alternatives - Medium](https://medium.com/devopsenthusiasm/open-source-alternative-pagerduty-opsgenie-for-managing-oncalls-and-alerts-22be0eb74693) - LinkedIn OnCall, Iris, OpenDuty references

### Tertiary (LOW confidence)
- [WhatsApp Business Calling API 2026 - 2Factor](https://2factor.in/v3/lp/whatsapp-voice-calling-api.php) - Third-party calling guide
- [Job Scheduling with BullMQ - Better Stack](https://betterstack.com/community/guides/scaling-nodejs/bullmq-scheduled-tasks/) - Implementation tutorial
- [Notification Preferences Database - Oracle](https://docs.oracle.com/en/database/oracle/apex/22.1/htmdb/managing-notification-preferences.html) - Generic preference patterns
- [Time Zone Protocols - Holloway Remote Work](https://www.holloway.com/g/remote-work/sections/time-zone-protocols) - Timezone best practices
- [DST and Scheduling - Timefold](https://docs.timefold.ai/employee-shift-scheduling/latest/user-guide/time-zones-and-dst) - DST edge cases

## Metadata

**Confidence breakdown:**
- Standard stack: MEDIUM - @great-detail/whatsapp is actively maintained and well-documented, but WhatsApp Calling API lacks comprehensive public docs (requires investigation)
- Architecture: MEDIUM - Database schema follows established patterns from PagerDuty/Opsgenie APIs, but some optimization decisions (caching, multi-layer) require validation in practice
- Pitfalls: HIGH - DST issues, 24-hour window, race conditions are well-documented production problems with clear solutions
- WhatsApp Integration: LOW - Calling API released 2025 but implementation details sparse, may require Meta BSP partnership

**Research date:** 2026-01-27
**Valid until:** 2026-02-27 (30 days - stable domain, but WhatsApp API evolving)

**Validation needed:**
1. Confirm WhatsApp Business Calling API access requirements (BSP partnership?)
2. Test WhatsApp template message approval process timeline
3. Verify BullMQ Job Scheduler performance with many schedules (100+)
4. Validate date-fns-tz DST transition handling in production scenario
5. Test WhatsApp API rate limits under alert storm conditions
