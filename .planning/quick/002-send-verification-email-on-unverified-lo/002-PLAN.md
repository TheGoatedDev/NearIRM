---
phase: quick
plan: 002
type: execute
wave: 1
depends_on: []
files_modified:
  - src/server/better-auth/config.ts
autonomous: true

must_haves:
  truths:
    - "User with unverified email who tries to log in receives a new verification email"
    - "User is redirected to verify-email page after failed login due to unverified email"
  artifacts:
    - path: "src/server/better-auth/config.ts"
      provides: "sendOnSignIn configuration for email verification"
      contains: "sendOnSignIn: true"
  key_links:
    - from: "src/server/better-auth/config.ts"
      to: "better-auth sign-in flow"
      via: "emailVerification.sendOnSignIn config option"
      pattern: "sendOnSignIn:\\s*true"
---

<objective>
Send a new verification email when a user tries to log in with an unverified email address.

Purpose: Improve UX for users who signed up but never verified their email - they should receive a fresh verification link when they attempt to log in, rather than being stuck with an expired or lost verification email.

Output: Updated better-auth configuration that automatically triggers verification email on sign-in attempt with unverified email.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/server/better-auth/config.ts
@src/app/auth/_components/auth-form.tsx
@src/app/auth/verify-email/page.tsx
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add sendOnSignIn to better-auth email verification config</name>
  <files>src/server/better-auth/config.ts</files>
  <action>
In the `emailVerification` configuration object (around line 57-66), add `sendOnSignIn: true` alongside the existing `sendOnSignUp: true`.

The emailVerification section should look like:

```typescript
emailVerification: {
  sendVerificationEmail: async ({ user, url }) => {
    await sendEmailTemplate({
      to: user.email,
      subject: "Verify your email address",
      template: VerifyEmailEmail({ url }),
    });
  },
  sendOnSignUp: true,
  sendOnSignIn: true,  // <-- ADD THIS LINE
},
```

This enables better-auth's built-in behavior where it automatically calls sendVerificationEmail when a user with an unverified email attempts to sign in. The user will receive a fresh verification link and better-auth will return a 403 error, which the auth-form.tsx already handles by redirecting to /auth/verify-email.
  </action>
  <verify>
1. Run `pnpm typecheck` - should pass with no errors
2. Run `pnpm build` - should complete successfully
3. Verify the config contains `sendOnSignIn: true` via grep
  </verify>
  <done>
better-auth configuration includes sendOnSignIn: true, enabling automatic verification email dispatch when unverified users attempt to log in
  </done>
</task>

</tasks>

<verification>
1. `pnpm typecheck` passes
2. `pnpm build` completes successfully
3. `grep -n "sendOnSignIn" src/server/better-auth/config.ts` shows the new config line
</verification>

<success_criteria>
- sendOnSignIn: true is present in emailVerification config
- Build and typecheck pass
- No changes needed to auth-form.tsx (it already handles the 403 by redirecting to verify-email page)
</success_criteria>

<output>
After completion, create `.planning/quick/002-send-verification-email-on-unverified-lo/002-SUMMARY.md`
</output>
