# Authentication

**Created:** 2026-01-29
**Last Updated:** 2026-01-29

<overview>
## Overview

Authentication uses Better-Auth with organization plugin, Stripe subscriptions, email/password, magic links, and 30-day free trials. Provides multi-tenant organization support with subscription-based access control.

</overview>

<current_state>
## Current State

- **Auth Library**: Better-Auth with Drizzle adapter
- **Methods**:
  - Email + password (min 8 chars, email verification required)
  - Magic links (10-minute expiry)
- **Multi-tenancy**: Organization plugin with member roles (owner, admin, member)
- **Subscriptions**: Stripe integration with customer per organization
- **Plans**: basic and pro with 30-day free trials
- **Emails**: Custom templates for verification, magic link, password reset, trial start/expired

</current_state>

<rules>
## Rules/Conventions

- **First Org Free**: First organization creation always allowed (user starts trial via UI)
- **Additional Orgs**: Require active subscription on existing org
- **ID Generation**: Use cuid2 for all auth-related IDs (custom generateId)
- **Password Hashing**: Custom hash/verify functions in password.ts
- **Email Verification**: Required before full access
- **Trial Hooks**: Send emails on trial start, end, and expiration
- **Customer Type**: Stripe customers linked to organization (not user)
- **Session Type**: Export Session type for type inference across app

</rules>

<related_files>
## Related Files

### Better-Auth Config
- `src/server/better-auth/config.ts` - Main auth configuration with plugins
- `src/server/better-auth/server.ts` - Server-side auth instance
- `src/server/better-auth/client.ts` - Client-side auth hooks
- `src/server/better-auth/index.ts` - Module exports

### Utilities
- `src/server/utils/password.ts` - Password hashing/verification

### Email Templates
- `src/emails/verify-email-email.tsx` - Email verification template
- `src/emails/magic-link-email.tsx` - Magic link template
- `src/emails/password-reset-email.tsx` - Password reset template
- `src/emails/trial-started-email.tsx` - Trial start notification
- `src/emails/trial-expired-email.tsx` - Trial expiration notification

### Schema
- `src/server/db/schema/better-auth.ts` - Auth tables (user, session, organization, member, subscription)

</related_files>
