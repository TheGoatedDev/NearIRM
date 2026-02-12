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
  - prisma/app.prisma
autonomous: true

must_haves:
  truths:
    - "Prisma schema is split into two model files: auth.prisma and app.prisma"
    - "Better Auth models are isolated in auth.prisma"
    - "NEAR IRM models and all enums are in app.prisma"
    - "All generators, datasource, and config remain functional"
    - "No database migration is produced (schema is identical)"
  artifacts:
    - path: "prisma/schema.prisma"
      provides: "Generators, datasource, migration notes"
      contains: "datasource db"
    - path: "prisma/auth.prisma"
      provides: "Better Auth models (Account, Session, User, Verification, Organization, Member, Invitation, Subscription)"
      contains: "model User"
    - path: "prisma/app.prisma"
      provides: "All NEAR IRM models and all enums"
      contains: "model Alert"
  key_links:
    - from: "prisma.config.ts"
      to: "prisma/"
      via: "schema directory path"
      pattern: "schema.*prisma/"
---

<objective>
Split the monolithic `prisma/schema.prisma` into two model files using Prisma's multi-file schema support: one for Better Auth models, one for NEAR IRM models + enums.

Purpose: Improve schema maintainability by separating Better Auth models from NEAR IRM domain models, making it clear which models are auth-managed vs application-managed.
Output: 2 new `.prisma` files in `prisma/` directory (auth.prisma, app.prisma), trimmed schema.prisma, updated `prisma.config.ts`.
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
  <name>Task 1: Update prisma.config.ts and split schema into two model files</name>
  <files>
    prisma.config.ts
    prisma/schema.prisma
    prisma/auth.prisma
    prisma/app.prisma
  </files>
  <action>
1. Update `prisma.config.ts`: change `schema: "prisma/schema.prisma"` to `schema: "prisma/"` so Prisma discovers all `.prisma` files in the directory.

2. Rewrite `prisma/schema.prisma` to ONLY contain:
   - The three `generator` blocks (client, json, zod) -- unchanged
   - The `datasource db` block -- unchanged
   - The migration notes comment block (lines 18-25)
   - Nothing else (no models, no enums)

3. Create `prisma/auth.prisma` with ALL Better Auth models:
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

4. Create `prisma/app.prisma` with ALL NEAR IRM models AND all enums:
   Models:
   - AcknowledgmentToken
   - Alert
   - AlertAuditLog
   - AlertDelivery
   - AlertEscalation
   - Integration
   - NotificationDelivery
   - NotificationPolicy
   - NotificationTarget
   - PolicyEscalationStep
   - Schedule
   - ScheduleLayer
   - ScheduleLayerTeam
   - ScheduleOverride
   - SuppressionWindow
   - Team
   - TeamAuditLog
   - TeamMember
   - UserNotificationPreference
   - WhatsappVerificationCode

   Enums (all 13):
   - AlertSeverity, AlertState, IntegrationType, NotificationTargetType, EscalationTargetType, NotificationTier, EscalationStatus, ReAckBehavior, NotificationChannel, RotationType, OverrideStatus, DeliveryStatus, AlertDeliveryStatus

   Add a header comment: `// NEAR IRM application models and enums`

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
- `prisma/auth.prisma` contains 8 Better Auth models
- `prisma/app.prisma` contains 20 NEAR IRM models and 13 enums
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
- Schema split into 2 model files: auth.prisma (Better Auth) and app.prisma (NEAR IRM + enums)
- All Prisma tooling works: generate, typecheck, no migration drift
- Zero functional changes to the application
</success_criteria>

<output>
After completion, create `.planning/quick/34-split-prisma-schema-into-multi-file-setu/34-01-SUMMARY.md`
</output>
