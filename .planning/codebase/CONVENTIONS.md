# Coding Conventions

**Analysis Date:** 2026-02-24

## Naming Patterns

**Files:**
- `camelCase.ts` - Utility files, hooks, helpers
- `PascalCase.tsx` - React components
- `index.ts` - Barrel export files
- `*.test.ts` / `*.spec.ts` - Test files (co-located with source)
- Examples: `src/lib/utils.ts`, `src/components/ui/button.tsx`, `src/server/alerts/acknowledge.ts`

**Functions:**
- `camelCase` for all exported and internal functions
- Prefix with verb: `get`, `fetch`, `create`, `update`, `delete`, `is`, `has`, `validate`
- Examples: `getCurrentOnCallTeam()`, `getScheduleResolution()`, `validateAckToken()`, `acknowledgeAlert()`

**Variables:**
- `camelCase` for local variables and constants
- Uppercase with underscores for module-level constants: `const DEFAULT_RE_ESCALATION_TIMEOUT_MINUTES = 30`
- Boolean variables/functions prefixed with `is`, `has`, `can`: `isActive`, `hasOverride`, `canAccess`

**Types:**
- `PascalCase` for all type/interface names
- Interfaces preferred over types for objects: `interface TestContext { ... }`
- Generic parameters use single uppercase letters or descriptive names: `<T>`, `<E extends Error>`
- Examples: `interface AcknowledgeResult`, `interface TransactionResult`, `type Session`

## Code Style

**Formatting:**
- Biome formatter enforces consistency (not Prettier/ESLint)
- 2-space indentation
- Run `pnpm check:write` to auto-fix formatting issues
- Line length: no hard limit, but keep readable (typically <100 chars)

**Linting:**
- Biome linter with recommended rules enabled
- Sorted imports enforced via `source.organizeImports`
- Sorted Tailwind classes via `useSortedClasses` (warn level)
- Functions: `clsx`, `cva`, `cn` - classes must be sorted alphabetically
- Example: `cn("flex items-center justify-center gap-2 py-4 px-6")` not `cn("py-4 px-6 flex items-center gap-2 justify-center")`

## Import Organization

**Order (enforced by Biome):**

1. External packages: `import { z } from "zod"`, `import React from "react"`
2. Relative imports: `import { db } from "@/server/db"`, `import { cn } from "@/lib/utils"`
3. Type imports: `import type { Session } from "@/server/better-auth/config"`
4. Grouped by domain: API, server, lib, components

**Path Aliases:**
- `@/*` maps to `./src/*` (configured in `tsconfig.json`)
- Always use `@/` for imports within the app, never relative imports like `../../../`
- Examples:
  - `import { api } from "@/trpc/react"`
  - `import { db } from "@/server/db"`
  - `import { logger } from "@/lib/logger"`

## Error Handling

**Pattern: Result Objects**

Use explicit result types with `success` boolean and optional `error` field:

```typescript
interface AcknowledgeResult {
  success: boolean;
  error?: string;
}

export async function acknowledgeAlert(alertId: string, userId: string): Promise<AcknowledgeResult> {
  try {
    // ... logic
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
```

**Pattern: tRPC Errors**

Use `TRPCError` with appropriate error codes for API endpoints:

```typescript
import { TRPCError } from "@trpc/server";

if (!alert) {
  throw new TRPCError({
    code: "NOT_FOUND",
    message: "Alert not found",
  });
}

if (!membership) {
  throw new TRPCError({
    code: "FORBIDDEN",
    message: "You do not have access to this alert",
  });
}
```

**Pattern: Transactions for Atomic Operations**

Use Prisma transactions (`$transaction`) for multi-step database operations:

```typescript
await db.$transaction([
  db.alert.update({ ... }),
  db.escalation.update({ ... }),
]);
```

## Logging

**Framework:** Pino (via `@/lib/logger`)

**Pattern:**

```typescript
import { logger } from "@/lib/logger";

logger.info("message", { context: "value" });
logger.warn("warning message", { error: err });
logger.error("error message", error);
```

**When to Log:**
- Worker startup/shutdown: `logger.info("[WORKER] Started notification worker")`
- Database operations: Log query count, timing
- External API calls: Log requests/responses
- Errors: Always log with context
- Never log sensitive data (passwords, tokens, API keys)

## Comments

**When to Comment:**
- Complex algorithms or business logic (e.g., schedule rotation calculations)
- Non-obvious edge cases: "DST transition handled via timezone conversion"
- Section headers for large functions: `// ============================================================================`
- Caveats: "Deferred import to avoid circular dependency with resolve.ts"
- Rationale for workarounds: "Re-escalation scheduled after timeout because unresolved alerts re-notify"

**JSDoc/TSDoc:**
- Document exported functions with JSDoc blocks
- Include `@param`, `@returns` for public APIs
- Example:
```typescript
/**
 * Get the most recent verification token for an email.
 *
 * @param email - The email address to look up
 * @param type - The type of token (used for filtering if multiple exist)
 * @returns The token string or null if not found
 */
export async function getVerificationToken(
  email: string,
  type?: TokenType,
): Promise<string | null>
```

## Function Design

**Size:** Keep functions under 100 lines when possible. Larger functions should be broken into helpers.

**Parameters:**
- Prefer object parameters for >2 args to avoid positional confusion
- Use destructuring in function signature:
```typescript
export async function createAlert({
  organizationId,
  summary,
  severity
}: AlertInput): Promise<Alert>
```

**Return Values:**
- Always specify return type explicitly (TypeScript strict mode requirement)
- Use `Promise<T>` for async functions
- Use result objects for operations that may fail: `Promise<AcknowledgeResult>`
- Use `null` for "not found" cases; throw TRPCError for access denied

## Module Design

**Exports:**
- One primary export per file when possible
- Export types alongside implementations
- Example: `src/server/alerts/acknowledge.ts` exports `acknowledgeAlert()` function and `AcknowledgeResult` type

**Barrel Files:**
- Use `index.ts` for re-exporting related items
- Example: `src/server/api/routers/index.ts` exports all router modules
- Biome auto-organizes imports in barrel files

## TypeScript Patterns

**Strict Mode Features Used:**
- `strict: true` - All strict checks enabled
- `noUncheckedIndexedAccess: true` - Prevent unsafe array access
- `verbatimModuleSyntax: true` - Explicit import/export types

**Type Assertions to Avoid:**
- Never use `as unknown as T` or bare `as T` - this bypasses type safety
- Use type guards and narrowing instead:
```typescript
// BAD
const policy = result as unknown as NotificationPolicy;

// GOOD
if (!policy) throw new TRPCError({ code: "NOT_FOUND" });
// policy is now narrowed to NotificationPolicy
```

**Generated Types:**
- Zod schemas auto-generated from Prisma schema to `src/lib/schemas/generated/`
- Regenerate via `pnpm db:generate` after schema changes
- Import validation schemas: `import { alertSchema } from "@/lib/schemas/generated"`

## Multi-Tenancy Pattern

**Organization Scoping:**
- All domain entities scoped by `organizationId`
- tRPC `orgGuard` middleware validates org membership before queries/mutations
- Always include `organizationId` in input for org-scoped procedures:
```typescript
export const orgGuard = protectedProcedure
  .input(z.object({
    organizationId: z.string().min(1),
    // ... other fields
  }))
  .use(async ({ ctx, input, next }) => {
    // Verify membership
    // ...
  })
```

## Database Access Pattern

**Prisma Client:**
- Imported from `@/server/db` with pre-configured extensions
- Includes CUID2 auto-generation for ID fields
- Use include/select for relations instead of N+1 queries
- Example:
```typescript
const alert = await db.alert.findFirst({
  where: { id: input.id, organizationId: input.organizationId },
  include: {
    escalations: {
      include: { policy: true }
    }
  }
});
```

## Environment Validation

**Pattern:**
- All env vars validated at build time via `src/env.js`
- Uses `@t3-oss/env-nextjs` with Zod schemas
- Access validated env: `import { env } from "@/env"`
- Example:
```typescript
const alertsApiUrl = env.ALERTS_API_URL;  // Type-safe, validated at build time
```
