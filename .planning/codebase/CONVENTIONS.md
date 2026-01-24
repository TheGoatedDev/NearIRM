# Coding Conventions

**Analysis Date:** 2026-01-24

## Naming Patterns

**Files:**
- Component files: PascalCase with `.tsx` extension (e.g., `AlertsSection.tsx`)
- Server API route files: kebab-case (e.g., `[...all]`, `[trpc]`)
- Utility files: camelCase with semantic suffix (e.g., `auth-helpers.ts`, `test-data.ts`, `db-helpers.ts`)
- Database schema files: kebab-case (e.g., `better-auth.ts`, `alerts.ts`)
- Email template files: kebab-case with `-email` suffix (e.g., `verify-email-email.tsx`, `trial-expired-email.tsx`)

**Functions:**
- Public functions: camelCase (e.g., `createAlert`, `handleSendAlert`, `getVerificationToken`)
- Async functions: camelCase with full async/await syntax (e.g., `waitForVerificationToken`)
- Handler functions: prefix with `handle` (e.g., `handleCreateAlert`, `handlePasswordSubmit`)
- Getter functions: prefix with `get` (e.g., `getTestDb`, `getVerificationToken`)
- Creator functions: prefix with `create` (e.g., `createTestUser`, `createVerificationToken`)
- Cleanup functions: prefix with `cleanup` (e.g., `cleanupTestUser`)
- Validator functions: prefix with `require` or `is` (e.g., `requireOrgMember`, `isUserVerified`)

**Variables:**
- State variables: camelCase (e.g., `alertTitle`, `alertBody`, `alertSeverity`)
- Constants: UPPER_SNAKE_CASE (e.g., `STANDARD_TEST_USER`)
- Type/schema constants: camelCase (e.g., `severityOptions`, `severityColors`, `severityDescriptions`)
- Private/internal variables: leading underscore for truly private (e.g., `_config`)

**Types:**
- Interfaces: PascalCase with `Interface` suffix optional (e.g., `AlertsSectionProps`)
- Type aliases: PascalCase (e.g., `AuthMode = "signin" | "signup" | "magic-link"`)
- Union types: PascalCase enum-like (e.g., `TokenType = "email-verification" | "password-reset" | "magic-link"`)
- Zod schemas: camelCase with `Schema` suffix (e.g., `alertSeveritySchema`)

## Code Style

**Formatting:**
- Formatter: Biome v2.3.11 (configured in `biome.jsonc`)
- Auto-format enabled for JavaScript, TypeScript, CSS, and HTML
- Line length: 100 characters (enforced by Biome)
- Indentation: Tabs (Biome default)

**Linting:**
- Linter: Biome with recommended rules enabled
- Import organization: `organizeImports` enabled to auto-sort imports
- CSS utility classes: `useSortedClasses` enforced for `clsx`, `cva`, `cn` functions
- Tailwind directives enabled in CSS parser

**Biome Configuration:**
- VCS integration: Git-aware (respects `.gitignore`)
- Formatter assist actions enabled with source code organization
- Nursery rules: `useSortedClasses` set to warn level with safe fixes

## Import Organization

**Order:**
1. Node.js/environment imports (`import path from "node:path"`)
2. External library imports (React, Next.js, third-party packages)
3. Internal server imports (`@/server/*`)
4. Internal client imports (`@/trpc/*`, `@/components/*`, `@/lib/*`)
5. Local relative imports

**Path Aliases:**
- `@/*` maps to `./src/*` as defined in `tsconfig.json`
- Use path aliases consistently across all imports

**Actual Pattern Observed:**
```typescript
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, devices } from "@playwright/test";
import { useState } from "react";
import { api } from "@/trpc/react";
import { Button } from "@/components/ui/button";
```

## Error Handling

**Patterns:**
- Server-side errors use `TRPCError` from `@trpc/server` with appropriate error codes (e.g., `"UNAUTHORIZED"`, `"FORBIDDEN"`)
- Error codes are lowercase strings matching tRPC conventions
- Custom error messages provided as second parameter to `TRPCError`
- Client-side errors stored in state (e.g., `const [error, setError] = useState<string | null>(null)`)
- Error UI: styled with `bg-destructive/10` background and `text-destructive` text

**Error Handling Examples:**

Server (routers in `src/server/api/routers/`):
```typescript
// From org-guard.ts
if (!ctx.session?.user?.id) {
  throw new TRPCError({ code: "UNAUTHORIZED" });
}

throw new TRPCError({
  code: "FORBIDDEN",
  message: "This organization requires an active subscription...",
});
```

Client (React components):
```typescript
// From auth-form.tsx
if (result.error) {
  setError(result.error.message ?? "Signup failed");
  return;
}

const result = await authClient.signUp.email({ ... });
setIsLoading(false);
if (result.error) {
  setError(result.error.message ?? "Signup failed");
}
```

Try-catch for background operations:
```typescript
// From delivery.ts
try {
  // operation
} catch (error) {
  const message = error instanceof Error ? error.message : "Delivery failed";
  // handle
}
```

## Logging

**Framework:** Console-based logging (no structured logging library)

**Patterns:**
- Development and setup: `console.log()` for informational messages
- Errors: `console.error()` for error conditions
- tRPC procedures: Automatic timing middleware logs all procedure calls with `[TRPC] {path} took {ms}ms to execute`
- Setup/teardown: Emoji prefixes for visual clarity (✅, ❌, 🚀, 📊, 🌐, ⏳, ✨)

**Examples:**
```typescript
// From trpc.ts
console.log(`[TRPC] ${path} took ${end - start}ms to execute`);

// From global-setup.ts
console.log("✅ Found DATABASE_URL");
console.error("❌ Failed to start E2E environment:", error);
```

## Comments

**When to Comment:**
- JSDoc comments for exported functions (especially utility functions and handlers)
- Complex logic requiring explanation (e.g., token storage patterns in auth-helpers.ts)
- Important implementation details (e.g., Better Auth behavior quirks)
- TODO/FIXME comments for known issues (avoid excessive use)

**JSDoc/TSDoc:**
- Use for public exported functions
- Include `@param` for parameters
- Include `@returns` for return types (especially when not obvious)
- Include summary line at top
- Example from `auth-helpers.ts`:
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
): Promise<string | null> { ... }
```

## Function Design

**Size:** Favor smaller, single-responsibility functions
- Mutation handlers: 10-20 lines typical (e.g., `handleCreateAlert`)
- Query handlers: 15-30 lines typical
- Utilities: 20-50 lines typical
- Large functions break into smaller helpers

**Parameters:**
- Prefer object parameters for functions with multiple arguments
- Use destructuring in function signatures
- Type all parameters explicitly
- Example: `function createVerificationToken(email: string, type: TokenType, expiresInSeconds = 600)`

**Return Values:**
- Explicit return types required for all public functions
- Promise-based returns for async operations
- Nullable returns use `| null` union type
- Generic return types for query results (e.g., `Promise<User[]>`)

## Module Design

**Exports:**
- Named exports preferred over default exports
- One component per file (e.g., `AlertsSection` in `alerts-section.tsx`)
- Utility functions as named exports from utility files
- Use `export function` instead of `export const`

**Barrel Files:**
- Not observed in this codebase
- Components imported directly from their files

**Component Structure:**
- Client components use `"use client"` directive at top
- Props defined as interface with suffix `Props` (e.g., `AlertsSectionProps`)
- Components as named exports matching filename
- Example:
```typescript
interface AlertsSectionProps {
  organizationId: string;
  onSelectAlert?: (alertId: string) => void;
}

export function AlertsSection({ organizationId, onSelectAlert }: AlertsSectionProps) {
  // component body
}
```

## TypeScript Configuration

**Strict Mode:** Enabled with all strictness options
- `strict: true`
- `noUncheckedIndexedAccess: true`
- `checkJs: true` - JavaScript files also type-checked
- All types must be explicitly defined

**Module Resolution:** `"moduleResolution": "Bundler"` for Next.js compatibility

**JSX:** `"jsx": "react-jsx"` for modern React 17+ syntax (no need to import React)

---

*Convention analysis: 2026-01-24*
