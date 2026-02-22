# Umami Analytics Proxy Design

**Date:** 2026-02-22
**Status:** Approved

## Problem

Ad blockers block requests to `umami.thegoated.dev` because it's a known analytics domain. This causes the tracking script and event POSTs to be silently dropped.

## Solution

Proxy Umami traffic through our own domain using Next.js `rewrites`. From the browser's perspective, all analytics requests go to `nearirm.com/stats/*`, which ad blockers cannot distinguish from first-party traffic.

## Approach

Next.js `rewrites` in `next.config.js` forward two paths to the Umami server:

| Our path | Proxied to |
|---|---|
| `/stats/script.js` | `https://umami.thegoated.dev/script.js` |
| `/stats/api/send` | `https://umami.thegoated.dev/api/send` |

The `<Script>` tag gets `data-host-url` pointing to `{NEXT_PUBLIC_APP_URL}/stats` so Umami POSTs events to our domain's `/stats/api/send`.

## Files Changed

- `next.config.js` — add `async rewrites()` block, reads `UMAMI_BASE_URL` from env
- `src/env.js` — add optional server-side `UMAMI_BASE_URL`; remove `NEXT_PUBLIC_UMAMI_SCRIPT_URL` (no longer needed)
- `src/app/layout.tsx` — use fixed `/stats/script.js` src; add `data-host-url`; condition on `NEXT_PUBLIC_UMAMI_WEBSITE_ID` only

## Non-Goals

- No middleware proxy (rewrites handle it)
- No infra-level changes
- No new npm dependencies
