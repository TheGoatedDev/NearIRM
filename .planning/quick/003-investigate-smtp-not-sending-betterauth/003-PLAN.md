---
phase: quick
plan: 003
type: execute
wave: 1
depends_on: []
files_modified:
  - src/server/notifications/senders.ts
autonomous: true
estimated_time: 15min

must_haves:
  truths:
    - "SMTP errors are logged with full details (to, subject, error message)"
    - "Function entry is logged to confirm execution path"
    - "Errors are re-thrown after logging so callers can handle them"
  artifacts:
    - path: "src/server/notifications/senders.ts"
      provides: "SMTP email sending with logging and error handling"
      contains: "console.error"
  key_links:
    - from: "src/server/better-auth/config.ts"
      to: "src/server/notifications/senders.ts"
      via: "sendEmailTemplate import"
      pattern: "sendEmailTemplate"
---

<objective>
Add comprehensive logging and error handling to SMTP email functions to debug why BetterAuth emails are not being sent in production.

Purpose: Production emails (verification, password reset, magic link) are silently failing. Without logging, there's no visibility into whether the function is being called, SMTP connection issues, or recipient errors.

Output: Updated senders.ts with try-catch blocks and console.log/console.error statements that will appear in Coolify logs.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@src/server/notifications/senders.ts
@src/server/better-auth/config.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add logging and error handling to sendEmailSMTP</name>
  <files>src/server/notifications/senders.ts</files>
  <action>
Update the `sendEmailSMTP` function to:

1. Add entry logging at the start of the function:
   ```typescript
   console.log(`[SMTP] Sending email to=${params.to} subject="${params.subject}"`);
   ```

2. Wrap the `smtpTransporter.sendMail()` call in a try-catch block

3. In the catch block:
   - Log the full error with context:
     ```typescript
     console.error(`[SMTP] Failed to send email to=${params.to} subject="${params.subject}"`, error);
     ```
   - Re-throw the error so callers (BetterAuth hooks) can handle it appropriately

4. Add success logging after the sendMail call:
   ```typescript
   console.log(`[SMTP] Successfully sent email to=${params.to}`);
   ```

The function should look like:
```typescript
export const sendEmailSMTP = async (params: {
  to: string;
  subject: string;
  html?: string;
  text?: string;
}) => {
  console.log(`[SMTP] Sending email to=${params.to} subject="${params.subject}"`);

  try {
    await smtpTransporter.sendMail({
      from: env.SMTP_FROM,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });
    console.log(`[SMTP] Successfully sent email to=${params.to}`);
  } catch (error) {
    console.error(`[SMTP] Failed to send email to=${params.to} subject="${params.subject}"`, error);
    throw error;
  }
};
```

This provides visibility into:
- Whether the function is being called at all
- What recipient/subject is being attempted
- The specific error if SMTP fails (auth, connection, recipient rejection, etc.)
  </action>
  <verify>
Run `pnpm typecheck` to ensure the changes compile.
Run `pnpm build` to verify the production build succeeds.
  </verify>
  <done>
sendEmailSMTP function has entry logging, success logging, error logging with full context, and re-throws errors after logging.
  </done>
</task>

<task type="auto">
  <name>Task 2: Add SMTP connection verification on module load</name>
  <files>src/server/notifications/senders.ts</files>
  <action>
Add an async IIFE after the smtpTransporter creation to verify the SMTP connection on startup (but don't block the app):

```typescript
// Verify SMTP connection on startup (non-blocking)
void (async () => {
  try {
    await smtpTransporter.verify();
    console.log("[SMTP] Connection verified successfully");
  } catch (error) {
    console.error("[SMTP] Connection verification failed - emails will not work:", error);
  }
})();
```

Place this immediately after the `smtpTransporter` creation (line ~37).

This provides early visibility into SMTP configuration issues:
- Wrong host/port
- Invalid credentials
- Network/firewall issues
- TLS/SSL misconfigurations

The `void` prefix and async IIFE pattern ensures this runs at module load but doesn't block the server startup.
  </action>
  <verify>
Run `pnpm typecheck` to ensure the changes compile.
Optionally run `pnpm dev` briefly to see the "[SMTP] Connection verified" or error message in console.
  </verify>
  <done>
SMTP transporter verification runs on module load and logs connection status (success or failure with error details).
  </done>
</task>

</tasks>

<verification>
1. `pnpm typecheck` passes
2. `pnpm build` succeeds
3. Grep for logging statements:
   - `grep -n "console.log.*SMTP" src/server/notifications/senders.ts`
   - `grep -n "console.error.*SMTP" src/server/notifications/senders.ts`
4. Verify try-catch exists: `grep -n "try {" src/server/notifications/senders.ts`
</verification>

<success_criteria>
- sendEmailSMTP logs entry (to, subject) before attempting send
- sendEmailSMTP logs success after successful send
- sendEmailSMTP catches errors, logs with full context, and re-throws
- SMTP connection is verified on module load with result logged
- Build and typecheck pass
</success_criteria>

<output>
After completion, create `.planning/quick/003-investigate-smtp-not-sending-betterauth/003-SUMMARY.md`
</output>
