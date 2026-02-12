---
phase: quick-34
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - prisma.config.ts
  - prisma/schema.prisma
  - prisma/auth.prisma
  - prisma/alerts.prisma
  - prisma/notifications.prisma
  - prisma/schedules.prisma
  - prisma/teams.prisma
  - prisma/enums.prisma
autonomous: true

must_haves:
  truths:
    - "Prisma schema is split into logical domain files under prisma/"
    - "Better Auth models are isolated in their own file"
    - "NEAR IRM models are grouped by domain"
    - "All generators, datasource, and config remain functional"
    - "No database migration is produced (schema is identical)"
  artifacts:
    - path: "prisma/schema.prisma"
      provides: "Generators, datasource, migration notes"
      contains: "datasource db"
    - path: "prisma/auth.prisma"
      provides: "Better Auth models (Account, Session, User, Verification, Organization, Member, Invitation, Subscription)"
      contains: "model User"
    - path: "prisma/alerts.prisma"
      provides: "Alert domain models (Alert, AlertAuditLog, AlertDelivery, AlertEscalation, AcknowledgmentToken, Integration, SuppressionWindow)"
      contains: "model Alert"
    - path: "prisma/notifications.prisma"
      provides: "Notification domain models (NotificationDelivery, NotificationPolicy, NotificationTarget, PolicyEscalationStep, UserNotificationPreference, WhatsappVerificationCode)"
      contains: "model NotificationPolicy"
    - path: "prisma/schedules.prisma"
      provides: "Schedule domain models (Schedule, ScheduleLayer, ScheduleLayerTeam, ScheduleOverride)"
      contains: "model Schedule"
    - path: "prisma/teams.prisma"
      provides: "Team domain models (Team, TeamAuditLog, TeamMember)"
      contains: "model Team"
    - path: "prisma/enums.prisma"
      provides: "All enum definitions"
      contains: "enum AlertSeverity"
  key_links:
    - from: "prisma.config.ts"
      to: "prisma/"
      via: "schema directory path"
      pattern: "schema.*prisma/"
---

<objective>
Split the monolithic `prisma/schema.prisma` into multiple domain-organized `.prisma` files using Prisma's multi-file schema support.

Purpose: Improve schema maintainability by separating Better Auth models from NEAR IRM domain models, making it clear which models are auth-managed vs application-managed.
Output: 7 `.prisma` files in `prisma/` directory, updated `prisma.config.ts`.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@prisma.config.ts
@prisma/schema.prisma
</context>

<tasks>

<task type="auto">
  <name>Task 1: Update prisma.config.ts and create multi-file schema</name>
  <files>
    prisma.config.ts
    prisma/schema.prisma
    prisma/auth.prisma
    prisma/alerts.prisma
    prisma/notifications.prisma
    prisma/schedules.prisma
    prisma/teams.prisma
    prisma/enums.prisma
  </files>
  <action>
1. Update `prisma.config.ts`: change `schema: "prisma/schema.prisma"` to `schema: "prisma/"` so Prisma discovers all `.prisma` files in the directory.

2. Rewrite `prisma/schema.prisma` to ONLY contain:
   - The three `generator` blocks (client, json, zod) -- unchanged
   - The `datasource db` block -- unchanged
   - The migration notes comment block (lines 18-25)
   - Nothing else (no models, no enums)

3. Create `prisma/auth.prisma` with Better Auth models:
   - Account
   - Session
   - User (keep ALL relation fields to NEAR IRM models -- cross-file references work automatically)
   - Verification
   - Organization (keep ALL relation fields to NEAR IRM models)
   - Member
   - Invitation
   - Subscription
   Add a header comment: `// Better Auth models -- managed by Better Auth plugins`
   Add a second comment: `// User and Organization have relation fields to NEAR IRM models (cross-file references work in multi-file schemas)`

4. Create `prisma/alerts.prisma` with alert domain models:
   - Alert
   - AlertAuditLog
   - AlertDelivery
   - AlertEscalation
   - AcknowledgmentToken
   - Integration
   - SuppressionWindow
   Add header comment: `// Alert domain models`

5. Create `prisma/notifications.prisma` with notification domain models:
   - NotificationDelivery
   - NotificationPolicy
   - NotificationTarget
   - PolicyEscalationStep
   - UserNotificationPreference
   - WhatsappVerificationCode
   Add header comment: `// Notification domain models`

6. Create `prisma/schedules.prisma` with schedule domain models:
   - Schedule
   - ScheduleLayer
   - ScheduleLayerTeam
   - ScheduleOverride
   Add header comment: `// Schedule domain models`

7. Create `prisma/teams.prisma` with team domain models:
   - Team
   - TeamAuditLog
   - TeamMember
   Add header comment: `// Team domain models`

8. Create `prisma/enums.prisma` with ALL enum definitions:
   - AlertSeverity, AlertState, IntegrationType, NotificationTargetType, EscalationTargetType, NotificationTier, EscalationStatus, ReAckBehavior, NotificationChannel, RotationType, OverrideStatus, DeliveryStatus, AlertDeliveryStatus
   Add header comment: `// Shared enums`

CRITICAL: Every model and enum must be copied EXACTLY as-is from the original schema. Do not change any field, attribute, index, map, or relation. The split must be purely structural with zero semantic changes. After creating all files, the original schema content should be fully represented across all new files with no duplication and no omissions.
  </action>
  <verify>
Run `pnpm db:generate` -- must succeed with no errors (Prisma client + Zod schemas regenerated).
Run `pnpm typecheck` -- must pass (all generated types still valid).
Run `npx prisma migrate diff --from-schema-datasource prisma/ --to-schema-datamodel prisma/ --exit-code` -- exit code 0 means no drift (schema matches database exactly, no migration needed).
  </verify>
  <done>
- `prisma.config.ts` points to `prisma/` directory
- `prisma/schema.prisma` contains only generators, datasource, and migration notes
- 6 new `.prisma` files exist with all models and enums distributed by domain
- `pnpm db:generate` succeeds
- `pnpm typecheck` passes
- No migration drift detected (schema is semantically identical)
  </done>
</task>

</tasks>

<verification>
- Count of models across all `.prisma` files equals 28 (the original count)
- Count of enums across all `.prisma` files equals 13 (the original count)
- No model or enum appears in more than one file
- `prisma/schema.prisma` contains zero `model` or `enum` blocks
- Generated Prisma client and Zod schemas are identical to before the split
</verification>

<success_criteria>
- Schema split into 7 files by domain with clear separation of Better Auth vs NEAR IRM models
- All Prisma tooling works: generate, typecheck, no migration drift
- Zero functional changes to the application
</success_criteria>

<output>
After completion, create `.planning/quick/34-split-prisma-schema-into-multi-file-setu/34-01-SUMMARY.md`
</output>
