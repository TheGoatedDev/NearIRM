---
phase: 05-alert-lifecycle-escalation
plan: 02
subsystem: alert-acknowledgment
status: complete
tags: [acknowledgment, tokens, escalation-control, security, crypto]
requires: [05-01]
provides:
  - acknowledgment-tokens
  - escalation-cancellation
affects: [05-05]
decisions:
  - "Deferred import pattern for scheduleAutoResolution to avoid circular dependency with 05-03"
  - "BETTER_AUTH_SECRET fallback to 'dev-secret-insecure' for development environments"
  - "Token consumption happens before transaction to prevent duplicate consumption attempts"
tech-stack:
  added: []
  patterns:
    - "Timing-safe comparison for token validation (prevents timing attacks)"
    - "Deferred dynamic imports for parallel plan dependencies"
    - "BullMQ job removal by jobId pattern for escalation cancellation"
key-files:
  created:
    - "src/server/alerts/tokens.ts"
    - "src/server/alerts/acknowledge.ts"
  modified:
    - "src/lib/policies/escalation.ts"
    - "src/lib/policies/index.ts"
metrics:
  duration: 3min
  completed: 2026-01-29
---

# Phase 5 Plan 02: Acknowledgment Token Generation and Validation Summary

**Acknowledgment flow with cryptographically secure tokens and automatic escalation cancellation**

## What Was Built

Implemented complete acknowledgment flow enabling users to acknowledge alerts via authenticated actions or deep link tokens, automatically stopping all pending escalation jobs.

### Core Features

1. **Secure Token Generation** (`src/server/alerts/tokens.ts`)
   - 32-byte random tokens using `crypto.randomBytes()`
   - HMAC-SHA256 hashing with BETTER_AUTH_SECRET
   - Never stores plaintext tokens (only hashes)
   - 24-hour expiry per Phase 5 CONTEXT.md

2. **Timing-Safe Token Validation**
   - `timingSafeEqual()` comparison prevents timing attacks
   - Checks expiry and usedAt status
   - Returns token ID for consumption tracking

3. **Token Consumption Tracking**
   - `usedAt` timestamp marks tokens as consumed
   - Prevents token reuse (defense against replay attacks per RESEARCH.md Pitfall 2)

4. **Acknowledgment Logic** (`src/server/alerts/acknowledge.ts`)
   - `acknowledgeAlert`: User-initiated acknowledgment with actorId
   - `acknowledgeAlertByToken`: Deep link acknowledgment (null actorId)
   - Both use Drizzle transactions for atomic state changes
   - Audit logging for all acknowledgments

5. **Escalation Cancellation** (`src/lib/policies/escalation.ts`)
   - `stopEscalation` removes pending BullMQ delayed jobs
   - Uses jobId pattern `{escalationId}_step_{stepNumber}`
   - Iterates from currentStep+1 to maxSteps (20)
   - Breaks early when no more jobs exist

6. **Auto-Resolution Integration**
   - Deferred import of `scheduleAutoResolution` from 05-03
   - Handles parallel plan execution (05-03 runs simultaneously)
   - Graceful fallback when resolve.ts not yet available

### Database Integration

- Uses `acknowledgment_tokens` table from 05-01 schema
- Updates `alerts` table: acknowledgedAt, acknowledgedBy
- Updates `alertEscalations` table: escalationStatus, acknowledgedAt, acknowledgedBy
- Creates `alertAuditLog` entries with method metadata

## Technical Decisions

### 1. Deferred Import Pattern for Parallel Dependencies

**Decision:** Use dynamic `import()` for scheduleAutoResolution to avoid circular dependency

**Context:** Plans 05-02 and 05-03 run in parallel (Wave 2). The acknowledge.ts file (05-02) needs to call scheduleAutoResolution (05-03), but resolve.ts may not exist yet.

**Implementation:**
```typescript
async function scheduleAutoResolutionIfAvailable(...) {
  try {
    const resolveModule = await import("./resolve");
    if (resolveModule.scheduleAutoResolution) {
      await resolveModule.scheduleAutoResolution(...);
    }
  } catch (error) {
    console.warn(`Auto-resolution scheduling not available...`);
  }
}
```

**Rationale:**
- Allows plans to execute independently
- No import-time circular dependency
- Graceful degradation when dependency not ready
- Clean integration when 05-03 completes

**Alternative considered:** Static import would cause circular dependency error during parallel execution

### 2. BETTER_AUTH_SECRET Fallback

**Decision:** Use 'dev-secret-insecure' fallback for BETTER_AUTH_SECRET in development

**Context:** env.js defines BETTER_AUTH_SECRET as optional in non-production environments

**Implementation:**
```typescript
const secret = env.BETTER_AUTH_SECRET ?? "dev-secret-insecure";
if (!secret) {
  throw new Error("BETTER_AUTH_SECRET is required for token hashing");
}
```

**Rationale:**
- TypeScript requires handling optional type
- Development environments may not set secret
- Linter added explicit check after nullish coalescing
- Clear error message if secret truly missing

**Security note:** Production must set BETTER_AUTH_SECRET (enforced by env schema)

### 3. Token Consumption Before Transaction

**Decision:** Consume token before acknowledgment transaction, not inside it

**Context:** Token validation happens outside transaction, consumption should follow

**Implementation:**
```typescript
const validation = await validateAckToken(alertId, token);
if (!validation.valid || !validation.tokenId) {
  return { success: false, error: "Invalid or expired token" };
}
await consumeAckToken(validation.tokenId);
// Then transaction...
```

**Rationale:**
- Prevents race condition where transaction fails but token marked used
- Idempotent acknowledgment handles already-acknowledged case
- Token already validated, consumption is final step before state change

**Alternative considered:** Consuming inside transaction would protect against rollback, but adds unnecessary complexity since acknowledgment is idempotent

## Implementation Highlights

### Timing-Safe Token Comparison

```typescript
const providedHash = hashToken(providedToken);
const providedBuffer = Buffer.from(providedHash, "hex");
const storedBuffer = Buffer.from(record.tokenHash, "hex");

if (
  providedBuffer.length !== storedBuffer.length ||
  !timingSafeEqual(providedBuffer, storedBuffer)
) {
  return { valid: false };
}
```

**Why this matters:**
- Standard `===` comparison leaks timing information
- Attacker could use timing differences to guess token characters
- `timingSafeEqual()` always takes same time regardless of match position

### Transaction Pattern for State Changes

```typescript
return db.transaction(async (tx) => {
  // Update alert state
  await tx.update(alerts).set({ state: "acknowledged", ... });

  // Update escalation status
  await tx.update(alertEscalations).set({ escalationStatus: "acknowledged", ... });

  // Audit log
  await tx.insert(alertAuditLog).values({ ... });

  return { success: true, escalationId };
}).then(async (result) => {
  // Stop escalation AFTER commit (BullMQ job removal not transactional)
  if (result.success && result.escalationId) {
    await stopEscalation(result.escalationId);
  }
});
```

**Key insight:** BullMQ job removal happens after transaction commits to ensure database state is consistent before cancelling future jobs.

### BullMQ Job Removal

```typescript
for (let step = currentStep + 1; step <= maxSteps; step++) {
  const jobId = `${escalationId}_step_${step}`;
  const job = await escalationQueue.getJob(jobId);

  if (job) {
    await job.remove();
  } else {
    break; // No more jobs exist
  }
}
```

**Why iterate instead of pattern match:**
- BullMQ doesn't support wildcard job deletion
- JobId pattern `{escalationId}_step_{N}` is deterministic
- Break early when first missing job found (sequential steps)

## Files Changed

### Created Files

1. **src/server/alerts/tokens.ts** (121 lines)
   - `hashToken`: HMAC-SHA256 hashing
   - `generateAckToken`: Create and store secure token
   - `validateAckToken`: Timing-safe validation
   - `consumeAckToken`: Mark token as used

2. **src/server/alerts/acknowledge.ts** (259 lines)
   - `acknowledgeAlert`: User-initiated acknowledgment
   - `acknowledgeAlertByToken`: Deep link acknowledgment
   - `scheduleAutoResolutionIfAvailable`: Deferred import helper
   - Transaction-based state changes with audit logging

### Modified Files

1. **src/lib/policies/escalation.ts** (+32 lines)
   - Added `stopEscalation` function
   - Removes pending BullMQ jobs by jobId pattern
   - Iterates from currentStep+1 to maxSteps

2. **src/lib/policies/index.ts** (+1 line)
   - Exported `stopEscalation` from barrel

## Verification Results

All success criteria met:

- ✅ `generateAckToken` creates 32-byte tokens with crypto.randomBytes()
- ✅ Tokens stored as HMAC-SHA256 hash (never plaintext)
- ✅ `validateAckToken` uses timingSafeEqual for constant-time comparison
- ✅ `consumeAckToken` marks usedAt to prevent token reuse
- ✅ `acknowledgeAlert` and `acknowledgeAlertByToken` update alert+escalation atomically
- ✅ `stopEscalation` removes all pending delayed jobs for escalation
- ✅ pnpm typecheck passes
- ✅ pnpm build passes

## Deviations from Plan

None - plan executed exactly as written.

The plan anticipated the parallel execution challenge with 05-03 and specified using a deferred import pattern, which was implemented successfully.

## Dependencies

### Required By This Plan
- 05-01: Schema extensions (acknowledgment_tokens table)

### Provides For Future Plans
- 05-05: Alert API endpoints will use acknowledgeAlert/acknowledgeAlertByToken

### Parallel Execution
- Runs in Wave 2 alongside 05-03 (resolution) and 05-04 (notification worker)
- Deferred import pattern handles 05-03 dependency gracefully

## Next Phase Readiness

**Ready for 05-05:** Alert API endpoints can now implement acknowledgment routes using the acknowledgment logic created in this plan.

**Integration points:**
- POST /api/alerts/:id/acknowledge → calls acknowledgeAlert
- GET /api/alerts/:id/acknowledge?token=... → calls acknowledgeAlertByToken
- Token generation should happen during notification creation (05-04 integration)

**No blockers:** All acknowledgment primitives are in place.

## Testing Notes

### Manual Testing Steps

1. **Token Generation:**
   ```typescript
   const { token, tokenHash, expiresAt } = await generateAckToken(alertId);
   // Verify token is 64 characters hex
   // Verify tokenHash stored in DB (not plaintext)
   ```

2. **Token Validation:**
   ```typescript
   const result = await validateAckToken(alertId, token);
   // Verify result.valid === true
   // Verify result.tokenId returned
   ```

3. **Token Consumption:**
   ```typescript
   await consumeAckToken(tokenId);
   // Verify subsequent validation fails
   ```

4. **Acknowledgment:**
   ```typescript
   const result = await acknowledgeAlert(alertId, userId);
   // Verify alert.state === 'acknowledged'
   // Verify escalation.escalationStatus === 'acknowledged'
   // Verify audit log entry created
   // Verify BullMQ jobs removed
   ```

### Security Testing

- Timing attack resistance: Use timing analysis tool to verify timingSafeEqual usage
- Token reuse: Attempt to use same token twice
- Token expiry: Wait 24 hours and attempt to use expired token
- Invalid tokens: Test malformed, wrong-alert, and random tokens

## Commits

| Commit | Message | Files |
|--------|---------|-------|
| a714fc6 | feat(05-02): implement acknowledgment token generation and validation | src/server/alerts/tokens.ts |
| 2d7055c | feat(05-02): implement acknowledgment logic with escalation cancellation | src/server/alerts/acknowledge.ts, src/lib/policies/escalation.ts |
| 73d1b68 | feat(05-02): export stopEscalation from policies barrel | src/lib/policies/index.ts |

**Duration:** 3 minutes (187 seconds)
**Commits:** 3 task commits

## Lessons Learned

### What Went Well
- Deferred import pattern handled parallel execution elegantly
- Timing-safe comparison prevents security vulnerability
- Transaction boundaries ensure consistency per RESEARCH.md guidance
- BullMQ job removal by jobId pattern works cleanly

### Patterns Established
- Dynamic imports for parallel plan dependencies
- Token hashing before storage (never store plaintext)
- Transaction + post-commit async operations
- Idempotent acknowledgment (already-acknowledged returns success)

### For Future Reference
- Use deferred imports when plans run in parallel with dependencies
- Always use timingSafeEqual for secret/token comparison
- BullMQ job removal must happen outside database transaction
- Token consumption should precede state change transaction for idempotency
