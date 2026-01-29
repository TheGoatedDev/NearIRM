---
phase: quick
plan: 003
subsystem: notifications
tags: [smtp, logging, debugging, betterauth, nodemailer]

requires: []
provides: [smtp-logging, smtp-verification]
affects: []

tech-stack:
  added: []
  patterns: [logging, error-handling, connection-verification]

key-files:
  created: []
  modified:
    - src/server/notifications/senders.ts

decisions:
  - key: smtp-logging-strategy
    choice: "Console logging with [SMTP] prefix for production visibility"
    rationale: "Coolify captures stdout/stderr - console.log/error provides immediate visibility into SMTP failures"
  - key: error-propagation
    choice: "Log and re-throw errors in sendEmailSMTP"
    rationale: "BetterAuth hooks need to handle errors (e.g., retry, fallback) - we provide visibility but preserve error flow"
  - key: connection-verification-timing
    choice: "Verify SMTP connection on module load (non-blocking)"
    rationale: "Early detection of config issues without blocking server startup - provides fast feedback on deployment"

metrics:
  duration: 2min
  completed: 2026-01-29

verification:
  - pnpm typecheck passed
  - pnpm build succeeded
  - 3 console.log statements verified
  - 2 console.error statements verified
  - 2 try-catch blocks verified
---

# Quick Task 003: Investigate SMTP Not Sending (BetterAuth) Summary

> Added comprehensive logging and connection verification to debug silent SMTP failures in production

## One-liner

Console logging with entry/success/error tracking and startup connection verification for SMTP email debugging.

## What Was Delivered

### 1. sendEmailSMTP Logging and Error Handling (Task 1)

**Problem:** BetterAuth emails (verification, password reset, magic link) were silently failing in production with no visibility into whether the function was called, SMTP connection issues, or recipient errors.

**Solution:** Added three logging points:

1. **Entry logging:** Logs recipient and subject before attempting send
   ```typescript
   console.log(`[SMTP] Sending email to=${params.to} subject="${params.subject}"`);
   ```

2. **Success logging:** Confirms successful delivery
   ```typescript
   console.log(`[SMTP] Successfully sent email to=${params.to}`);
   ```

3. **Error logging:** Captures full error context before re-throwing
   ```typescript
   console.error(`[SMTP] Failed to send email to=${params.to} subject="${params.subject}"`, error);
   throw error;
   ```

**Impact:** Production logs (Coolify stdout/stderr) now show:
- Whether sendEmailSMTP is being invoked at all
- What recipient/subject is being attempted
- Specific SMTP errors (auth failures, connection timeouts, recipient rejections, TLS issues)

### 2. SMTP Connection Verification on Module Load (Task 2)

**Problem:** SMTP configuration errors (wrong host, invalid credentials, network issues) weren't detected until first email attempt, making deployment issues hard to diagnose.

**Solution:** Added async IIFE that verifies SMTP connection when module loads:

```typescript
void (async () => {
  try {
    await smtpTransporter.verify();
    console.log("[SMTP] Connection verified successfully");
  } catch (error) {
    console.error("[SMTP] Connection verification failed - emails will not work:", error);
  }
})();
```

**Impact:**
- Server startup logs immediately show if SMTP is misconfigured
- Early detection of auth, network, firewall, or TLS issues
- Non-blocking pattern doesn't prevent server from starting

### Files Modified

**src/server/notifications/senders.ts**
- Added try-catch block to sendEmailSMTP (10 lines)
- Added 3 logging statements (entry, success, error)
- Added SMTP connection verification IIFE (8 lines)
- Total: 18 lines added

## Execution Flow

1. **Task 1:** Added logging and error handling to sendEmailSMTP
   - Entry, success, and error logging
   - Try-catch with re-throw pattern
   - Verified with typecheck and build
   - Commit: 60142be

2. **Task 2:** Added SMTP connection verification
   - Async IIFE runs on module load
   - Non-blocking startup verification
   - Logs success or failure with error details
   - Commit: f19c94f

## Deviations from Plan

None - plan executed exactly as written.

## Testing & Verification

All verification criteria met:

1. ✅ `pnpm typecheck` passed
2. ✅ `pnpm build` succeeded
3. ✅ Logging statements verified:
   - 3 `console.log` statements with [SMTP] prefix
   - 2 `console.error` statements with [SMTP] prefix
4. ✅ Try-catch blocks verified:
   - Connection verification try-catch
   - sendEmailSMTP try-catch

## Next Phase Readiness

**Ready for production debugging:**
- SMTP logs will appear in Coolify container logs
- Connection verification runs on deployment
- Error details captured for troubleshooting

**Expected log patterns:**

**Successful flow:**
```
[SMTP] Connection verified successfully
[SMTP] Sending email to=user@example.com subject="Verify your email address"
[SMTP] Successfully sent email to=user@example.com
```

**SMTP config error:**
```
[SMTP] Connection verification failed - emails will not work: Error: Invalid login: 535 Authentication failed
```

**Runtime error:**
```
[SMTP] Sending email to=user@example.com subject="Reset your password"
[SMTP] Failed to send email to=user@example.com subject="Reset your password" Error: Connection timeout
```

## Known Limitations

**Logging only - not fixes:**
This task adds visibility, but doesn't fix root cause issues. Common SMTP issues to investigate with these logs:

1. **Authentication failures (535 error):** Wrong SMTP_USER or SMTP_PASS
2. **Connection timeouts:** Firewall blocking SMTP port, wrong SMTP_HOST
3. **TLS errors:** SMTP_SECURE=true but server doesn't support TLS
4. **Recipient rejections (550 error):** Invalid SMTP_FROM, SPF/DKIM issues
5. **Rate limiting (421 error):** Too many emails, need throttling

**No retry logic:**
Errors are logged and re-thrown - BetterAuth hooks don't have built-in retry. If SMTP is flaky, consider adding retry wrapper in future.

**No alerting:**
Logs are passive - if emails fail, user must check Coolify logs. Consider future enhancement: alert on repeated SMTP failures.

## Performance Notes

- **Connection verification:** Runs once on module load (~200ms typical)
- **Per-email logging:** Negligible overhead (<1ms per log statement)
- **Error logging:** Only on failure path, no performance impact on success

## Architecture Notes

**Why log + re-throw pattern:**
- BetterAuth hooks (sendVerificationEmail, sendResetPassword, sendMagicLink) expect errors to propagate
- Logging provides visibility for operators
- Re-throwing preserves error semantics for callers

**Why non-blocking verification:**
- `void` prefix + async IIFE = fire-and-forget
- Server starts even if SMTP down (other features still work)
- Early feedback without startup dependency

**Why console.log/error:**
- Coolify captures stdout/stderr automatically
- No logging library needed
- Simple, zero-dependency solution
- [SMTP] prefix enables easy grep/filtering

## Commits

| Commit  | Message                                                    |
|---------|-----------------------------------------------------------|
| 60142be | feat(quick-003): add logging and error handling to sendEmailSMTP |
| f19c94f | feat(quick-003): add SMTP connection verification on module load |

## Duration

2 minutes (108 seconds)

## Success Criteria Met

- ✅ sendEmailSMTP logs entry (to, subject) before attempting send
- ✅ sendEmailSMTP logs success after successful send
- ✅ sendEmailSMTP catches errors, logs with full context, and re-throws
- ✅ SMTP connection is verified on module load with result logged
- ✅ Build and typecheck pass
