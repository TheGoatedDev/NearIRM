# Environment Variables

**Created:** 2026-02-01
**Last Updated:** 2026-02-01

<overview>
## Overview

Environment variables are managed through t3-env (@t3-oss/env-nextjs) which provides runtime validation and type safety. Variables are split between server-only and client (NEXT_PUBLIC_) schemas.

</overview>

<current_state>
## Current State

- **Library**: @t3-oss/env-nextjs with Zod validation
- **Config File**: `src/env.js`
- **Server Variables**: Database, SMTP, Redis, Stripe secrets, API keys
- **Client Variables**: Public keys, app URL, Turnstile site key
- **Validation**: Runs at build time and runtime, can skip with SKIP_ENV_VALIDATION

</current_state>

<rules>
## Rules/Conventions

- **Always use t3 env**: Import from `@/env` and use `env.VARIABLE_NAME` instead of `process.env.VARIABLE_NAME`
  - Provides type safety and validation
  - Ensures consistent access patterns
  - Example: `env.NEXT_PUBLIC_APP_URL` not `process.env.NEXT_PUBLIC_APP_URL`
- **Public variables**: Prefix with `NEXT_PUBLIC_` for client-accessible values
- **App URL**: Use `NEXT_PUBLIC_APP_URL` for sitemap, robots, metadata, JSON-LD
  - Defaults to `http://localhost:3000` in development
  - Required in production (set via Coolify)
- **Optional variables**: Mark with `.optional()` if the app should run without them
- **Secrets**: Never expose server variables to client (no NEXT_PUBLIC_ prefix)
- **Defaults**: Use `.default()` for sensible development defaults
- **dotenv**: Only load on server side (`typeof window === "undefined"` check in env.js)

</rules>

<related_files>
## Related Files

### Configuration
- `src/env.js` - Environment schema and validation

### Usage Examples
- `src/app/layout.tsx` - metadataBase using env.NEXT_PUBLIC_APP_URL
- `src/app/sitemap.ts` - Sitemap URLs using env.NEXT_PUBLIC_APP_URL
- `src/app/robots.ts` - Robots sitemap URL using env.NEXT_PUBLIC_APP_URL
- `src/app/(public)/page.tsx` - JSON-LD structured data URLs

</related_files>

<integration_points>
## Integration Points

- **Coolify**: Production env vars set in application settings
- **Local Dev**: Use `.env` file (gitignored)
- **Build**: Validated at build time unless SKIP_ENV_VALIDATION=true

</integration_points>
