---
phase: 03-schedules-user-preferences
verified: 2026-01-29T00:55:49Z
status: passed
score: 6/6 must-haves verified
re_verification:
  previous_status: gaps_found
  previous_score: 5/7
  gaps_closed:
    - "User can set and verify WhatsApp phone number"
    - "System sends WhatsApp messages for important notifications"
  gaps_remaining: []
  regressions: []
  deferred:
    - truth: "System makes WhatsApp calls for critical escalations"
      reason: "SC7 deferred per ROADMAP.md - WAHA does not support voice calls"
---

# Phase 3: Schedules & User Preferences Verification Report

**Phase Goal:** On-call schedules resolve current on-call team, users can configure notification channel preferences

**Verified:** 2026-01-29T00:55:49Z

**Status:** PASSED (6/6 active success criteria verified)

**Re-verification:** Yes — after gap closure plans 03-09 and 03-10

## Re-Verification Summary

**Previous Status:** gaps_found (5/7 truths verified)

**Previous Gaps:**
1. WhatsApp verification flow (sendVerificationCode and verifyWhatsApp were placeholders)
2. WhatsApp calling API (deferred per ROADMAP - WAHA does not support voice calls)

**Gap Closure:**
- **03-09-PLAN.md**: Replaced Meta WhatsApp Cloud API with WAHA (self-hosted WhatsApp HTTP API)
- **03-10-PLAN.md**: Implemented WhatsApp verification flow with 6-digit codes

**Gaps Closed:** 2/2 addressable gaps
**Regressions:** 0
**Deferred Items:** 1 (SC7 - WhatsApp calling, documented in ROADMAP)

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | User can create weekly team rotation schedule | ✓ VERIFIED | schedulesRouter.create exists (schedules.ts:214-289), no regressions |
| 2 | User can assign schedule to notification policy step | ✓ VERIFIED | Schedule ID ready for Phase 4 consumption, no regressions |
| 3 | System resolves which team is currently on-call at any given time | ✓ VERIFIED | getCurrentOnCallTeam in resolve.ts:29-35, no regressions |
| 4 | User can swap shifts with one-click shift swap | ✓ VERIFIED | createOverride mutation (schedules.ts:505-570), no regressions |
| 5 | User can configure notification preferences | ✓ VERIFIED | preferences.update mutation (preferences.ts:58-213), no regressions |
| 6 | System sends WhatsApp messages for important notifications | ✓ VERIFIED | **GAP CLOSED:** WAHA integration (client.ts:27-72) + verification flow (preferences.ts:226-394) |
| 7 | ~~System makes WhatsApp calls for critical escalations~~ | DEFERRED | SC7 deferred per ROADMAP.md line 73: "WAHA does not support voice calls" |

**Score:** 6/6 active success criteria verified (1 deferred per roadmap)

### Required Artifacts (Gap Closure Focus)

**Previously Verified (Regression Check):**

All schedule and preference artifacts from previous verification remain substantive and wired:
- ✓ src/server/db/schema/schedules.ts (201 lines, no changes)
- ✓ src/server/db/schema/preferences.ts (124 lines, **added whatsappVerificationCodes table**)
- ✓ src/lib/schedules/resolve.ts (147 lines, no changes)
- ✓ src/server/api/routers/schedules.ts (677 lines, no changes)

**Gap Closure Artifacts (Full 3-Level Verification):**

| Artifact | Status | Lines | Evidence |
|----------|--------|-------|----------|
| **WAHA Integration (Plan 03-09)** |
| src/lib/whatsapp/client.ts | ✓ VERIFIED | 108 | **REPLACED:** Meta Cloud API → WAHA HTTP client. Exports isWhatsAppConfigured (line 6), sendTextMessage (line 27), getWahaSessionStatus (line 77) |
| src/lib/whatsapp/send-message.ts | ✓ VERIFIED | 53 | **REPLACED:** Template messaging → plain text. Exports sendAlertNotification (line 15), sendVerificationMessage (line 40) |
| src/lib/whatsapp/index.ts | ✓ VERIFIED | 10 | **UPDATED:** Exports match new WAHA functions (no template exports) |
| src/env.js | ✓ VERIFIED | - | **REPLACED:** WHATSAPP_* vars → WAHA_API_URL (lines 53, 94) |
| **Verification Flow (Plan 03-10)** |
| src/server/db/schema/preferences.ts | ✓ VERIFIED | 124 | **ADDED:** whatsappVerificationCodes table (lines 97-123) with unique constraint, expiry index |
| src/server/api/routers/preferences.ts | ✓ VERIFIED | 396 | **REPLACED:** Placeholders → working implementations. sendVerificationCode (lines 226-309), verifyWhatsApp (lines 312-394) |

### Key Link Verification (Gap Closure)

**New Links (Plan 03-09 - WAHA):**

| From | To | Via | Status | Evidence |
|------|-----|-----|--------|----------|
| whatsapp/client.ts | WAHA API | HTTP fetch | ✓ WIRED | Line 42: fetch to WAHA_API_URL/api/sendText |
| whatsapp/send-message.ts | whatsapp/client.ts | import sendTextMessage | ✓ WIRED | Line 1: imports sendTextMessage, line 34/51: calls it |
| preferences/resolve.ts | whatsapp/client.ts | import isWhatsAppConfigured | ✓ WIRED | Previous verification confirmed, no changes |

**New Links (Plan 03-10 - Verification):**

| From | To | Via | Status | Evidence |
|------|-----|-----|--------|----------|
| preferences.ts router | whatsapp/send-message.ts | sendVerificationMessage import | ✓ WIRED | Line 16: import, line 290: call with phone and code |
| preferences.ts router | whatsappVerificationCodes table | DB insert/query/delete | ✓ WIRED | Lines 280-287: insert, 322-333: query, 347-350: delete expired, 386-388: delete used |
| sendVerificationCode | sendVerificationMessage | Function call | ✓ WIRED | Line 290-293: calls sendVerificationMessage with phone and code |
| verifyWhatsApp | userNotificationPreferences | Update whatsappVerified | ✓ WIRED | Lines 369-383: updates whatsappVerified to true on success |

### Requirements Coverage

| Requirement | Status | Evidence |
|-------------|--------|----------|
| SCHED-01: Weekly rotation schedules | ✓ SATISFIED | No regressions from previous verification |
| SCHED-02: Assign schedule to policy step | ✓ SATISFIED | No regressions from previous verification |
| SCHED-03: Resolve current on-call | ✓ SATISFIED | No regressions from previous verification |
| SCHED-04: Shift swap | ✓ SATISFIED | No regressions from previous verification |
| PREF-01: Notification preferences | ✓ SATISFIED | No regressions from previous verification |
| PREF-02: WhatsApp messages | ✓ SATISFIED | **GAP CLOSED:** WAHA integration + verification flow complete |
| PREF-03: WhatsApp calls | DEFERRED | Documented in ROADMAP.md line 73 as deferred (WAHA limitation) |

### Anti-Patterns Found

**None.** All placeholder patterns removed:

```bash
# Verified no placeholders remain:
$ grep -c "not yet implemented" src/server/api/routers/preferences.ts
0

# Verified old package removed:
$ grep "@great-detail/whatsapp" package.json
# (no output)

# Verified old env vars removed:
$ grep "WHATSAPP_ACCESS_TOKEN\|WHATSAPP_PHONE_NUMBER_ID" src/env.js
# (no output)
```

### Human Verification Required

#### 1. Schedule Creation and Rotation (Unchanged from Previous)

**Test:** Create a schedule with 3 teams (Team A, B, C), weekly rotation starting now, handoff at 09:00:00 UTC.

**Expected:**
- Schedule created successfully
- getCurrentOnCall returns Team A (first team in rotation)
- After 7 days, getCurrentOnCall returns Team B
- After 14 days, getCurrentOnCall returns Team C
- After 21 days, getCurrentOnCall returns Team A (wraps around)

**Why human:** Requires database access and time progression testing beyond code verification scope.

#### 2. Shift Swap Override (Unchanged from Previous)

**Test:**
1. Create schedule with Team A and Team B
2. Wait until Team A is on-call
3. Create override swapping Team A → Team B for next 24 hours
4. Call getCurrentOnCall

**Expected:**
- getCurrentOnCall returns Team B instead of Team A during override period
- After override expires, returns to normal rotation

**Why human:** Requires testing time-based behavior and database state changes.

#### 3. Notification Channel Resolution (Unchanged from Previous)

**Test:**
1. User sets importantChannel to "whatsapp_message"
2. User provides WhatsApp phone number but doesn't verify
3. Call getChannelForSeverity with severity="important"

**Expected:**
- Returns channel="push" with usedFallback=true
- Fallback reason: "WhatsApp number not verified"

**Why human:** Requires testing fallback logic with actual preference data.

#### 4. WhatsApp Verification Flow (NEW - Gap Closure)

**Test:**
1. Start WAHA container: `docker run -p 3000:3000 devlikeapro/waha`
2. Set env: `WAHA_API_URL=http://localhost:3000`
3. Authenticate session: Visit `http://localhost:3000/api/screenshot` and scan QR code
4. User calls preferences.sendVerificationCode mutation
5. Check WhatsApp for received code
6. User calls preferences.verifyWhatsApp mutation with correct code
7. Check userNotificationPreferences.whatsappVerified flag

**Expected:**
- sendVerificationCode returns { sent: true, message, expiresAt }
- 6-digit code received via WhatsApp message
- verifyWhatsApp returns { verified: true, message }
- whatsappVerified flag is true in database
- Expired codes (>10 min) are rejected
- Invalid codes are rejected
- Used codes are deleted

**Why human:** Requires WAHA container, WhatsApp account, and end-to-end flow testing.

#### 5. WhatsApp Alert Notification (NEW - Gap Closure)

**Test:**
1. Ensure WAHA configured (from Test 4)
2. User has verified WhatsApp number
3. Call sendAlertNotification with alert details
4. Check WhatsApp for received message

**Expected:**
- Message received with format:
  ```
  Alert: {title}
  Severity: {severity}
  Source: {source}
  Time: {timestamp}
  Details: {details}
  ```
- Message is plain text (not template-based)

**Why human:** Requires external WAHA API and real WhatsApp account.

## Gap Closure Analysis

### Gap 1: WhatsApp Verification Flow ✓ CLOSED

**Previous State:**
- sendVerificationCode returned `{ message: "not yet implemented" }`
- verifyWhatsApp returned `{ message: "not yet implemented" }`
- No verification code storage
- No verification logic

**Current State:**
- ✓ whatsappVerificationCodes table with expiry and unique constraint
- ✓ sendVerificationCode generates 6-digit code, stores with 10-min expiry, sends via WAHA
- ✓ verifyWhatsApp validates code, checks expiry, updates whatsappVerified flag
- ✓ Automatic cleanup of expired and used codes
- ✓ Complete error handling (no phone, WhatsApp not configured, expired, invalid)

**Evidence:**
- preferences.ts:29: generateVerificationCode helper
- preferences.ts:226-309: sendVerificationCode full implementation
- preferences.ts:312-394: verifyWhatsApp full implementation
- schema/preferences.ts:97-123: whatsappVerificationCodes table

**Verification:** TypeScript compiles, no placeholder strings, all wiring confirmed

### Gap 2: WhatsApp Calling API - DEFERRED (Not a Gap)

**ROADMAP Decision:** Line 73 explicitly defers SC7: "System makes WhatsApp calls for critical escalations (Deferred: WAHA does not support voice calls)"

**Status:** Not counted as gap - documented deferral per product decision

**Rationale:** WAHA does not support voice calls, only messaging. Would require Meta partner integration which is deferred to v2.

**Impact:** No impact on Phase 3 goal achievement. WhatsApp messaging (SC6) satisfies the core notification requirement.

## Verification Completeness

**Automated Checks:**
- ✓ All required artifacts exist
- ✓ All artifacts are substantive (not stubs)
- ✓ All key links are wired
- ✓ TypeScript compiles successfully
- ✓ No placeholder patterns remain
- ✓ No anti-patterns detected
- ✓ Old dependencies removed
- ✓ Environment variables updated

**Manual Verification:**
- Human verification required for end-to-end flows (WAHA setup, verification flow, message sending)
- Automated checks cannot verify external WAHA API integration
- Time-based schedule resolution requires manual testing

**Confidence Level:** HIGH

All gaps from previous verification have been closed with substantive implementations. Phase 3 goal fully achieved for active success criteria (6/6). One criterion (SC7) deferred per roadmap decision.

---

**Verification completed:** 2026-01-29T00:55:49Z

**Verifier:** Claude (gsd-verifier)

**Next Step:** Phase 3 complete and verified. Ready to proceed to Phase 4 (Notification Policies).
