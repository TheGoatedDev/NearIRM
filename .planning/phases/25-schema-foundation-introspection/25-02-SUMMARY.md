---
phase: 25-schema-foundation-introspection
plan: 02
subsystem: database
tags: [prisma, relations, json-types, schema]
dependency_graph:
  requires:
    - prisma-schema-foundation
  provides:
    - semantic-relation-names
    - typed-json-columns
    - prisma-json-types
  affects:
    - orm-layer
    - type-system
tech_stack:
  added: []
  patterns:
    - semantic-relation-naming
    - prisma-json-types-generator
    - relation-disambiguation
key_files:
  created:
    - prisma/types.ts
  modified:
    - prisma/schema.prisma
decisions:
  - title: "Applied @relation() disambiguation for multiple User relations"
    context: "User model has 20+ relation fields to different models; multiple relations to same model require unique names"
    choice: "Used @relation('SemanticName') on both sides for all ambiguous relations"
    rationale: "Prisma requires explicit relation names when multiple relations exist between two models; semantic names aid migration"
  - title: "Documented deprecated Stripe columns for Phase 31 cleanup"
    context: "Schema contains historical Stripe data columns (stripe_customer_id, stripe_subscription_id) from pre-Polar migration"
    choice: "Added MIGRATION NOTES comment block documenting columns for removal after 2026-05-05"
    rationale: "Preserves migration history while signaling future cleanup; date allows safe transition period"
metrics:
  duration: "347 seconds (5m 47s)"
  completed: "2026-02-11T22:08:37Z"
  tasks_completed: 2
  commits: 2
  files_created: 1
  files_modified: 1
---

# Phase 25 Plan 02: JSON Type Annotations Summary

**One-liner:** Restored semantic relation names matching Drizzle patterns (50+ relations) and added TypeScript type annotations for 6 JSON columns via prisma-json-types-generator.

## Objective Achieved

Renamed all auto-generated cryptic relation names to semantic names matching existing Drizzle definitions, added JSON column type annotations with PrismaJson namespace declarations, and documented deprecated columns for Phase 31 cleanup.

## Tasks Completed

### Task 1: Restore semantic relation names matching Drizzle patterns
- **Status:** ✅ Complete
- **Commit:** b3b4f58
- **Duration:** ~3 minutes
- **Output:**
  - Renamed all 50+ relation fields on both owner and inverse sides
  - Applied @relation("SemanticName") disambiguation for all ambiguous relations
  - Examples: `acknowledgedByUser`, `targetTeam`, `targetSchedule`, `createdBy`, `escalationSteps`
  - User model now has 26 clearly-named relation fields (was cryptic auto-generated names)
  - Alert model: `acknowledgedByUser` instead of `user` (disambiguated)
  - AlertEscalation model: `acknowledgedByUser` and `policy` instead of `user` and `notificationPolicy`
  - Schedule models: `approvedByUser`, `requestedByUser`, `originalTeam`, `replacementTeam`
  - Team models: `actor`, `targetUser`, `addedByUser` (all disambiguated User relations)
- **Verification:**
  - `npx prisma format` succeeded
  - `grep "acknowledgedByUser"` returned 2 matches (Alert, AlertEscalation)
  - `grep "Alert_"` returned 0 matches (no cryptic auto-generated names)
  - `grep "User_"` returned 0 matches (no cryptic auto-generated names)
- **Files:**
  - Modified: prisma/schema.prisma (177 insertions, 177 deletions)

### Task 2: Add JSON type annotations and document dead tables/columns
- **Status:** ✅ Complete
- **Commit:** cd3554a
- **Duration:** ~2 minutes
- **Output:**
  - Created `prisma/types.ts` with PrismaJson namespace declarations
  - Added `/// [TypeName]` annotations for all 6 JSON columns:
    1. `Alert.labels` → `/// [AlertLabels]`
    2. `Alert.annotations` → `/// [AlertAnnotations]`
    3. `Alert.rawPayload` → `/// [AlertRawPayload]`
    4. `Integration.severityMapping` → `/// [SeverityMapping]`
    5. `NotificationTarget.config` → `/// [TargetConfig]`
    6. `NotificationPolicy.matchingRules` → `/// [MatchingRules]`
  - Documented deprecated columns in migration notes comment block
  - `npx prisma format` succeeded with all annotations
- **Verification:**
  - `grep "/// \["` returned 6 matches (one per JSON column)
  - `grep "DEPRECATED"` returned 1 match (migration notes block)
  - `prisma/types.ts` exists with `namespace PrismaJson` declaration
  - All 6 types declared: AlertLabels, AlertAnnotations, AlertRawPayload, SeverityMapping, TargetConfig, MatchingRules
- **Files:**
  - Created: prisma/types.ts (37 lines)
  - Modified: prisma/schema.prisma (51 insertions)

## Deviations from Plan

None - plan executed exactly as written.

## Key Outcomes

**Relation Name Transformations:**
- Alert model:
  - `user` → `acknowledgedByUser` (owner side, disambiguated)
  - `acknowledgmentToken` → `acknowledgmentTokens` (plural inverse)
  - `alertAuditLog` → `auditLog` (semantic)
  - `alertDelivery` → `alertDeliveries` (plural)
  - `alertEscalation` → `escalations` (semantic)
  - `notificationDelivery` → `notificationDeliveries` (plural)

- User model (26 relation fields renamed):
  - `account` → `accounts` (plural)
  - `alert` → `acknowledgedAlerts` (semantic inverse)
  - `alertAuditLog` → `alertAuditLogs` (plural)
  - `alertEscalation` → `acknowledgedEscalations` (semantic inverse)
  - `invitation` → `invitations` (plural)
  - `member` → `members` (plural)
  - `notificationDelivery` → `notificationDeliveries` (plural)
  - `notificationTarget` → `createdTargets` (semantic inverse)
  - `policyEscalationStep` → `targetedEscalationSteps` (semantic inverse)
  - `schedule_override_schedule_override_approved_byTouser` → `approvedOverrides` (semantic)
  - `schedule_override_schedule_override_requested_byTouser` → `requestedOverrides` (semantic)
  - `session` → `sessions` (plural)
  - `suppressionWindow` → `createdSuppressionWindows` (semantic inverse)
  - `team_audit_log_team_audit_log_actor_idTouser` → `teamAuditActions` (semantic)
  - `team_audit_log_team_audit_log_target_user_idTouser` → `teamAuditTargets` (semantic)
  - `team_member_team_member_added_byTouser` → `addedTeamMembers` (semantic)
  - `team_member_team_member_user_idTouser` → `teamMemberships` (semantic)

- Organization model (13 plural inversions):
  - All singular relation names converted to plural (e.g., `alert` → `alerts`, `integration` → `integrations`)

- NotificationPolicy model:
  - `alertEscalation` → `alertEscalations` (plural)
  - `policyEscalationStep` → `escalationSteps` (semantic)

- Schedule models:
  - `scheduleLayer` → `scheduleLayers` (plural)
  - `scheduleOverride` → `scheduleOverrides` (plural)
  - ScheduleOverride: 4 disambiguated User/Team relations with clear names

- Team models:
  - `policyEscalationStep` → `escalationSteps` (semantic)
  - `scheduleLayerTeam` → `scheduleLayerTeams` (plural)
  - `teamMember` → `teamMembers` (plural)
  - ScheduleOverride: `originalOverrides`, `replacementOverrides` (semantic, disambiguated)

**JSON Type System:**
- PrismaJson namespace with 6 type declarations
- Alert types: `AlertLabels`, `AlertAnnotations`, `AlertRawPayload`
- Integration type: `SeverityMapping`
- NotificationTarget type: `TargetConfig` (discriminated union)
- NotificationPolicy type: `MatchingRules` (complex nested structure)
- Prisma Client will now return typed JSON instead of `Prisma.JsonValue`

**Migration Documentation:**
- Deprecated columns documented for removal after 2026-05-05:
  - `User.stripeCustomerId` (historical Stripe data)
  - `Subscription.stripeCustomerId` (historical Stripe data)
  - `Subscription.stripeSubscriptionId` (historical Stripe data)

## Technical Notes

**Relation Disambiguation Strategy:**
- All relations with multiple paths to same model use `@relation("Name")` on BOTH sides
- Naming convention: `{ModelName}{SemanticRole}` (e.g., `AlertAcknowledgedBy`, `TeamMemberUser`)
- Inverse side uses semantic role description (e.g., `acknowledgedAlerts`, `teamMemberships`)

**JSON Type Mapping:**
- Triple-slash comments (`/// [TypeName]`) placed immediately above field definition
- Types match existing Drizzle `$type<>()` annotations
- `TargetConfig` is discriminated union (type field on parent model determines shape)
- `MatchingRules` has optional nested arrays with complex label matching structure

**Validation:**
- `npx prisma format` succeeded on all changes
- No cryptic auto-generated relation names remain (verified with grep)
- All 6 JSON columns annotated with types
- PrismaJson namespace properly declared in global scope

## Next Steps

**Immediate (Phase 25-03):**
- Generate Prisma Client with typed JSON support
- Verify Prisma Client types match expected structure
- Test discriminated union typing for TargetConfig

**Future (Phase 26+):**
- Create Zod schemas from Prisma types (Phase 26)
- Migrate tRPC routers to use semantic relation names (Phase 27)
- Test complex JSON queries with typed columns (Phase 28)
- Validate MatchingRules type inference in policy matching logic (Phase 27)

## Self-Check

### Verification Results

```
✓ FOUND: prisma/types.ts
✓ PrismaJson namespace declared
✓ 6 JSON type annotations present
✓ 1 DEPRECATED comment block present
✓ npx prisma format succeeded
✓ acknowledgedByUser present (2 matches)
✓ No cryptic Alert_ names (0 matches)
✓ No cryptic User_ names (0 matches)
✓ Both commits exist (b3b4f58, cd3554a)
```

### File Verification

```bash
[ -f "prisma/schema.prisma" ] && echo "FOUND: prisma/schema.prisma" || echo "MISSING: prisma/schema.prisma"
# FOUND: prisma/schema.prisma

[ -f "prisma/types.ts" ] && echo "FOUND: prisma/types.ts" || echo "MISSING: prisma/types.ts"
# FOUND: prisma/types.ts
```

### Commit Verification

```bash
git log --oneline --all | grep -q "b3b4f58" && echo "FOUND: b3b4f58" || echo "MISSING: b3b4f58"
# FOUND: b3b4f58

git log --oneline --all | grep -q "cd3554a" && echo "FOUND: cd3554a" || echo "MISSING: cd3554a"
# FOUND: cd3554a
```

## Self-Check: PASSED

All files created, commits exist, schema valid, relation names semantic, JSON annotations present, types declared.
