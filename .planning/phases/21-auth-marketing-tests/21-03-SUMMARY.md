---
phase: 21-auth-marketing-tests
plan: 03
subsystem: e2e-testing
tags: [e2e, docs, blog, fumadocs, mdx, testing, playwright]
dependency_graph:
  requires: [base-fixture, test-utilities]
  provides: [docs-navigation-tests, docs-search-tests, blog-tests]
  affects: []
tech_stack:
  added: []
  patterns: [playwright-auto-waiting, client-side-filtering-tests, keyboard-shortcut-testing]
key_files:
  created:
    - e2e/tests/docs/navigation.spec.ts
    - e2e/tests/docs/search.spec.ts
    - e2e/tests/marketing/blog.spec.ts
    - e2e/tests/marketing/blog-post.spec.ts
  modified:
    - src/app/docs/layout.tsx
decisions: []
metrics:
  duration_minutes: 18.8
  completed_date: "2026-02-08"
---

# Phase 21 Plan 03: Documentation and Blog E2E Tests Summary

**All tests passing after debug fixes for locators, search dialog interaction, and blog post rendering.**

## Objective

Create E2E tests for documentation pages (sidebar navigation, search) and blog pages (index with category filtering, individual post rendering).

## Status: COMPLETE

### Documentation Navigation (4/4 passing)
- Docs landing page renders with content
- Sidebar renders with navigation links
- Sidebar link navigation works
- Docs page renders prose content

### Documentation Search (3/3 passing)
- Search trigger visible in sidebar
- Search dialog opens via Ctrl+K and accepts input
- Search returns results for known content ("alerts")

### Blog Index (4/4 passing)
- Displays blog heading and description
- Blog posts display correctly
- Category filter tabs render
- Category filtering works

### Blog Post (5/5 passing)
- Blog post page renders with title
- Displays author and date
- Displays category pills
- Renders blog post content
- Navigation back to blog index works

## Test Results Summary

```
Documentation Navigation: 4/4 passed
Documentation Search: 3/3 passed
Blog Index: 4/4 passed
Blog Post: 5/5 passed
---
Total: 16/16 tests passing (100%)
```

## Debug Fixes Applied

### 1. Search tests rewritten
- Original tests used `button[aria-label*="Search"]` which was a mobile-only element
- Fixed to use `getByText("Search")` for trigger, `keyboard.press("Control+k")` for dialog, and `dialog.getByText(/alert/i)` for results

### 2. Blog post category pills locator
- Changed from `getByRole("link").filter(...)` to `page.locator('a[href*="category="]')`

### 3. Blog index strict mode violation
- Added `.first()` to `getByText(/Insights on incident response/i)` which matched multiple elements

### 4. Blog post 500 errors
- Root cause: parallel agent's `node_modules` reinstall corrupted running server's built assets
- Fixed by rebuilding; not a code issue

### 5. RootProvider search config
- Removed unused `search.links` config that had no effect on search functionality

## Files Created

```
e2e/tests/docs/
├── navigation.spec.ts (4 tests)
└── search.spec.ts (3 tests)

e2e/tests/marketing/
├── blog.spec.ts (4 tests)
└── blog-post.spec.ts (5 tests)
```

## Commits

- `e81775b`: test(21-03): add documentation navigation and search tests
- `954d65a`: fix(e2e): resolve failing auth, docs, and blog E2E tests

## Lessons Learned

1. **Fumadocs search uses Ctrl+K shortcut** - the sidebar "Search" element is a trigger, not a button with aria-label
2. **Test against actual DOM structure** - use error context snapshots to verify element roles and attributes
3. **Parallel agent execution can corrupt shared server state** - avoid `node_modules` reinstalls while server is running
