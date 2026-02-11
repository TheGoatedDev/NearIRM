---
phase: quick-20
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/app/api/webhooks/signoz/[integrationId]/route.ts
autonomous: true
must_haves:
  truths:
    - "SigNoz webhooks authenticate successfully when sending API key via Authorization: Bearer header"
    - "SigNoz webhooks still authenticate via X-API-Key header as fallback for backward compatibility"
    - "Other webhook routes (Grafana, generic) are unchanged"
  artifacts:
    - path: "src/app/api/webhooks/signoz/[integrationId]/route.ts"
      provides: "Bearer token extraction for SigNoz authentication"
      contains: "Authorization"
  key_links:
    - from: "src/app/api/webhooks/signoz/[integrationId]/route.ts"
      to: "src/server/alerts/auth.ts"
      via: "verifyApiKey called with extracted bearer token"
      pattern: "verifyApiKey.*integrationId"
---

<objective>
Update the SigNoz webhook route to extract the API key from the `Authorization: Bearer <token>` header, which is how SigNoz sends its API key. Fall back to `X-API-Key` header for backward compatibility.

Purpose: SigNoz sends its configured API key as a Bearer token in the Authorization header, not as an X-API-Key header. Without this fix, all SigNoz webhook deliveries fail with 401 Unauthorized.

Output: Updated SigNoz webhook route that correctly authenticates SigNoz requests.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/app/api/webhooks/signoz/[integrationId]/route.ts
@src/server/alerts/auth.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Update SigNoz webhook route to extract API key from Bearer token</name>
  <files>src/app/api/webhooks/signoz/[integrationId]/route.ts</files>
  <action>
In the SigNoz webhook route POST handler, replace the current API key extraction logic (line 28):

```typescript
const apiKey = request.headers.get("X-API-Key");
```

With logic that checks the Authorization header first (Bearer token), then falls back to X-API-Key for backward compatibility:

```typescript
// SigNoz sends API key as Bearer token in Authorization header
const authHeader = request.headers.get("Authorization");
const apiKey = authHeader?.startsWith("Bearer ")
  ? authHeader.slice(7)
  : request.headers.get("X-API-Key");
```

Also update the JSDoc comment at the top of the file to reflect the new auth behavior:
- Change the Headers section to document that `Authorization: Bearer <key>` is the primary method
- Note that `X-API-Key` is still accepted as fallback

Update the `logFailedAuth` call metadata to include `hasAuthHeader: !!authHeader` alongside the existing `hasKey` field so failed auth attempts log which header was attempted.

Do NOT modify `src/server/alerts/auth.ts` or any other webhook route. The change is isolated to the SigNoz route only.
  </action>
  <verify>
Run `pnpm typecheck` to confirm no type errors.
Run `pnpm check` to confirm Biome linting passes.
Visually confirm the Grafana and generic webhook routes are untouched (no git diff on those files).
  </verify>
  <done>
SigNoz webhook route extracts API key from `Authorization: Bearer <token>` header first, falls back to `X-API-Key`, passes the extracted key to `verifyApiKey`. TypeScript compiles cleanly. Biome lint passes. No other webhook routes are modified.
  </done>
</task>

</tasks>

<verification>
- `pnpm typecheck` passes
- `pnpm check` passes
- `git diff --name-only` shows only `src/app/api/webhooks/signoz/[integrationId]/route.ts`
- The route handles: (1) `Authorization: Bearer <key>` header -> extracts key, (2) `X-API-Key` header -> uses directly, (3) neither header -> returns 401
</verification>

<success_criteria>
- SigNoz webhook route authenticates requests using Bearer token from Authorization header
- Backward compatible: X-API-Key header still works as fallback
- No changes to auth.ts, Grafana route, or generic route
- TypeScript and Biome checks pass
</success_criteria>

<output>
After completion, create `.planning/quick/20-signoz-integration-use-api-key-as-bearer/20-01-SUMMARY.md`
</output>
