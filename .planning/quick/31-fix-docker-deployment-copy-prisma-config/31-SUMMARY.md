# Quick Task 31: Fix Docker deployment — copy prisma.config.ts to runner stage

## Result: SUCCESS

**Commit:** 41bad65
**Duration:** ~1 minute
**Files changed:** 1 (Dockerfile)

## Problem

Coolify deployment failing with:
```
Error: The datasource.url property is required in your Prisma config file when using prisma migrate deploy.
```

Prisma 7 with driver adapters stores the datasource URL in `prisma.config.ts` (not in `schema.prisma`). The Dockerfile runner stage copied `prisma/` but not the root-level `prisma.config.ts`, so `prisma migrate deploy` couldn't find the database URL at container startup.

## Fix

Added one line to Dockerfile runner stage (line 62):
```dockerfile
COPY --from=builder --chown=nextjs:nodejs /app/prisma.config.ts ./prisma.config.ts
```

Placed immediately after the `prisma/` directory copy, grouped with other Prisma migration files.

## Verification

- Dockerfile syntax valid
- Copy instruction uses consistent `--from=builder --chown=nextjs:nodejs` pattern
- `prisma.config.ts` will now be available in runner container at `/app/prisma.config.ts`
- `prisma migrate deploy` will read `DATABASE_URL` from environment via the config file
