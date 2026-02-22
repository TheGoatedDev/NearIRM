# Umami Analytics Integration Design

**Date:** 2026-02-22
**Status:** Approved

## Summary

Add Umami analytics to all pages (public and authenticated dashboard) using `next/script` in the root layout.

## Approach

Use Next.js `Script` component with `strategy="afterInteractive"` to inject the Umami tracking script in `src/app/layout.tsx`. Umami's script auto-tracks page views by intercepting `history.pushState`, which works correctly with Next.js App Router SPA navigation — no extra wiring needed.

The script is conditionally rendered only when both env vars are set, so it is silently skipped in local dev and CI unless explicitly configured.

## Configuration

Two new optional `NEXT_PUBLIC_*` env vars added to `src/env.js`:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_UMAMI_SCRIPT_URL` | `https://umami.thegoated.dev/script.js` |
| `NEXT_PUBLIC_UMAMI_WEBSITE_ID` | `e7557d0c-2c1d-426a-8e61-7d2a1d8ff3b0` |

## Files Changed

- `src/env.js` — add two optional client-side env vars
- `src/app/layout.tsx` — add `<Script>` tag conditionally based on env vars

## Non-Goals

- Custom event tracking (can be added later via `window.umami.track(...)`)
- Dashboard-only analytics filtering
- No new npm dependencies
