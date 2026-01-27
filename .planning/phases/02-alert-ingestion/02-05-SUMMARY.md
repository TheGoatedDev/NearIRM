---
phase: 02-alert-ingestion
plan: 05
subsystem: api
tags: [trpc, integrations, crud, api-keys, security]
dependencies:
  requires: [02-01, 02-02, 02-04]
  provides:
    - integrations_crud_api
    - secure_key_management
  affects: [UI integration management, webhook configuration]
tech:
  added: []
  patterns:
    - orgGuard for organization-scoped operations
    - orgGuardWithSubscription for write operations
    - Pre-generated IDs with createId
    - API key returned only once on create/regenerate
decisions:
  - decision: Use orgGuard pattern for organization scoping
    why: Consistent with teams router, enforces membership validation
    impact: All procedures require explicit organizationId parameter
  - decision: API key returned only on create and regenerateKey
    why: Security best practice - keys should never be retrievable after creation
    impact: Users must save key immediately or regenerate
  - decision: apiKeyHash never exposed in API responses
    why: Prevent exposure of sensitive hashed data
    impact: Only apiKeyPrefix exposed for identification
  - decision: Webhook URL included in all responses
    why: Convenience for UI - no need to construct URL client-side
    impact: Format is `/api/webhooks/{type}/{id}`
files:
  created:
    - src/server/api/routers/integrations.ts
  modified:
    - src/server/api/root.ts
duration: 3min
completed: 2026-01-27
---

# Phase 02 Plan 05: Integrations API Summary

> tRPC router for managing webhook integrations with secure API key handling

## What Was Built

Created a comprehensive tRPC router for integration CRUD operations with security-first design:

**Procedures:**
- `list` - List all integrations for organization (excludes apiKeyHash)
- `get` - Get single integration by ID (excludes apiKeyHash)
- `create` - Create integration and return API key (only time key is visible)
- `update` - Update integration settings (except API key)
- `regenerateKey` - Generate new API key and invalidate old one
- `delete` - Delete integration (cascades to alerts)

**Security features:**
- All procedures use orgGuard for organization membership validation
- Write operations protected by subscription check (orgGuardWithSubscription)
- API keys only returned on create/regenerateKey - never retrievable again
- apiKeyHash never exposed in any response
- Timing-safe API key verification (from 02-04)

**Developer experience:**
- Webhook URL included in all responses for UI convenience
- Clear validation with zod schemas
- Consistent error handling with TRPCError
- TypeScript type safety throughout

## Decisions Made

### 1. Organization scoping via orgGuard
**Pattern:** Every procedure requires `organizationId` in input and uses orgGuard middleware

**Why:**
- Consistent with teams router pattern
- Enforces organization membership validation before any operation
- Prevents cross-organization data access

**Impact:**
- All client calls must pass organizationId explicitly
- No reliance on session.activeOrganizationId (type safety issues)
- Clear ownership verification on every request

### 2. API key security model
**Pattern:** Key returned only on create/regenerate, never retrievable

**Why:**
- Industry standard security practice
- Reduces attack surface if database compromised
- Forces users to treat keys as secrets (save immediately)

**Impact:**
- UI must display key prominently on creation with "save this" warning
- No "view key" feature possible - must regenerate instead
- Lost keys require regeneration (minor UX friction for major security gain)

### 3. Subscription enforcement on writes
**Pattern:** Create, update, regenerateKey, delete use orgGuardWithSubscription

**Why:**
- Prevents free tier abuse
- Monetization enforcement at API layer
- Read operations (list, get) remain available for trial expired orgs

**Impact:**
- Expired trials can view integrations but not modify
- Clear upgrade prompts when subscription needed
- Billing system tightly coupled to feature access

## Technical Implementation

### Router Structure
```typescript
export const integrationsRouter = createTRPCRouter({
  list: orgGuard.query(...)           // Read only
  get: orgGuard.query(...)            // Read only
  create: orgGuardWithSubscription.mutation(...)
  update: orgGuardWithSubscription.mutation(...)
  regenerateKey: orgGuardWithSubscription.mutation(...)
  delete: orgGuardWithSubscription.mutation(...)
})
```

### API Key Flow
1. **Create:** Generate key → Hash → Store hash → Return plaintext key once
2. **Usage:** Webhook sends key → Hash → Compare with stored hash (timing-safe)
3. **Regenerate:** Generate new key → Update hash → Return new plaintext key → Old key invalid
4. **Never:** Retrieve original key from hash (impossible by design)

### Response Format
All procedures return integration objects with:
- All integration fields except apiKeyHash
- Computed webhookUrl: `/api/webhooks/{type}/{id}`
- On create/regenerateKey: apiKey (plaintext, one-time), apiKeyPrefix, warning message

## Integration Points

### Upstream Dependencies
- **02-01 (Schema):** Uses integrations table definition
- **02-02 (Severity):** Creates integrations with severityMapping
- **02-04 (Webhooks):** generateApiKey function for secure key creation

### Downstream Consumers
- **UI (Phase 3):** Integration management screens will call these procedures
- **Webhook endpoints:** Verify API keys against integrations created here
- **Alert processing:** Route alerts based on integration configuration

### Database Operations
- Direct insert/update/delete on integrations table
- Organization scoping via foreign key validation
- Cascade delete configured at schema level (alerts deleted when integration deleted)

## Verification Results

**TypeScript Compilation:**
```bash
npx tsc --noEmit
# ✓ No errors - full type safety
```

**Router Mounting:**
```typescript
export const appRouter = createTRPCRouter({
  // ...
  integrations: integrationsRouter, // ✓ Mounted
})
```

**Security Checks:**
✓ apiKeyHash never in responses (destructured out)
✓ API key only in create/regenerateKey return values
✓ orgGuard validates organization membership
✓ orgGuardWithSubscription blocks expired subscriptions

## Deviations from Plan

None - plan executed exactly as specified.

**Note:** Task 3 (Add API_KEY_SECRET to env.js) was already completed in a previous plan (02-04). The env variable was already present with proper configuration:
- Schema: `API_KEY_SECRET: z.string().optional()`
- Runtime: `API_KEY_SECRET: process.env.API_KEY_SECRET`
- Fallback: auth.ts falls back to BETTER_AUTH_SECRET if not set

## Next Phase Readiness

**Ready for Phase 3 (UI):**
- ✓ Complete CRUD API available
- ✓ Type-safe client calls via tRPC
- ✓ Error handling with codes (UNAUTHORIZED, FORBIDDEN, NOT_FOUND, BAD_REQUEST)
- ✓ Webhook URLs provided in responses

**Considerations:**
- UI must display API key prominently on creation (one-time visibility)
- Lost key flow: regenerateKey invalidates old key immediately
- Webhook URL format is `/api/webhooks/{type}/{id}` (relative path)
- Front-end needs active organizationId in session context

**Integration Testing Needed:**
- Create integration → Webhook receives key → Send test alert → Verify processing
- Regenerate key → Old key fails → New key succeeds
- Delete integration → Associated alerts cascade deleted

## Files Modified

### Created
- **src/server/api/routers/integrations.ts** (249 lines)
  - Full CRUD router with 6 procedures
  - orgGuard and orgGuardWithSubscription middleware
  - Zod validation for all inputs
  - Secure API key handling

### Modified
- **src/server/api/root.ts** (+2 lines)
  - Added integrationsRouter import
  - Mounted at `integrations` key in appRouter

## Commits

**44fd493** - feat(02-05): create integrations tRPC router
- List, get, create, update, regenerateKey, delete procedures
- API key only returned on create and regenerateKey (security)
- apiKeyHash never exposed in responses

**1ed9ac4** - feat(02-05): mount integrations router
- Added integrationsRouter to appRouter
- Router accessible at api.integrations.*

## Metrics

**Duration:** 3 minutes
**Lines changed:** +251 (+249 created, +2 modified)
**Files touched:** 2 (1 created, 1 modified)
**Procedures created:** 6 (2 queries, 4 mutations)

**Complexity:**
- Router procedures: 6
- Zod schemas: 6 input schemas
- Security checks: orgGuard (6), orgGuardWithSubscription (4)
- Error cases: 12 (NOT_FOUND, BAD_REQUEST, FORBIDDEN, UNAUTHORIZED)
