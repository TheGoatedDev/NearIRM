---
phase: quick-20
plan: 01
subsystem: webhook-auth
tags: [signoz, authentication, api-keys, bearer-token]
requires: []
provides:
  - SigNoz webhook authentication via Bearer token
  - Backward compatible X-API-Key fallback
affects:
  - SigNoz webhook endpoint
tech-stack:
  added: []
  patterns:
    - Authorization header Bearer token extraction
    - Dual authentication method support (primary + fallback)
key-files:
  created: []
  modified:
    - src/app/api/webhooks/signoz/[integrationId]/route.ts
decisions:
  - Use Authorization: Bearer <token> as primary auth method for SigNoz (matches SigNoz webhook sender default)
  - Preserve X-API-Key header support for backward compatibility
  - Add hasAuthHeader to failed auth logs for debugging which header was attempted
metrics:
  duration: 57s
  tasks: 1
  files: 1
  commits: 1
  completed: 2026-02-11T09:26:00Z
---

# Quick Task 20: SigNoz Integration - Use API Key as Bearer Token

**One-liner:** Updated SigNoz webhook route to extract API key from Authorization: Bearer <token> header with X-API-Key fallback for backward compatibility.

## Tasks Completed

| Task | Description | Commit | Files |
|------|-------------|--------|-------|
| 1 | Update SigNoz webhook route to extract API key from Bearer token | 61482b6 | src/app/api/webhooks/signoz/[integrationId]/route.ts |

## Implementation Summary

### Authentication Method Update

**Problem:** SigNoz sends its configured API key via the `Authorization: Bearer <token>` header (standard Alertmanager webhook behavior), but our webhook route only checked the `X-API-Key` header. This caused all SigNoz webhook deliveries to fail with 401 Unauthorized.

**Solution:** Updated the authentication logic in the SigNoz webhook route to:

1. **Primary method:** Extract API key from `Authorization: Bearer <token>` header
2. **Fallback method:** Extract API key from `X-API-Key` header (backward compatibility)
3. **Enhanced logging:** Added `hasAuthHeader` field to failed auth logs to distinguish between missing headers and invalid keys

### Code Changes

**Before:**
```typescript
const apiKey = request.headers.get("X-API-Key");
```

**After:**
```typescript
const authHeader = request.headers.get("Authorization");
const apiKey = authHeader?.startsWith("Bearer ")
  ? authHeader.slice(7)
  : request.headers.get("X-API-Key");
```

### Documentation Updates

Updated JSDoc header documentation to reflect both authentication methods:

```typescript
/**
 * Headers:
 *   Authorization: Bearer <key> (primary method, SigNoz default)
 *   X-API-Key: Integration API key (fallback for backward compatibility)
 */
```

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

- ✅ TypeScript compilation passes (`pnpm typecheck`)
- ✅ Only SigNoz webhook route modified (Grafana and generic routes unchanged)
- ✅ Git diff confirms isolated changes to target file
- ⚠️ Biome linting has pre-existing issues in e2e directory (not related to this change)

## Impact

### Authentication Flow

1. **SigNoz webhooks:** Now authenticate successfully using `Authorization: Bearer <api_key>`
2. **Existing integrations:** Continue working via `X-API-Key` header (no breaking changes)
3. **Failed auth logging:** More detailed diagnostics with `hasAuthHeader` field

### Files Modified

- `src/app/api/webhooks/signoz/[integrationId]/route.ts`
  - Updated JSDoc to document both auth methods
  - Added Bearer token extraction logic
  - Enhanced failed auth logging metadata
  - Preserved existing auth.ts integration (no changes to verifyApiKey)

### Backward Compatibility

This change is **100% backward compatible**. The fallback logic ensures:

- Old webhook configurations using `X-API-Key` continue working
- New webhook configurations using `Authorization: Bearer <key>` now work
- No migration required for existing integrations

## Next Steps

This quick task is complete. The SigNoz integration now supports the standard Alertmanager webhook authentication pattern while maintaining backward compatibility.

## Self-Check: PASSED

**Files created:** None (modification only)

**Files modified:**
```bash
FOUND: src/app/api/webhooks/signoz/[integrationId]/route.ts
```

**Commits:**
```bash
FOUND: 61482b6
```

All artifacts verified and present.
