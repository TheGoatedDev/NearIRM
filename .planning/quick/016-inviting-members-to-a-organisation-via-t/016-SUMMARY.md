---
phase: 016-fix-org-invite
plan: 01
subsystem: organization-management
tags: [better-auth, invitations, email, members]

dependencies:
  requires: [17-03-plan-management-ui]
  provides: [working-invitation-flow, invitation-email, accept-page]
  affects: []

tech-stack:
  added: []
  patterns: [email-templates, suspense-boundaries, invitation-flow]

key-files:
  created:
    - src/emails/invitation-email.tsx
    - src/app/(dashboard)/dashboard/accept-invitation/page.tsx
  modified:
    - src/server/better-auth/config.ts
    - src/app/(dashboard)/dashboard/settings/members/page.tsx

decisions:
  - id: invitation-email-pattern
    choice: Follow magic-link-email.tsx pattern with BaseEmail component
    context: Consistency with existing email templates
    alternatives: [custom-email-layout]
    rationale: Maintains consistent branding and reduces duplication

  - id: accept-page-suspense
    choice: Wrap useSearchParams in Suspense boundary
    context: Next.js App Router requirement for dynamic search params
    alternatives: [server-component-with-searchparams-prop]
    rationale: Client-side invitation acceptance requires auth client methods

  - id: pending-invitations-display
    choice: Show pending invitations on members page below members list
    context: Centralize member management in single page
    alternatives: [separate-invitations-page]
    rationale: Low volume of invitations, better UX to see everything in one place

metrics:
  duration: 3.1min
  tasks: 2
  commits: 2
  completed: 2026-02-07
---

# Quick Task 016: Fix Organization Member Invitations

**One-liner:** Working end-to-end invitation flow with email delivery, accept/decline UI, and pending invitation management.

## What Changed

Organization member invitations were created in the database but completely non-functional - no email was sent, and invitees had no way to accept. Fixed all three missing pieces:

1. **Invitation Email Template** - Created `invitation-email.tsx` following the established magic-link pattern with BaseEmail component. Shows org name, inviter name, role, and accept link with 48-hour expiration notice.

2. **sendInvitationEmail Callback** - Wired up the BetterAuth organization plugin's email callback. Generates accept URL (`/dashboard/accept-invitation?id={invitationId}`) and sends templated email using existing sendEmailTemplate utility.

3. **Accept Invitation Page** - New route at `/dashboard/accept-invitation` that:
   - Fetches invitation details by ID from URL params
   - Shows org name and role before user commits
   - Handles accept (joins org, redirects to dashboard)
   - Handles decline (rejects invitation, redirects to dashboard)
   - Error states for expired, not found, wrong recipient

4. **Pending Invitations UI** - Enhanced members settings page with:
   - Separate card showing pending invitations below members list
   - Displays invitee email, role, and "Pending" badge
   - Cancel button per invitation with confirmation dialog
   - Auto-refreshes after any invitation action

## Task Commits

| Task | Description | Commit | Files |
|------|-------------|--------|-------|
| 1 | Add invitation email and sendInvitationEmail callback | 86464bd | invitation-email.tsx, better-auth/config.ts |
| 2 | Add accept-invitation page and pending invitations UI | df2fbe9 | accept-invitation/page.tsx, members/page.tsx |

## Deviations from Plan

None - plan executed exactly as written.

## Must-Haves Status

All 4 truths verified:

- ✅ Invited user receives an email with a link to accept the invitation
- ✅ Invited user can click the link and accept/reject the invitation
- ✅ Accepted invitation adds user as org member and they see the org
- ✅ Pending invitations are visible on the members settings page

All 3 artifacts created:

- ✅ `src/emails/invitation-email.tsx` - Invitation email template
- ✅ `src/server/better-auth/config.ts` - Contains sendInvitationEmail callback
- ✅ `src/app/(dashboard)/dashboard/accept-invitation/page.tsx` - Accept invitation UI

All 3 key links established:

- ✅ BetterAuth config → invitation-email.tsx (sendInvitationEmail renders template)
- ✅ Invitation email → /dashboard/accept-invitation (accept link URL)
- ✅ Accept page → authClient.organization.acceptInvitation (API call on user action)

## Technical Implementation

**Email Flow:**
- BetterAuth inviteMember creates DB record → triggers sendInvitationEmail callback
- Callback generates accept URL with invitation ID
- Sends email via SMTP using existing sendEmailTemplate utility
- Email includes org name, inviter name, role, and accept link

**Accept Flow:**
- User clicks link → accept-invitation page loads
- Fetches invitation details via authClient.organization.getInvitation
- Shows confirmation UI with org/role details
- Accept button → authClient.organization.acceptInvitation → BetterAuth adds member → redirects to dashboard
- Decline button → authClient.organization.rejectInvitation → redirects to dashboard

**UI Components:**
- Accept page uses Suspense boundary (required for useSearchParams in App Router)
- Card-based layout consistent with existing settings pages
- Error states for expired, not found, wrong recipient scenarios
- Loading states with Skeleton components

**Members Page Enhancements:**
- Fetches pending invitations via authClient.organization.listInvitations
- Filters to status="pending" only
- Shows in separate card below members list
- Cancel button → authClient.organization.cancelInvitation → refreshes list
- Confirmation dialog before cancellation

## Next Phase Readiness

**Production Readiness:**
- ✅ All invitation flows working end-to-end
- ✅ Email delivery configured (uses existing SMTP setup)
- ✅ Error handling for all edge cases
- ✅ Type-safe with proper TypeScript interfaces
- ✅ Consistent UI/UX with existing pages

**Known Limitations:**
- None - feature is complete and production-ready

**Recommendations:**
- Consider adding invitation expiry UI indicator (currently emails say 48 hours but no countdown shown)
- Could add resend invitation feature for expired invitations
- May want to track who sent each invitation (BetterAuth provides inviter.user but not displayed)

## Self-Check: PASSED

All created files exist:
- ✅ src/emails/invitation-email.tsx
- ✅ src/app/(dashboard)/dashboard/accept-invitation/page.tsx

All commits exist:
- ✅ 86464bd
- ✅ df2fbe9
