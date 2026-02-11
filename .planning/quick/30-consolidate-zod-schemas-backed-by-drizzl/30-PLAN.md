---
phase: quick-30
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - package.json
  - pnpm-lock.yaml
  - src/lib/schemas/enums.ts
  - src/lib/schemas/alerts.ts
  - src/lib/schemas/policies.ts
  - src/lib/schemas/targets.ts
  - src/lib/schemas/teams.ts
  - src/lib/schemas/schedules.ts
  - src/lib/schemas/preferences.ts
  - src/lib/schemas/integrations.ts
  - src/lib/schemas/index.ts
  - src/server/db/schema/alerts.ts
  - src/server/db/schema/policies.ts
  - src/server/db/schema/notifications.ts
  - src/server/db/schema/integrations.ts
  - src/server/db/schema/preferences.ts
  - src/server/db/schema/schedules.ts
autonomous: true
must_haves:
  truths:
    - "All enum values are defined once in src/lib/schemas/enums.ts and used everywhere"
    - "All Drizzle schema mysqlEnum calls use spread of shared constants, not inline arrays"
    - "All domain Zod schemas exist in src/lib/schemas/ and are importable from barrel index"
    - "targetConfigSchema is a discriminated union covering all 5 types (email, webpush, slack, webhook, discord)"
  artifacts:
    - path: "src/lib/schemas/enums.ts"
      provides: "Shared enum constants (as const tuples + inferred types) for 15 enum groups"
    - path: "src/lib/schemas/alerts.ts"
      provides: "alertSeveritySchema, alertStateSchema"
    - path: "src/lib/schemas/policies.ts"
      provides: "labelMatcherSchema, matchingRulesSchema, escalationStepSchema + LabelMatcher, MatchingRules, EscalationStep types"
    - path: "src/lib/schemas/targets.ts"
      provides: "targetConfigSchema (discriminated union), individual config schemas, TargetConfigValue type"
    - path: "src/lib/schemas/teams.ts"
      provides: "teamNameSchema, teamRoleSchema"
    - path: "src/lib/schemas/schedules.ts"
      provides: "timezoneSchema, handoffTimeSchema, teamIdsSchema"
    - path: "src/lib/schemas/preferences.ts"
      provides: "channelSchema, severityTierSchema, phoneNumberSchema"
    - path: "src/lib/schemas/integrations.ts"
      provides: "integrationTypeSchema, severityMappingSchema, dedupWindowHoursSchema"
    - path: "src/lib/schemas/index.ts"
      provides: "Barrel re-export of all domain schemas and enums"
  key_links:
    - from: "src/lib/schemas/*.ts"
      to: "src/lib/schemas/enums.ts"
      via: "import enum constants"
      pattern: "from.*@/lib/schemas/enums"
    - from: "src/server/db/schema/*.ts"
      to: "src/lib/schemas/enums.ts"
      via: "spread into mysqlEnum"
      pattern: "\\.\\.\\.(ALERT_SEVERITIES|ALERT_STATES|INTEGRATION_TYPES|NOTIFICATION_TARGET_TYPES)"
---

<objective>
Create the shared schema foundation: install drizzle-zod, define all shared enum constants, update Drizzle schema files to use them, and create all domain Zod schemas with barrel index.

Purpose: Establish the single source of truth for all validation schemas and enum values that Plans 02 and 03 depend on.
Output: 10 new files in src/lib/schemas/, 6 modified Drizzle schema files, drizzle-zod installed.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/server/db/schema/alerts.ts
@src/server/db/schema/policies.ts
@src/server/db/schema/notifications.ts
@src/server/db/schema/integrations.ts
@src/server/db/schema/preferences.ts
@src/server/db/schema/schedules.ts
@src/lib/validation/contact.ts
@src/server/api/routers/target.ts
@src/server/api/routers/policies.ts
@src/server/api/routers/schedules.ts
@src/server/api/routers/preferences.ts
@src/server/api/routers/teams.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Install drizzle-zod and create shared enums + update Drizzle schemas</name>
  <files>
    package.json
    src/lib/schemas/enums.ts
    src/server/db/schema/alerts.ts
    src/server/db/schema/policies.ts
    src/server/db/schema/notifications.ts
    src/server/db/schema/integrations.ts
    src/server/db/schema/preferences.ts
    src/server/db/schema/schedules.ts
  </files>
  <action>
1. Run `pnpm add drizzle-zod` to install drizzle-zod.

2. Create `src/lib/schemas/enums.ts` with `as const` tuples and inferred union types for ALL of these:

```typescript
// Alert domain
export const ALERT_SEVERITIES = ["critical", "high", "medium", "low", "info"] as const;
export type AlertSeverity = (typeof ALERT_SEVERITIES)[number];

export const ALERT_STATES = ["firing", "acknowledged", "resolved"] as const;
export type AlertState = (typeof ALERT_STATES)[number];

// Integration domain
export const INTEGRATION_TYPES = ["grafana", "generic", "signoz"] as const;
export type IntegrationType = (typeof INTEGRATION_TYPES)[number];

// Notification target types
export const NOTIFICATION_TARGET_TYPES = ["email", "webpush", "slack", "webhook", "discord"] as const;
export type NotificationTargetType = (typeof NOTIFICATION_TARGET_TYPES)[number];

// Policy domain
export const ESCALATION_TARGET_TYPES = ["team", "schedule", "user", "target"] as const;
export type EscalationTargetType = (typeof ESCALATION_TARGET_TYPES)[number];

export const NOTIFICATION_TIERS = ["standard", "important", "critical"] as const;
export type NotificationTier = (typeof NOTIFICATION_TIERS)[number];

export const ESCALATION_STATUSES = ["active", "acknowledged", "exhausted", "suppressed"] as const;
export type EscalationStatus = (typeof ESCALATION_STATUSES)[number];

export const RE_ACK_BEHAVIORS = ["clear_on_fire", "keep_acknowledged"] as const;
export type ReAckBehavior = (typeof RE_ACK_BEHAVIORS)[number];

export const LABEL_MATCHER_OPERATORS = ["equals", "exists"] as const;
export type LabelMatcherOperator = (typeof LABEL_MATCHER_OPERATORS)[number];

// Notification channels (user preferences)
export const NOTIFICATION_CHANNELS = ["push", "whatsapp_message", "whatsapp_call"] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

// Schedule domain
export const ROTATION_TYPES = ["weekly"] as const;
export type RotationType = (typeof ROTATION_TYPES)[number];

export const OVERRIDE_STATUSES = ["pending", "approved", "rejected"] as const;
export type OverrideStatus = (typeof OVERRIDE_STATUSES)[number];

// Delivery statuses
export const DELIVERY_STATUSES = ["pending", "sending", "sent", "delivered", "read", "failed"] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const ALERT_DELIVERY_STATUSES = ["pending", "sent", "failed"] as const;
export type AlertDeliveryStatus = (typeof ALERT_DELIVERY_STATUSES)[number];

// Team roles
export const TEAM_ROLES = ["member", "admin"] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];
```

3. Update each Drizzle schema file to import from `@/lib/schemas/enums` and spread shared constants into mysqlEnum calls. Replace inline string arrays with `[...CONSTANT]`.

**`src/server/db/schema/alerts.ts`**:
- Add: `import { ALERT_SEVERITIES, ALERT_STATES } from "@/lib/schemas/enums";`
- Change: `mysqlEnum("alert_severity", ["critical", ...])` -> `mysqlEnum("alert_severity", [...ALERT_SEVERITIES])`
- Change: `mysqlEnum("alert_state", ["firing", ...])` -> `mysqlEnum("alert_state", [...ALERT_STATES])`

**`src/server/db/schema/policies.ts`**:
- Add: `import { ESCALATION_STATUSES, ESCALATION_TARGET_TYPES, NOTIFICATION_TIERS, RE_ACK_BEHAVIORS } from "@/lib/schemas/enums";`
- Change: `mysqlEnum("escalation_target_type", [...])` -> `mysqlEnum("escalation_target_type", [...ESCALATION_TARGET_TYPES])`
- Change: `mysqlEnum("notification_tier", [...])` -> `mysqlEnum("notification_tier", [...NOTIFICATION_TIERS])`
- Change: `mysqlEnum("escalation_status", [...])` -> `mysqlEnum("escalation_status", [...ESCALATION_STATUSES])`
- Change: `const reAckBehaviorEnum = mysqlEnum("re_ack_behavior", [...])` -> `const reAckBehaviorEnum = mysqlEnum("re_ack_behavior", [...RE_ACK_BEHAVIORS])`

**`src/server/db/schema/notifications.ts`**:
- Add: `import { ALERT_DELIVERY_STATUSES, DELIVERY_STATUSES, NOTIFICATION_TARGET_TYPES } from "@/lib/schemas/enums";`
- Change the `type` column in `notificationTargets`: `mysqlEnum("type", [...])` -> `mysqlEnum("type", [...NOTIFICATION_TARGET_TYPES])`
- Change the `status` column in `alertDeliveries`: `mysqlEnum("status", [...])` -> `mysqlEnum("status", [...ALERT_DELIVERY_STATUSES])`
- Change the `status` column in `notificationDeliveries`: `mysqlEnum("delivery_status", [...])` -> `mysqlEnum("delivery_status", [...DELIVERY_STATUSES])`

**`src/server/db/schema/integrations.ts`**:
- Add: `import { INTEGRATION_TYPES } from "@/lib/schemas/enums";`
- Change: `mysqlEnum("integration_type", [...])` -> `mysqlEnum("integration_type", [...INTEGRATION_TYPES])`

**`src/server/db/schema/preferences.ts`**:
- Add: `import { NOTIFICATION_CHANNELS } from "@/lib/schemas/enums";`
- Replace ALL THREE inline `mysqlEnum("..._channel", ["push", "whatsapp_message", "whatsapp_call"])` with `mysqlEnum("..._channel", [...NOTIFICATION_CHANNELS])` (for `standard_channel`, `important_channel`, `critical_channel`).
- Also replace the standalone `export const notificationChannel = mysqlEnum(...)` with the shared constant.

**`src/server/db/schema/schedules.ts`**:
- Add: `import { OVERRIDE_STATUSES, ROTATION_TYPES } from "@/lib/schemas/enums";`
- Change: `mysqlEnum("rotation_type", ["weekly"])` -> `mysqlEnum("rotation_type", [...ROTATION_TYPES])`
- Change: `mysqlEnum("override_status", [...])` -> `mysqlEnum("override_status", [...OVERRIDE_STATUSES])`

IMPORTANT: Do NOT modify `src/server/db/schema/better-auth.ts` — it is auto-generated.
IMPORTANT: Keep all existing column definitions, relations, table structures, and indexes identical. Only change the enum value sources.
  </action>
  <verify>
Run `pnpm typecheck && pnpm check` — must pass with zero errors. Drizzle schema files must still produce identical SQL (no migration needed since values are the same).
  </verify>
  <done>drizzle-zod installed. enums.ts has 15 exported constants with inferred types. All 6 Drizzle schema files use spread of shared constants instead of inline arrays. TypeScript compiles clean.</done>
</task>

<task type="auto">
  <name>Task 2: Create all domain Zod schemas and barrel index</name>
  <files>
    src/lib/schemas/alerts.ts
    src/lib/schemas/policies.ts
    src/lib/schemas/targets.ts
    src/lib/schemas/teams.ts
    src/lib/schemas/schedules.ts
    src/lib/schemas/preferences.ts
    src/lib/schemas/integrations.ts
    src/lib/schemas/index.ts
  </files>
  <action>
Create 8 new files in `src/lib/schemas/`. Each file imports only from `@/lib/schemas/enums` (no imports from `src/server/`). Follow the existing pattern in `src/lib/validation/contact.ts` (Zod schema + inferred type export).

**`src/lib/schemas/alerts.ts`**:
```typescript
import { z } from "zod";
import { ALERT_SEVERITIES, ALERT_STATES } from "@/lib/schemas/enums";

export const alertSeveritySchema = z.enum(ALERT_SEVERITIES);
export const alertStateSchema = z.enum(ALERT_STATES);
```

**`src/lib/schemas/policies.ts`**:
```typescript
import { z } from "zod";
import {
  ALERT_SEVERITIES,
  ESCALATION_TARGET_TYPES,
  LABEL_MATCHER_OPERATORS,
  NOTIFICATION_TIERS,
} from "@/lib/schemas/enums";

export const labelMatcherSchema = z.object({
  key: z.string().min(1),
  value: z.string(), // "*" for key-exists
  operator: z.enum(LABEL_MATCHER_OPERATORS),
});

export const matchingRulesSchema = z.object({
  severity: z.array(z.enum(ALERT_SEVERITIES)).optional(),
  sources: z.array(z.string()).optional(),
  labels: z.array(labelMatcherSchema).optional(),
});

export const escalationStepSchema = z.object({
  targetType: z.enum(ESCALATION_TARGET_TYPES),
  targetTeamId: z.string().optional(),
  targetScheduleId: z.string().optional(),
  targetUserId: z.string().optional(),
  targetNotificationTargetId: z.string().optional(),
  timeoutMinutes: z.number().int().min(1).max(1440),
  notificationTier: z.enum(NOTIFICATION_TIERS).default("standard"),
});

export type LabelMatcher = z.infer<typeof labelMatcherSchema>;
export type MatchingRules = z.infer<typeof matchingRulesSchema>;
export type EscalationStep = z.infer<typeof escalationStepSchema>;
```

**`src/lib/schemas/targets.ts`**:
Consolidated discriminated union covering ALL 5 types (including discord — fixes bug in delivery.ts which is missing it). Also export individual config schemas for use in Phase 6 unsafe cast replacements.

```typescript
import { z } from "zod";

export const emailConfigSchema = z.object({
  email: z.string().email(),
});

export const webpushConfigSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

export const slackConfigSchema = z.object({
  webhookUrl: z.string().url(),
});

export const webhookConfigSchema = z.object({
  url: z.string().url(),
});

export const discordConfigSchema = z.object({
  webhookUrl: z.string().url(),
});

export const targetConfigSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("email"), config: emailConfigSchema }),
  z.object({ type: z.literal("webpush"), config: webpushConfigSchema }),
  z.object({ type: z.literal("slack"), config: slackConfigSchema }),
  z.object({ type: z.literal("webhook"), config: webhookConfigSchema }),
  z.object({ type: z.literal("discord"), config: discordConfigSchema }),
]);

export type TargetConfigValue = z.infer<typeof targetConfigSchema>;
```

**`src/lib/schemas/teams.ts`**:
```typescript
import { z } from "zod";
import { TEAM_ROLES } from "@/lib/schemas/enums";

export const teamNameSchema = z.string().min(3).max(100);
export const teamRoleSchema = z.enum(TEAM_ROLES);
```

**`src/lib/schemas/schedules.ts`**:
```typescript
import { z } from "zod";

export const timezoneSchema = z.string().refine(
  (tz) => {
    try {
      const supportedTimezones = Intl.supportedValuesOf("timeZone");
      return supportedTimezones.includes(tz);
    } catch {
      return false;
    }
  },
  { message: "Invalid IANA timezone" },
);

export const handoffTimeSchema = z
  .string()
  .regex(
    /^([01]?\d|2[0-3]):([0-5]\d):([0-5]\d)$/,
    "Handoff time must be in HH:MM:SS format",
  );

export const teamIdsSchema = z
  .array(z.string().min(1))
  .min(1, "At least one team is required")
  .max(10, "Maximum 10 teams allowed in rotation");
```

**`src/lib/schemas/preferences.ts`**:
```typescript
import { z } from "zod";
import { NOTIFICATION_CHANNELS, NOTIFICATION_TIERS } from "@/lib/schemas/enums";

export const channelSchema = z.enum(NOTIFICATION_CHANNELS);
export const severityTierSchema = z.enum(NOTIFICATION_TIERS);
export const phoneNumberSchema = z
  .string()
  .regex(/^\+[1-9]\d{1,14}$/, "Phone number must be in E.164 format")
  .optional();
```

**`src/lib/schemas/integrations.ts`**:
```typescript
import { z } from "zod";
import { INTEGRATION_TYPES } from "@/lib/schemas/enums";

export const integrationTypeSchema = z.enum(INTEGRATION_TYPES);
export const severityMappingSchema = z.record(z.string(), z.string());
export const dedupWindowHoursSchema = z.number().int().min(1).max(168);
```

**`src/lib/schemas/index.ts`** — barrel re-export:
```typescript
export * from "./enums";
export * from "./alerts";
export * from "./policies";
export * from "./targets";
export * from "./teams";
export * from "./schedules";
export * from "./preferences";
export * from "./integrations";
```

IMPORTANT: The `nameSchema` (min 3, max 100 string) appears in 3 client components (create-schedule-dialog, suppression-window-dialog, policy-form). Do NOT create a shared nameSchema — it is too generic and has different error messages in each component. Leave those inline in Plan 02.
  </action>
  <verify>
Run `pnpm typecheck && pnpm check` — must pass with zero errors. All 8 schema files must be importable via `@/lib/schemas` barrel.
  </verify>
  <done>8 domain schema files created in src/lib/schemas/. Barrel index exports all schemas and types. All schemas compile clean. targetConfigSchema covers all 5 types. LabelMatcher, MatchingRules, EscalationStep types are Zod-inferred.</done>
</task>

</tasks>

<verification>
Run `pnpm typecheck && pnpm check && pnpm test` — all must pass. The schema files should be importable from `@/lib/schemas`. No Drizzle migrations should be generated (enum values unchanged).
</verification>

<success_criteria>
- drizzle-zod installed in package.json
- src/lib/schemas/enums.ts exports 15 const tuples with inferred types
- 6 Drizzle schema files use spread of shared constants (no more inline string arrays in mysqlEnum)
- 8 domain Zod schema files exist with correct exports
- Barrel index re-exports everything
- `pnpm typecheck && pnpm check && pnpm test` passes
</success_criteria>

<output>
After completion, create `.planning/quick/30-consolidate-zod-schemas-backed-by-drizzl/30-01-SUMMARY.md`
</output>
