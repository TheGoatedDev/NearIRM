# Umami Analytics Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Inject the Umami analytics script into all pages via the root Next.js layout.

**Architecture:** Add two optional `NEXT_PUBLIC_*` env vars to `src/env.js`, then conditionally render a `<Script>` tag in `src/app/layout.tsx`. The script is skipped silently when the env vars are absent (dev/CI).

**Tech Stack:** Next.js 16 App Router, `next/script`, `@t3-oss/env-nextjs`

---

### Task 1: Add env vars to `src/env.js`

**Files:**
- Modify: `src/env.js`

**Step 1: Add two optional client-side env vars**

In the `client` block, add after `NEXT_PUBLIC_APP_URL`:

```ts
NEXT_PUBLIC_UMAMI_SCRIPT_URL: z.string().url().optional(),
NEXT_PUBLIC_UMAMI_WEBSITE_ID: z.string().optional(),
```

In the `runtimeEnv` block, add:

```ts
NEXT_PUBLIC_UMAMI_SCRIPT_URL: process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL,
NEXT_PUBLIC_UMAMI_WEBSITE_ID: process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID,
```

**Step 2: Verify TypeScript is happy**

Run: `pnpm typecheck`
Expected: no errors

**Step 3: Commit**

```bash
git add src/env.js
git commit -m "feat(analytics): add Umami env vars to env schema"
```

---

### Task 2: Inject script in root layout

**Files:**
- Modify: `src/app/layout.tsx`

**Step 1: Add the Script tag**

Import `Script` from `next/script` and `env` is already imported. Add the script as the last child inside `<body>`, after `<HydrationMarker />`:

```tsx
import Script from "next/script";
```

Inside `<body>`, after `<HydrationMarker />`:

```tsx
{env.NEXT_PUBLIC_UMAMI_SCRIPT_URL && env.NEXT_PUBLIC_UMAMI_WEBSITE_ID && (
  <Script
    async
    data-website-id={env.NEXT_PUBLIC_UMAMI_WEBSITE_ID}
    src={env.NEXT_PUBLIC_UMAMI_SCRIPT_URL}
    strategy="afterInteractive"
  />
)}
```

**Step 2: Verify TypeScript is happy**

Run: `pnpm typecheck`
Expected: no errors

**Step 3: Commit**

```bash
git add src/app/layout.tsx
git commit -m "feat(analytics): inject Umami script in root layout"
```

---

### Task 3: Set env vars in production config

**Files:**
- Modify: `.env` or your deployment environment (Coolify / Docker / Vercel)

Add:

```
NEXT_PUBLIC_UMAMI_SCRIPT_URL=https://umami.thegoated.dev/script.js
NEXT_PUBLIC_UMAMI_WEBSITE_ID=e7557d0c-2c1d-426a-8e61-7d2a1d8ff3b0
```

These are public vars (prefixed `NEXT_PUBLIC_`) so they're safe to commit to a `.env.production` or set in the deployment dashboard.

No code changes needed — the script will appear automatically once the env vars are present.
