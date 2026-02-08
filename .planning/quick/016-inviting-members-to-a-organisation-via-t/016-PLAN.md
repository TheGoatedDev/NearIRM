---
phase: 016-fix-org-invite
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/server/better-auth/config.ts
  - src/emails/invitation-email.tsx
  - src/app/(dashboard)/dashboard/accept-invitation/page.tsx
  - src/app/(dashboard)/dashboard/settings/_components/member-list.tsx
  - src/app/(dashboard)/dashboard/settings/members/page.tsx
autonomous: true

must_haves:
  truths:
    - "Invited user receives an email with a link to accept the invitation"
    - "Invited user can click the link and accept/reject the invitation"
    - "Accepted invitation adds user as org member and they see the org"
    - "Pending invitations are visible on the members settings page"
  artifacts:
    - path: "src/emails/invitation-email.tsx"
      provides: "Invitation email template"
    - path: "src/server/better-auth/config.ts"
      provides: "sendInvitationEmail callback in organization plugin"
      contains: "sendInvitationEmail"
    - path: "src/app/(dashboard)/dashboard/accept-invitation/page.tsx"
      provides: "Accept invitation UI page"
  key_links:
    - from: "src/server/better-auth/config.ts"
      to: "src/emails/invitation-email.tsx"
      via: "sendInvitationEmail callback renders and sends template"
      pattern: "sendInvitationEmail"
    - from: "src/emails/invitation-email.tsx"
      to: "/dashboard/accept-invitation"
      via: "accept link URL in email"
      pattern: "accept-invitation"
    - from: "src/app/(dashboard)/dashboard/accept-invitation/page.tsx"
      to: "authClient.organization.acceptInvitation"
      via: "API call on user action"
      pattern: "acceptInvitation"
---

<objective>
Fix organization member invitations - invitations are created in the database but no email is sent and there is no UI for accepting them.

Purpose: The invite member flow is completely broken. Three pieces are missing:
1. The BetterAuth organization plugin has no `sendInvitationEmail` callback configured, so invitations silently succeed without notifying the invitee.
2. There is no invitation email template.
3. There is no accept-invitation page where invited users can accept/reject.

Output: Working end-to-end invitation flow: invite -> email -> accept page -> member added.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/server/better-auth/config.ts (organization plugin - missing sendInvitationEmail)
@src/server/better-auth/client.ts (authClient with organizationClient plugin)
@src/app/(dashboard)/dashboard/settings/_components/invite-member-dialog.tsx (existing invite dialog - works, calls authClient.organization.inviteMember)
@src/app/(dashboard)/dashboard/settings/_components/member-list.tsx (existing member list)
@src/app/(dashboard)/dashboard/settings/members/page.tsx (members settings page)
@src/emails/magic-link-email.tsx (reference for email template pattern)
@src/emails/components/base-email.tsx (shared email layout component)
@src/server/notifications/senders.ts (sendEmailTemplate utility)
@src/server/db/schema/better-auth.ts (invitation table schema exists and is correct)
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create invitation email template and wire sendInvitationEmail callback</name>
  <files>
    src/emails/invitation-email.tsx
    src/server/better-auth/config.ts
  </files>
  <action>
1. Create `src/emails/invitation-email.tsx` following the pattern in `magic-link-email.tsx`:
   - Use BaseEmail component for consistent styling
   - Props: `{ organizationName: string; inviterName: string; role: string; acceptUrl: string }`
   - Content: "{inviterName} has invited you to join {organizationName} as a {role}."
   - Primary CTA button: "Accept Invitation" linking to `acceptUrl`
   - Footer: "This invitation expires in 48 hours. If you did not expect this, you can ignore it."

2. In `src/server/better-auth/config.ts`, add `sendInvitationEmail` to the `organization()` plugin options:
   - Import `sendEmailTemplate` from `@/server/notifications/senders`
   - Import `InvitationEmail` from `@/emails/invitation-email`
   - Add the callback after `allowUserToCreateOrganization` and before `organizationHooks`:
     ```
     sendInvitationEmail: async (data) => {
       const acceptUrl = `${env.BETTER_AUTH_URL}/dashboard/accept-invitation?id=${data.id}`;
       await sendEmailTemplate({
         to: data.email,
         subject: `You've been invited to join ${data.organization.name}`,
         template: InvitationEmail({
           organizationName: data.organization.name,
           inviterName: data.inviter.user.name,
           role: data.role ?? "member",
           acceptUrl,
         }),
       });
     },
     ```
   - The callback receives `{ id, role, email, organization, inviter: { ...member, user }, invitation }` from BetterAuth.
  </action>
  <verify>
    TypeScript compiles without errors: `npx tsc --noEmit` (or check the relevant files).
    Verify `sendInvitationEmail` appears in the organization plugin config.
  </verify>
  <done>
    Organization plugin has sendInvitationEmail configured. Invitation email template exists and renders correctly.
  </done>
</task>

<task type="auto">
  <name>Task 2: Create accept-invitation page and show pending invitations on members page</name>
  <files>
    src/app/(dashboard)/dashboard/accept-invitation/page.tsx
    src/app/(dashboard)/dashboard/settings/members/page.tsx
  </files>
  <action>
1. Create `src/app/(dashboard)/dashboard/accept-invitation/page.tsx`:
   - "use client" component
   - Read `id` from URL search params using `useSearchParams()`
   - On mount, call `authClient.organization.getInvitation({ query: { id } })` to fetch invitation details
   - Display: "You've been invited to join {orgName} as a {role}"
   - Two buttons: "Accept" and "Decline"
   - "Accept" calls `authClient.organization.acceptInvitation({ invitationId: id })`, then on success toast and redirect to `/dashboard` (the org is auto-set as active by BetterAuth)
   - "Decline" calls `authClient.organization.rejectInvitation({ invitationId: id })`, then toast and redirect to `/dashboard`
   - Handle error states: expired invitation, already accepted, not logged in (redirect to login with return URL), wrong email (show error from BetterAuth "YOU_ARE_NOT_THE_RECIPIENT")
   - Use Card component for layout, consistent with existing pages
   - Wrap in Suspense boundary since useSearchParams requires it in Next.js app router

2. Update `src/app/(dashboard)/dashboard/settings/members/page.tsx` to show pending invitations:
   - After fetching fullOrg, also call `authClient.organization.listInvitations({ query: { organizationId: activeOrg.id } })` to get pending invitations
   - Below the MemberList, add a "Pending Invitations" section (only if there are pending invitations)
   - For each pending invitation, show: email, role badge, and a "Cancel" button
   - Cancel button calls `authClient.organization.cancelInvitation({ invitationId: inv.id })` and refreshes
   - Filter to only show invitations with status "pending"
  </action>
  <verify>
    TypeScript compiles without errors.
    Navigate to `/dashboard/settings/members`, click "Invite Member", enter an email, submit. Verify toast says "Invitation sent". Check pending invitations section appears.
    Navigate to `/dashboard/accept-invitation?id={invitation_id}` and verify the page loads with invitation details.
  </verify>
  <done>
    Accept invitation page exists and handles accept/reject flows. Members page shows pending invitations with cancel ability. Full invite flow works end-to-end.
  </done>
</task>

</tasks>

<verification>
1. Invite a member via Settings -> Members -> Invite Member
2. Verify invitation email is sent (check SMTP logs or email inbox)
3. Email contains correct org name, inviter name, and accept link
4. Clicking accept link goes to accept-invitation page
5. Accepting invitation adds user as member (visible in members list)
6. Pending invitations section shows on members page with cancel option
7. Cancelling a pending invitation removes it from the list
</verification>

<success_criteria>
- Inviting a member sends an email to the invitee
- Email contains a working accept link to /dashboard/accept-invitation?id=xxx
- Accept page allows accepting or declining the invitation
- Accepting makes the user a member of the organization
- Members settings page shows pending invitations with cancel buttons
- All TypeScript compiles cleanly
</success_criteria>

<output>
After completion, create `.planning/quick/016-inviting-members-to-a-organisation-via-t/016-SUMMARY.md`
</output>
