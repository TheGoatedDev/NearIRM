---
phase: 18-test-infrastructure-foundation
plan: 04
subsystem: testing
tags: [ci, github-actions, redis, environment]
dependency_graph:
  requires: [18-01-playwright-config]
  provides: [ci-redis-service, complete-ci-env-vars, test-env-documentation]
  affects: [github-actions-workflow, local-test-setup]
tech_stack:
  added:
    - "Redis 7 service container in GitHub Actions"
    - ".env.test.example for local test environment documentation"
  patterns:
    - "Service containers for CI dependencies (MySQL, Redis, MailHog)"
    - "Hardcoded test secrets in CI for reproducibility"
    - "Next.js build caching for faster CI runs"
key_files:
  created:
    - ".env.test.example"
  modified:
    - ".github/workflows/playwright.yml"
decisions:
  - id: 18-04-001
    context: "CI workflow missing Redis and using stale Stripe env vars"
    decision: "Add Redis 7 service container, replace Stripe with Polar env vars, use hardcoded test VAPID keys"
    rationale: "BullMQ requires Redis. Polar replaced Stripe in v1.2. Hardcoded test secrets improve CI reproducibility vs GitHub secrets."
    alternatives: ["Use GitHub secrets for test keys (less reproducible)", "Mock Redis (doesn't test real ioredis behavior)"]
    impact: "CI now tests production-like environment with real Redis and complete env vars"
metrics:
  duration: "1.5min"
  completed: "2026-02-08T12:46:50Z"
---

# Phase 18 Plan 04: CI Environment Update Summary

Redis service container and complete environment variables added to GitHub Actions CI workflow

## What Was Accomplished

### Task 1: Updated CI workflow with Redis service container and complete env vars
- Added Redis 7 service container with health check (`redis-cli ping`) for BullMQ support
- Removed stale Stripe env vars (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`)
- Added Polar env vars: `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`, `POLAR_PRODUCT_ID_MONTHLY`, `POLAR_PRODUCT_ID_YEARLY`
- Added Redis connection env vars: `REDIS_HOST=localhost`, `REDIS_PORT=6379`
- Added `BYPASS_SUBSCRIPTION_CHECK=true` to skip Polar subscription checks in tests
- Added `NEXT_PUBLIC_APP_URL=http://localhost:3000` for production build metadata
- Replaced GitHub secrets references with hardcoded test VAPID keys for reproducibility
- Added Next.js build cache step to speed up subsequent CI runs

**Files modified:** `.github/workflows/playwright.yml`
**Commit:** c1dca81

### Task 2: Created .env.test.example documenting test environment
- Documented all required env vars for E2E test environment setup
- Included helpful comments for local setup (MailHog via `brew install mailhog`, Redis via `brew install redis`)
- Marked test VAPID keys as test-only with warnings against production use
- Referenced GitHub Actions service containers for CI context
- Verified file is NOT gitignored (committable as documentation)

**Files created:** `.env.test.example`
**Commit:** a2f5cd2

## Deviations from Plan

None - plan executed exactly as written.

## Technical Details

### CI Service Containers
The GitHub Actions workflow now runs three service containers:
1. **MySQL 8.0** - Database (existing)
2. **Redis 7** - BullMQ job queue (NEW)
3. **MailHog** - SMTP testing (existing)

All services include health checks to ensure they're ready before tests run.

### Environment Variable Migration
**Removed (Stripe → Polar migration):**
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`

**Added for Polar (v1.2 payment provider):**
- `POLAR_ACCESS_TOKEN=pat_test_placeholder`
- `POLAR_WEBHOOK_SECRET=whsec_test_placeholder`
- `POLAR_PRODUCT_ID_MONTHLY=prod_test_monthly_placeholder`
- `POLAR_PRODUCT_ID_YEARLY=prod_test_yearly_placeholder`

**Added for Redis:**
- `REDIS_HOST=localhost`
- `REDIS_PORT=6379`

**Added for test bypasses:**
- `BYPASS_SUBSCRIPTION_CHECK=true` (skips Polar subscription checks)
- `NEXT_PUBLIC_APP_URL=http://localhost:3000` (required for production builds)

### Test Secrets Strategy
The workflow now uses **hardcoded test VAPID keys** instead of GitHub secrets references. This improves CI reproducibility and simplifies setup - no secrets configuration needed for forks or new repos.

## Validation

All verification criteria passed:
1. Redis service container exists in workflow with health check
2. No Stripe environment variable references remain
3. All 8 new env vars are present (4 Polar + 2 Redis + BYPASS_SUBSCRIPTION_CHECK + NEXT_PUBLIC_APP_URL)
4. `.env.test.example` contains all required vars with comments
5. `.env.test.example` is not gitignored (can be committed)

## Self-Check: PASSED

### Created files exist
```
FOUND: .env.test.example
```

### Modified files exist
```
FOUND: .github/workflows/playwright.yml
```

### Commits exist
```
FOUND: c1dca81 (CI workflow update)
FOUND: a2f5cd2 (.env.test.example)
```

## Impact Assessment

### Immediate Benefits
- **CI now tests with Redis**: BullMQ job queue functionality can be tested in E2E tests
- **Production-like environment**: CI matches production build requirements (Polar, Redis, all env vars)
- **Faster CI runs**: Next.js build cache reduces subsequent run time
- **No app crashes on startup**: All required env vars are set (was missing Polar + Redis)

### Local Development
- `.env.test.example` provides clear reference for local E2E test setup
- Developers can copy to `.env.test` and adjust for their local MySQL/Redis instances
- Comments explain how to install MailHog and Redis via Homebrew

### Migration Complete
- Stripe → Polar migration is now complete in CI environment (following v1.2 migration in application code)
- No legacy Stripe references remain in test infrastructure

## Next Phase Readiness

Phase 18 CI foundation is complete:
- ✅ MySQL service container (existing)
- ✅ Redis service container (NEW)
- ✅ MailHog service container (existing)
- ✅ All required env vars set
- ✅ Local test environment documented

**Ready for:** Phase 18 plans 05-06 (authentication fixtures, hydration helpers, test data generation).
