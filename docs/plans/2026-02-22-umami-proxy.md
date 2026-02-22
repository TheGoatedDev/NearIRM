# Umami Analytics Proxy Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Proxy Umami analytics traffic through our own domain so ad blockers cannot distinguish it from first-party requests.

**Architecture:** Two Next.js `rewrites` entries forward `/stats/script.js` and `/stats/api/send` to the self-hosted Umami server. The `<Script>` tag in the root layout is updated to load from `/stats/script.js` and includes `data-host-url` pointing to our domain's `/stats` prefix, so Umami POSTs events to `/stats/api/send` on our domain.

**Tech Stack:** Next.js rewrites (next.config.js), `@t3-oss/env-nextjs` + Zod (env schema), Next.js `Script` component (layout)

---

### Task 1: Remove `NEXT_PUBLIC_UMAMI_SCRIPT_URL` and add `UMAMI_BASE_URL`

**Files:**
- Modify: `src/env.js`

`NEXT_PUBLIC_UMAMI_SCRIPT_URL` is no longer needed — the script path is now a fixed `/stats/script.js` on our own domain. The Umami base URL is only needed server-side (for the rewrites destination in `next.config.js`), so we add it as a server-side env var.

**Step 1: Remove `NEXT_PUBLIC_UMAMI_SCRIPT_URL` from the client schema**

In `src/env.js`, delete this line from the `client` block:

```js
NEXT_PUBLIC_UMAMI_SCRIPT_URL: z.string().url().optional(),
```

**Step 2: Add `UMAMI_BASE_URL` to the server schema**

In `src/env.js`, add to the `server` block (near the bottom, after the existing Umami comment or alongside other optional service vars):

```js
// Umami (analytics proxy destination — server-only, not exposed to client)
UMAMI_BASE_URL: z.string().url().optional(),
```

**Step 3: Remove the runtimeEnv entry for `NEXT_PUBLIC_UMAMI_SCRIPT_URL`**

In the `runtimeEnv` block, delete:

```js
NEXT_PUBLIC_UMAMI_SCRIPT_URL: process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL,
```

**Step 4: Add the runtimeEnv entry for `UMAMI_BASE_URL`**

In the `runtimeEnv` block, add:

```js
UMAMI_BASE_URL: process.env.UMAMI_BASE_URL,
```

**Step 5: Run typecheck**

```bash
pnpm typecheck
```

Expected: no errors.

**Step 6: Commit**

```bash
git add src/env.js
git commit -m "refactor(env): replace NEXT_PUBLIC_UMAMI_SCRIPT_URL with server-side UMAMI_BASE_URL"
```

---

### Task 2: Add proxy rewrites to `next.config.js`

**Files:**
- Modify: `next.config.js`

Next.js `rewrites` transparently forward requests. They run server-side and are invisible to the browser — the browser only ever sees our domain. If `UMAMI_BASE_URL` is not set, the function returns an empty array and nothing breaks.

**Step 1: Add the `rewrites` function to the config object**

In `next.config.js`, add an `async rewrites()` method to the `config` object, after the `async headers()` block:

```js
async rewrites() {
  const umamiBaseUrl = process.env.UMAMI_BASE_URL;
  if (!umamiBaseUrl) return [];
  return [
    {
      source: "/stats/script.js",
      destination: `${umamiBaseUrl}/script.js`,
    },
    {
      source: "/stats/api/send",
      destination: `${umamiBaseUrl}/api/send`,
    },
  ];
},
```

Note: `next.config.js` reads `process.env` directly (not via `env.js`) because it runs before the env validation module loads. This is the standard pattern in Next.js config files — see the existing `src/env.js` import at the top of the file which validates env vars as a side-effect.

**Step 2: Run typecheck**

```bash
pnpm typecheck
```

Expected: no errors. (next.config.js is not checked by tsc, but the import at the top will still validate env vars.)

**Step 3: Commit**

```bash
git add next.config.js
git commit -m "feat(analytics): proxy Umami script and events through /stats/* to bypass ad blockers"
```

---

### Task 3: Update `layout.tsx` to use proxied paths

**Files:**
- Modify: `src/app/layout.tsx`

The `<Script>` tag needs two changes:
1. `src` changes from the env var URL to the fixed proxied path `/stats/script.js`
2. `data-host-url` tells Umami where to POST events — set to `{NEXT_PUBLIC_APP_URL}/stats` so it POSTs to `https://ourapp.com/stats/api/send`, which our rewrite forwards to Umami

The condition changes from checking both env vars to just `NEXT_PUBLIC_UMAMI_WEBSITE_ID` (since the script URL is no longer configurable).

**Step 1: Update the Script block**

Replace the existing Script block in `src/app/layout.tsx`:

```tsx
{env.NEXT_PUBLIC_UMAMI_SCRIPT_URL &&
  env.NEXT_PUBLIC_UMAMI_WEBSITE_ID && (
    <Script
      data-website-id={env.NEXT_PUBLIC_UMAMI_WEBSITE_ID}
      src={env.NEXT_PUBLIC_UMAMI_SCRIPT_URL}
      strategy="afterInteractive"
    />
  )}
```

With:

```tsx
{env.NEXT_PUBLIC_UMAMI_WEBSITE_ID && (
  <Script
    data-host-url={`${env.NEXT_PUBLIC_APP_URL}/stats`}
    data-website-id={env.NEXT_PUBLIC_UMAMI_WEBSITE_ID}
    src="/stats/script.js"
    strategy="afterInteractive"
  />
)}
```

**Step 2: Run typecheck**

```bash
pnpm typecheck
```

Expected: no errors. The removed `NEXT_PUBLIC_UMAMI_SCRIPT_URL` reference should no longer exist anywhere.

**Step 3: Verify no remaining references to `NEXT_PUBLIC_UMAMI_SCRIPT_URL`**

```bash
grep -r "NEXT_PUBLIC_UMAMI_SCRIPT_URL" src/
```

Expected: no output.

**Step 4: Commit**

```bash
git add src/app/layout.tsx
git commit -m "feat(analytics): load Umami via proxied /stats/script.js with data-host-url"
```

---

### Task 4: Manual verification

**Step 1: Start the dev server**

```bash
pnpm dev
```

**Step 2: Confirm rewrites work (requires `UMAMI_BASE_URL` set in `.env.local`)**

In a browser or with curl, request `http://localhost:3000/stats/script.js`. It should return the Umami JavaScript bundle, not a 404.

```bash
curl -I http://localhost:3000/stats/script.js
```

Expected: `HTTP/1.1 200 OK` with `content-type: application/javascript`.

**Step 3: Check the rendered HTML**

View source on `http://localhost:3000`. Find the `<script>` tag. It should look like:

```html
<script
  src="/stats/script.js"
  data-website-id="e7557d0c-2c1d-426a-8e61-7d2a1d8ff3b0"
  data-host-url="https://nearirm.com/stats"
></script>
```

**Step 4: Commit design doc**

```bash
git add docs/plans/2026-02-22-umami-proxy.md docs/plans/2026-02-22-umami-proxy-design.md
git commit -m "docs: add Umami proxy design and implementation plan"
```
