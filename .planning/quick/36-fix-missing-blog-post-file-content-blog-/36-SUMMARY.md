---
phase: quick-36
plan: 01
subsystem: blog
tags: [bug-fix, blog, mdx, fumadocs, filesystem]
dependency-graph:
  requires: [fumadocs-mdx, fumadocs-core]
  provides: [blog-reading-time, rss-feed]
  affects: [blog-post-pages, rss-feed]
tech-stack:
  added: []
  patterns:
    - In-memory structured data instead of filesystem access
    - fumadocs StructuredData for content parsing
key-files:
  created: []
  modified:
    - src/lib/blog/get-posts.ts
    - src/app/(public)/blog/[slug]/page.tsx
    - src/app/feed.xml/route.ts
decisions:
  - Use fumadocs StructuredData instead of getText("raw") to eliminate filesystem dependency
  - Make calculateReadingTime synchronous since no IO is needed
  - Extract text from both headings and contents arrays for accurate word count
metrics:
  duration: 192 seconds
  completed: 2026-02-12T22:02:56Z
---

# Quick Task 36: Fix Missing Blog Post File Content (ENOENT Error)

**One-liner:** Fixed ENOENT errors on blog post pages by replacing filesystem-dependent getText("raw") with in-memory fumadocs StructuredData for reading time and RSS feed content extraction.

## Objective

Fix ENOENT error on blog post pages caused by `getText("raw")` failing when the CWD doesn't match the project root during Turbopack SSR. Blog posts were crashing with "ENOENT: no such file or directory, open 'content/blog/welcome-to-nearirm.mdx'" because fumadocs' `getText("raw")` reads from the filesystem using a relative path that breaks in certain server contexts.

## Tasks Completed

### Task 1: Replace getRawText with structuredData in BlogPost

**Commit:** 55cc8f1

**Changes:**
- Added import for `StructuredData` from `fumadocs-core/mdx-plugins/remark-structure`
- Replaced `getRawText: () => Promise<string>` property with `structuredData: StructuredData` in BlogPost interface
- Updated `transformPost` function to use `post.structuredData` instead of `post.getText("raw")`

**Files modified:**
- `src/lib/blog/get-posts.ts`

**Verification:** TypeScript compilation showed expected errors in files still using `getRawText` (page.tsx and route.ts), confirming the change was applied correctly.

### Task 2: Compute reading time and RSS content from structuredData

**Commit:** 8d68bc8

**Changes:**
- Imported `StructuredData` type from `fumadocs-core/mdx-plugins/remark-structure` in blog page
- Rewrote `calculateReadingTime` function:
  - Changed from async to synchronous (no filesystem IO needed)
  - Accepts `structuredData: StructuredData` instead of function returning Promise
  - Extracts text from `structuredData.headings` and `structuredData.contents` arrays
  - Joins all content and counts words with proper filtering
  - Calculates reading time at 200 WPM with minimum 1 minute
- Updated call site to pass `post.structuredData` instead of `post.getRawText`
- Fixed RSS feed route (`src/app/feed.xml/route.ts`) to also use structuredData
- Removed async from RSS feed GET handler (no longer needed)

**Files modified:**
- `src/app/(public)/blog/[slug]/page.tsx`
- `src/app/feed.xml/route.ts`

**Verification:**
- `pnpm typecheck` passes with zero errors
- `pnpm build` completes successfully without ENOENT errors
- `pnpm dev` and visiting `/blog/welcome-to-nearirm` shows "2 min read" with no console errors
- Server logs show no ENOENT or other errors

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking Issue] Fixed RSS feed route also using getRawText**
- **Found during:** Task 2 typecheck
- **Issue:** RSS feed route (`src/app/feed.xml/route.ts`) also called `post.getRawText()` for feed content, which would fail with same ENOENT error
- **Fix:** Applied same structuredData extraction pattern to RSS feed route, extracting text from headings and contents arrays, removed async from GET handler
- **Files modified:** `src/app/feed.xml/route.ts`
- **Commit:** 8d68bc8 (included in Task 2 commit)

## Technical Details

### Root Cause
fumadocs-mdx's `getText("raw")` (in `node_modules/fumadocs-mdx/dist/runtime/server.js`) does `readFile(info.fullPath)` where `fullPath` is `path.join(base, file)` — a relative path like `content/blog/welcome-to-nearirm.mdx`. During Turbopack SSR, the current working directory may not be the project root, causing ENOENT when attempting to read the file.

### Solution
fumadocs-mdx `doc` collections already provide `structuredData` (type `StructuredData` from `fumadocs-core/mdx-plugins/remark-structure`) which contains `headings` and `contents` arrays with all post text already parsed in memory. By replacing filesystem-dependent `getRawText` with in-memory `structuredData`, we eliminated the filesystem dependency entirely.

### StructuredData Format
```typescript
interface StructuredData {
  headings: { id: string; content: string }[]
  contents: { heading: string | undefined; content: string }[]
}
```

Text extraction pattern used:
```typescript
const allText = [
  ...structuredData.headings.map(h => h.content),
  ...structuredData.contents.map(c => c.content)
].join(" ")
```

## Verification

All success criteria met:
- Blog post pages no longer throw ENOENT errors
- Reading time is accurately calculated from in-memory structuredData (e.g., "2 min read")
- No filesystem access required for reading time feature
- TypeScript compiles cleanly (`pnpm typecheck` passes)
- Production build succeeds (`pnpm build` completes without errors)
- RSS feed generation works with structuredData

## Impact

**Benefits:**
- Eliminates ENOENT errors on blog post pages during Turbopack SSR
- Removes filesystem dependency for reading time calculation
- Makes reading time calculation synchronous (faster, simpler)
- Fixes RSS feed generation with same approach
- More robust against CWD-related issues in different server contexts

**Performance:**
- Reading time calculation is now faster (no filesystem IO)
- RSS feed generation is now synchronous (no async overhead)

## Self-Check: PASSED

**Created files:** None (all changes to existing files)

**Modified files:**
- FOUND: src/lib/blog/get-posts.ts
- FOUND: src/app/(public)/blog/[slug]/page.tsx
- FOUND: src/app/feed.xml/route.ts

**Commits:**
- FOUND: 55cc8f1
- FOUND: 8d68bc8

**Verification commands:**
- `pnpm typecheck` — PASSED
- `pnpm build` — PASSED
- Dev server `/blog/welcome-to-nearirm` — PASSED (shows "2 min read", no errors)
