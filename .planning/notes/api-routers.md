# API Routers

**Created:** 2026-01-29
**Last Updated:** 2026-01-29

<overview>
## Overview

API Routers provides tRPC endpoints for all domain resources with organization scoping and subscription enforcement. All routes require authentication via Better-Auth sessions and validate organization membership.

</overview>

<current_state>
## Current State

- **Router Count**: 8 domain routers
  - `alert` - Alert CRUD and lifecycle operations
  - `delivery` - Notification delivery status
  - `integrations` - Webhook integration management
  - `policies` - Notification policies and escalation steps
  - `preferences` - User notification preferences
  - `schedules` - On-call schedule management
  - `target` - Target resolution helpers
  - `teams` - Team and member management
- **Auth**: Better-Auth sessions via cookies
- **Organization Scoping**: All routes require organizationId and verify membership
- **Subscription Enforcement**: Write operations check active subscription or trial

</current_state>

<rules>
## Rules/Conventions

- **orgGuard Middleware**: All organization-scoped routes MUST use orgGuard (validates membership)
- **Subscription on Writes**: Write operations use orgGuardWithSubscription (monetization at API layer)
- **Business Logic Delegation**: Routers call business layer functions, don't contain logic directly
- **Input Validation**: All inputs validated with Zod schemas
- **Error Codes**: Use TRPCError with appropriate codes (UNAUTHORIZED, FORBIDDEN, NOT_FOUND)
- **Membership Verification**: Every endpoint verifies user is member of the organization
- **Type Safety**: AppRouter type exported for client inference

</rules>

<related_files>
## Related Files

### Infrastructure
- `src/server/api/root.ts` - Root router combining all domain routers
- `src/server/api/trpc.ts` - tRPC setup, context creation, procedure definitions
- `src/server/api/routers/org-guard.ts` - Organization membership and subscription middleware

### Domain Routers
- `src/server/api/routers/alert.ts` - Alert operations
- `src/server/api/routers/delivery.ts` - Notification delivery tracking
- `src/server/api/routers/integrations.ts` - Webhook integration CRUD
- `src/server/api/routers/policies.ts` - Policy and escalation step management
- `src/server/api/routers/preferences.ts` - User notification preferences
- `src/server/api/routers/schedules.ts` - Schedule and rotation management
- `src/server/api/routers/target.ts` - Target resolution
- `src/server/api/routers/teams.ts` - Team and member management

### Utilities
- `src/server/api/utils/subscription-helpers.ts` - Subscription status helpers

</related_files>
