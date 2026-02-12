---
phase: 31-fix-docker-deployment-copy-prisma-config
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - Dockerfile
autonomous: true

must_haves:
  truths:
    - "prisma migrate deploy runs successfully in Docker runner stage"
    - "Dockerfile copies prisma.config.ts to runner stage"
  artifacts:
    - path: "Dockerfile"
      provides: "Updated runner stage with prisma.config.ts copy"
      contains: "COPY --from=builder --chown=nextjs:nodejs /app/prisma.config.ts ./prisma.config.ts"
  key_links:
    - from: "Dockerfile runner stage"
      to: "prisma.config.ts"
      via: "COPY instruction"
      pattern: "COPY.*prisma\\.config\\.ts"
---

<objective>
Fix Docker deployment failure by ensuring prisma.config.ts is copied to the runner stage.

**Purpose:** Prisma 7 requires prisma.config.ts for datasource.url when running `prisma migrate deploy` in Docker. The current Dockerfile copies the prisma/ directory but not the root-level prisma.config.ts file, causing migrations to fail at container startup.

**Output:** Updated Dockerfile with prisma.config.ts copy instruction in runner stage.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/STATE.md

**Current Behavior:**
The Dockerfile runner stage (lines 39-72) copies:
- `.next/standalone` output
- `package.json`
- `prisma/` directory
- `node_modules`

But does NOT copy `prisma.config.ts` from the project root.

**Error:**
```
Error: The datasource.url property is required in your Prisma config file when using prisma migrate deploy.
```

**Root Cause:**
Prisma 7 uses driver adapters. The `prisma/schema.prisma` has no `url` in the datasource block:
```prisma
datasource db {
  provider = "mysql"
}
```

Instead, `prisma.config.ts` at the project root provides the datasource URL via defineConfig():
```ts
export default defineConfig({
  datasource: { url: process.env["DATABASE_URL"] }
});
```

When `prisma migrate deploy` runs in the container, it can't find `prisma.config.ts` because it wasn't copied.

**Fix:**
Add the missing copy instruction to the runner stage, immediately after the existing prisma directory copy (line 61).
</context>

<tasks>

<task type="auto">
  <name>Add prisma.config.ts copy instruction to Dockerfile runner stage</name>
  <files>Dockerfile</files>
  <action>
Update the Dockerfile runner stage (Stage 4, starting at line 39) to copy `prisma.config.ts` from the builder stage.

**Location:** After line 61 (`COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma`)

**Add:**
```dockerfile
COPY --from=builder --chown=nextjs:nodejs /app/prisma.config.ts ./prisma.config.ts
```

**Why this location:**
- Grouped with other Prisma-related files (immediately after prisma/ directory)
- Before node_modules copy to maintain logical file grouping
- Uses same ownership pattern (nextjs:nodejs) as other copied files

**Verification approach:**
1. Dockerfile builds successfully (all 5 stages)
2. prisma.config.ts exists in runner stage working directory
3. No syntax errors in docker build output
  </action>
  <verify>
```bash
# Verify Dockerfile syntax
docker build --target runner -t near-irm-runner-test --progress=plain . 2>&1 | grep -E "(ERROR|WARN|prisma\.config)"

# Verify file exists in built image (if docker available)
docker run --rm near-irm-runner-test ls -la prisma.config.ts 2>&1
```
  </verify>
  <done>
- Dockerfile has `COPY --from=builder --chown=nextjs:nodejs /app/prisma.config.ts ./prisma.config.ts` at line 62
- Copy instruction follows the prisma/ directory copy (maintains file grouping)
- Uses consistent chown pattern with other runner stage copies
  </done>
</task>

</tasks>

<verification>
**File Check:**
- [ ] Dockerfile line 62 contains prisma.config.ts copy instruction
- [ ] Copy instruction uses --from=builder source
- [ ] Copy instruction uses --chown=nextjs:nodejs ownership
- [ ] Copy instruction copies to ./prisma.config.ts destination

**Build Validation:**
- [ ] `docker build --target runner .` completes without errors
- [ ] No warnings about missing files in build output
- [ ] prisma.config.ts accessible in runner stage filesystem
</verification>

<success_criteria>
**Measurable completion:**
1. Dockerfile contains the prisma.config.ts copy instruction in the runner stage
2. Docker build succeeds for runner target
3. File is placed at /app/prisma.config.ts in the runner container
4. Deployment no longer fails with "datasource.url property is required" error

**Observable behavior:**
- `docker build --target runner -t near-irm-test .` exits 0
- `docker run --rm near-irm-test ls prisma.config.ts` shows the file exists
</success_criteria>

<output>
After completion, create `.planning/quick/31-fix-docker-deployment-copy-prisma-config/31-SUMMARY.md`
</output>
