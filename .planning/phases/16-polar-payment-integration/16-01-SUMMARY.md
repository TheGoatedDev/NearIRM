---
phase: 16-polar-payment-integration
plan: 01
subsystem: payment-infrastructure
tags: [polar, stripe-migration, dependencies, environment, database-schema]
requires: []
provides:
  - polar-sdk-packages
  - polar-environment-schema
  - deprecated-stripe-schema
affects:
  - 16-02-better-auth-polar-plugin
  - 16-03-polar-webhook-handler
tech-stack:
  added:
    - "@polar-sh/better-auth@1.8.0"
    - "@polar-sh/sdk@0.42.5"
  removed:
    - "@better-auth/stripe@1.4.13"
    - "stripe@20.2.0"
  patterns: []
key-files:
  created: []
  modified:
    - package.json
    - pnpm-lock.yaml
    - src/env.js
    - .env.example
    - src/server/db/schema/better-auth.ts
decisions:
  - id: polar-packages
    choice: Install @polar-sh/better-auth and @polar-sh/sdk
    rationale: Official Polar.sh packages for BetterAuth integration and API access
  - id: env-schema-replacement
    choice: Replace all Stripe env vars with Polar equivalents
    rationale: POLAR_ACCESS_TOKEN and POLAR_WEBHOOK_SECRET match Polar's authentication model
  - id: no-client-publishable-key
    choice: Remove NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY without Polar replacement
    rationale: Polar checkout is handled server-side via BetterAuth plugin, no client-side key needed
  - id: schema-deprecation-strategy
    choice: Rename TypeScript properties with _deprecated suffix, keep database column names unchanged
    rationale: Signals deprecation to developers without requiring database migration
  - id: deprecation-timeline
    choice: 90-day deprecation period (remove after 2026-05-05)
    rationale: Standard deprecation timeline from research, allows data preservation during migration
metrics:
  duration: "2.3min"
  completed: "2026-02-05"
---

# Phase 16 Plan 01: Package & Environment Migration Summary

**One-liner:** Swapped Stripe packages for Polar.sh SDK, updated environment schema to use POLAR_ACCESS_TOKEN and POLAR_WEBHOOK_SECRET, deprecated Stripe database columns for 90-day sunset.

## Overview

This plan established the foundation for Polar.sh payment integration by replacing Stripe dependencies, updating environment variable validation, and preparing the database schema for migration.

**Core objective:** Enable all subsequent Polar integration plans by ensuring correct packages, environment variables, and database schema are in place.

## What Was Built

### 1. Package Management (Task 1)
**Commit:** 36703c0

Removed Stripe dependencies:
- Uninstalled `@better-auth/stripe@1.4.13`
- Uninstalled `stripe@20.2.0`

Installed Polar dependencies:
- Added `@polar-sh/better-auth@1.8.0` (BetterAuth plugin for Polar integration)
- Added `@polar-sh/sdk@0.42.5` (Polar API client)

**Files modified:**
- package.json
- pnpm-lock.yaml

### 2. Environment Schema Update (Task 2)
**Commit:** 75df5ad

Updated `src/env.js` server schema:
- Removed `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`
- Added `POLAR_ACCESS_TOKEN` and `POLAR_WEBHOOK_SECRET`
- Updated comment from `// Stripe` to `// Polar`

Updated `src/env.js` client schema:
- Removed `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (not needed for Polar)

Updated `src/env.js` runtimeEnv:
- Replaced Stripe env var mappings with Polar equivalents

Updated `.env.example`:
- Replaced Stripe section with Polar credentials template

**Files modified:**
- src/env.js
- .env.example

### 3. Database Schema Deprecation (Task 3)
**Commit:** 8043589

Renamed Stripe columns in `src/server/db/schema/better-auth.ts`:

**In user table:**
- `stripeCustomerId` → `stripeCustomerId_deprecated`

**In subscription table:**
- `stripeCustomerId` → `stripeCustomerId_deprecated`
- `stripeSubscriptionId` → `stripeSubscriptionId_deprecated`

Added deprecation comments: `// DEPRECATED: Historical Stripe data - DO NOT USE. Remove after 2026-05-05`

**Key insight:** Database column names (`stripe_customer_id`, `stripe_subscription_id`) remain unchanged in the database. Only TypeScript property names changed, so no database migration is required.

**Files modified:**
- src/server/db/schema/better-auth.ts

## Task Commits

| Task | Description | Commit | Files |
|------|-------------|--------|-------|
| 1 | Swap Stripe packages for Polar packages | 36703c0 | package.json, pnpm-lock.yaml |
| 2 | Update environment schema for Polar | 75df5ad | src/env.js, .env.example |
| 3 | Deprecate Stripe database columns | 8043589 | src/server/db/schema/better-auth.ts |

## Decisions Made

### 1. Package Selection
**Decision:** Use `@polar-sh/better-auth` and `@polar-sh/sdk`
**Rationale:** Official Polar packages provide native BetterAuth integration and comprehensive API access
**Alternative considered:** Using raw HTTP client with Polar API (rejected - less type safety, more maintenance)

### 2. Client-Side Key Removal
**Decision:** Remove `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` without Polar replacement
**Rationale:** Polar checkout is handled entirely server-side via BetterAuth plugin, eliminating need for client-side credentials
**Impact:** Simpler security model, no credential exposure in client bundle

### 3. Schema Deprecation Strategy
**Decision:** Rename TypeScript properties with `_deprecated` suffix, keep database column names unchanged
**Rationale:**
- Signals deprecation to developers (TypeScript errors force awareness)
- Avoids database migration complexity
- Preserves historical data during transition
- Can be removed cleanly after 90 days

**Alternative considered:** Drop columns immediately (rejected - loses historical data, breaks rollback path)

### 4. Deprecation Timeline
**Decision:** 90-day sunset period (remove after 2026-05-05)
**Rationale:** Based on research recommendation for data preservation during payment provider migration
**Checkpoint:** Add calendar reminder to remove deprecated columns in May 2026

## Deviations from Plan

None - plan executed exactly as written.

## Integration Points

### Downstream Dependencies
This plan provides foundation for:
- **16-02:** BetterAuth Polar plugin configuration (depends on @polar-sh/better-auth package)
- **16-03:** Polar webhook handler (depends on POLAR_WEBHOOK_SECRET env var)
- **16-04+:** All subsequent Polar integration work

### Environment Setup Required
User must configure in their environment:
- `POLAR_ACCESS_TOKEN` - Personal access token from Polar Dashboard
- `POLAR_WEBHOOK_SECRET` - Webhook signing secret from Polar Dashboard

(See plan frontmatter `user_setup` section for detailed instructions)

## Known Issues & Workarounds

### Expected TypeScript Errors
**Issue:** TypeScript compilation fails with errors in files still importing Stripe modules:
- `src/server/better-auth/config.ts` - imports `@better-auth/stripe`
- `src/app/api/stripe/webhook/route.ts` - imports `stripe`
- `src/server/better-auth/client.ts` - imports `@better-auth/stripe/client`

**Status:** Expected and documented in plan verification section
**Resolution:** Will be fixed in Plan 16-02 when BetterAuth config is updated to use Polar plugin
**Impact:** Project won't build until Plan 16-02 completes (intentional - atomic migration)

## Verification Results

✅ Polar packages installed (`@polar-sh/better-auth@1.8.0`, `@polar-sh/sdk@0.42.5`)
✅ Stripe packages removed (0 references in package.json)
✅ Environment schema updated (4 POLAR references, 0 STRIPE references)
✅ Database schema deprecated (3 _deprecated properties, 0 non-deprecated Stripe properties)
⚠️ TypeScript errors present (expected - will be fixed in Plan 16-02)

## Next Phase Readiness

**Status:** Ready for Plan 16-02 (BetterAuth Polar Plugin Configuration)

**Blockers:** None

**Prerequisites for 16-02:**
- User must obtain Polar access token and webhook secret
- User must create Polar organization and products
- User must configure webhook endpoint in Polar dashboard

**Concerns:** None

## Self-Check: PASSED
