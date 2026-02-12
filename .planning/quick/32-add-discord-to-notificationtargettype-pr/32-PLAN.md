---
phase: quick-32
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - prisma/schema.prisma
  - src/lib/schemas/generated/
autonomous: true
must_haves:
  truths:
    - "NotificationTargetType enum in Prisma schema includes discord"
    - "Prisma client and generated Zod schemas include discord as valid value"
    - "Migration applied to production database"
    - "App builds and typechecks successfully"
  artifacts:
    - path: "prisma/schema.prisma"
      provides: "Updated NotificationTargetType enum with discord"
      contains: "discord"
    - path: "prisma/migrations/*_add_discord_target_type/migration.sql"
      provides: "SQL migration adding discord to enum"
  key_links:
    - from: "prisma/schema.prisma"
      to: "src/lib/schemas/generated/"
      via: "pnpm db:generate"
      pattern: "discord"
---

<objective>
Add `discord` to the `NotificationTargetType` Prisma enum, generate a migration, apply it to production, and regenerate the Prisma client + Zod schemas.

Purpose: The app code already uses `discord` everywhere (senders, schemas, UI) but the Prisma schema was missing it from introspection during the Drizzle-to-Prisma migration. This causes a mismatch between the app's type system and the database.

Output: Updated Prisma schema, migration file, regenerated client/schemas, production database updated.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@prisma/schema.prisma
@src/lib/schemas/enums.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add discord to Prisma enum and create migration</name>
  <files>prisma/schema.prisma</files>
  <action>
Edit `prisma/schema.prisma` line 635-640 to add `discord` to the `NotificationTargetType` enum:

```prisma
enum NotificationTargetType {
  email
  webpush
  slack
  webhook
  discord
}
```

Then run `pnpm db:generate` to regenerate the Prisma client and Zod schemas.

Then create the migration: `pnpm prisma migrate dev --name add_discord_target_type`

This will generate a migration SQL file in `prisma/migrations/` that ALTERs the MySQL enum column to include `discord`.

Verify the generated migration SQL looks correct (should be an ALTER TABLE modifying the enum column).
  </action>
  <verify>
- `pnpm db:generate` completes without errors
- Migration file exists at `prisma/migrations/*_add_discord_target_type/migration.sql`
- `pnpm typecheck` passes
- `pnpm build` succeeds
  </verify>
  <done>Prisma schema updated, migration created, client regenerated, app builds cleanly.</done>
</task>

<task type="auto">
  <name>Task 2: Apply migration to production database</name>
  <files></files>
  <action>
Apply the migration to the production database:

```bash
DATABASE_URL="mysql://mysql:14nPA4CzgM3r1QgmsWm0n9eP7B51SAOfQSdahlCNixrxCsT5CNcVgUQwn97FlRGa@100.107.192.42:26543/default" pnpm db:migrate
```

This runs `prisma migrate deploy` which applies pending migrations to the production database.

After successful migration, verify by confirming the command exits 0 with no errors.
  </action>
  <verify>
- `pnpm db:migrate` exits with code 0
- Output shows the add_discord_target_type migration was applied
  </verify>
  <done>Production database updated with discord in NotificationTargetType enum.</done>
</task>

</tasks>

<verification>
1. `pnpm typecheck` passes - no type mismatches
2. `pnpm build` succeeds - app compiles
3. Production migration applied - discord is a valid enum value in the database
4. Generated Zod schemas include discord in NotificationTargetType
</verification>

<success_criteria>
- NotificationTargetType enum in Prisma schema includes all 5 values: email, webpush, slack, webhook, discord
- Migration file committed to git
- Production database updated
- App builds and typechecks cleanly
</success_criteria>

<output>
After completion, create `.planning/quick/32-add-discord-to-notificationtargettype-pr/32-SUMMARY.md`
</output>
