---
phase: quick-005
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/env.js
  - src/lib/whatsapp/client.ts
autonomous: true

must_haves:
  truths:
    - "WAHA API calls include Authorization header when API key is configured"
    - "WhatsApp verification codes can be sent without 401 errors"
    - "App continues to work when WAHA_API_KEY is not set (graceful degradation)"
  artifacts:
    - path: "src/env.js"
      provides: "WAHA_API_KEY environment variable"
      contains: "WAHA_API_KEY"
    - path: "src/lib/whatsapp/client.ts"
      provides: "Authorization header in WAHA requests"
      contains: "X-Api-Key"
  key_links:
    - from: "src/lib/whatsapp/client.ts"
      to: "env.WAHA_API_KEY"
      via: "header construction"
      pattern: "WAHA_API_KEY.*headers"
---

<objective>
Fix WAHA 401 unauthorized error by adding API key authentication to WAHA client.

Purpose: The WAHA Docker container requires API key authentication when WHATSAPP_API_KEY is set, but the application's WAHA client does not include the required Authorization header.

Output: Working WhatsApp verification flow without 401 errors.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/STATE.md
@.planning/notes/whatsapp-integration.md

Relevant code:
- src/lib/whatsapp/client.ts - WAHA API client (missing auth header)
- src/env.js - Environment schema (missing WAHA_API_KEY)
- docker-compose.yml - Shows WAHA_API_KEY env var passed to app and worker services
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add WAHA_API_KEY to environment schema</name>
  <files>src/env.js</files>
  <action>
Add WAHA_API_KEY as an optional string environment variable in the server schema:

1. In the `server` object, add after WAHA_API_URL:
   ```
   WAHA_API_KEY: z.string().optional(),
   ```

2. In the `runtimeEnv` object, add:
   ```
   WAHA_API_KEY: process.env.WAHA_API_KEY,
   ```

This keeps the API key optional for graceful degradation (WAHA can run without auth for development).
  </action>
  <verify>Run `pnpm build` and confirm no TypeScript errors</verify>
  <done>WAHA_API_KEY is available as env.WAHA_API_KEY in the application</done>
</task>

<task type="auto">
  <name>Task 2: Add Authorization header to WAHA API calls</name>
  <files>src/lib/whatsapp/client.ts</files>
  <action>
Update the WAHA client to include the API key header in all requests:

1. Create a helper function to build headers:
   ```typescript
   function getWahaHeaders(): HeadersInit {
     const headers: HeadersInit = {
       "Content-Type": "application/json",
     };
     if (env.WAHA_API_KEY) {
       headers["X-Api-Key"] = env.WAHA_API_KEY;
     }
     return headers;
   }
   ```

2. Update `sendTextMessage` function to use the helper:
   - Replace the hardcoded headers object with `headers: getWahaHeaders()`

3. Update `getWahaSessionStatus` function to use the helper:
   - Replace the hardcoded headers object with `headers: getWahaHeaders()`

Note: WAHA uses `X-Api-Key` header format (not `Authorization: Bearer`). This is per WAHA documentation.
  </action>
  <verify>
1. Run `pnpm typecheck` - should pass
2. If WAHA container is running locally, test manually:
   - Go to Settings > Notification Preferences
   - Add a phone number and click "Send Code"
   - Should no longer get 401 error
  </verify>
  <done>WAHA API calls include X-Api-Key header when WAHA_API_KEY environment variable is set</done>
</task>

</tasks>

<verification>
1. `pnpm build` passes without errors
2. `pnpm typecheck` passes
3. Environment variable WAHA_API_KEY can be set and accessed
4. When WAHA_API_KEY is set, requests include X-Api-Key header
5. When WAHA_API_KEY is not set, requests work without auth header (graceful degradation for development)
</verification>

<success_criteria>
- WhatsApp verification codes can be sent without 401 unauthorized errors
- Build and typecheck pass
- WAHA client maintains graceful degradation (works with or without API key)
</success_criteria>

<output>
After completion, create `.planning/quick/005-fix-waha-401-unauthorized-error-in-whats/005-SUMMARY.md`
</output>
