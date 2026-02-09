---
phase: quick-18
plan: 01
subsystem: infra
tags: [esbuild, serwist, service-worker, pnpm, build]

# Dependency graph
requires:
  - phase: 18-global-setup-infrastructure
    provides: Serwist integration for service worker
provides:
  - Serwist configured to use native esbuild instead of esbuild-wasm
  - Production builds succeed without module resolution errors
  - Faster service worker bundling with native esbuild
affects: [deployment, CI/CD, service-worker]

# Tech tracking
tech-stack:
  added: [esbuild@0.27.3]
  patterns: [native esbuild over WASM for server-side bundling]

key-files:
  created: []
  modified:
    - src/app/serwist/[path]/route.ts
    - next.config.js
    - package.json
    - pnpm-lock.yaml

key-decisions:
  - "Native esbuild is faster and more reliable than esbuild-wasm for server-side bundling"
  - "Add esbuild as explicit devDependency to ensure pnpm can resolve it in strict isolation mode"

patterns-established:
  - "Use useNativeEsbuild: true for Serwist on all platforms (not just Windows)"

# Metrics
duration: 1min 13s
completed: 2026-02-09
---

# Quick Task 18: Fix esbuild-wasm Module Resolution Error

**Production builds now use native esbuild for service worker bundling, eliminating ERR_MODULE_NOT_FOUND errors in strict pnpm isolation**

## Performance

- **Duration:** 1 min 13s
- **Started:** 2026-02-09T23:02:51Z
- **Completed:** 2026-02-09T23:04:04Z
- **Tasks:** 1
- **Files modified:** 4

## Accomplishments
- Fixed production build failures caused by missing esbuild-wasm module
- Switched Serwist to use native esbuild (faster, more reliable)
- Added esbuild as explicit devDependency for pnpm isolation compatibility
- Production build now completes successfully with service worker generation

## Task Commits

Each task was committed atomically:

1. **Task 1: Switch serwist to native esbuild and add explicit dependency** - `af10071` (fix)

## Files Created/Modified
- `src/app/serwist/[path]/route.ts` - Added `useNativeEsbuild: true` to createSerwistRoute config
- `next.config.js` - Updated serverExternalPackages from esbuild-wasm to esbuild
- `package.json` - Added esbuild@0.27.3 as explicit devDependency
- `pnpm-lock.yaml` - Updated lockfile with esbuild resolution

## Decisions Made

**Native esbuild over esbuild-wasm:** Native esbuild is significantly faster (no WASM overhead) and has better ESM module resolution. The @serwist/turbopack package supports both via the `useNativeEsbuild` flag.

**Explicit devDependency:** While esbuild existed as a transitive dependency (via drizzle-kit and vite), pnpm's strict isolation mode prevents resolution from the project root. Adding it as an explicit devDependency ensures it's always resolvable.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None - the root cause was correctly identified in the plan (esbuild-wasm optional peer dependency not installed in pnpm strict mode), and the fix worked on first attempt.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Production builds complete successfully
- Service worker bundling uses native esbuild
- No impact on existing functionality or E2E tests
- Ready to deploy

## Self-Check: PASSED

All files, commits, and configuration verified:
- ✓ src/app/serwist/[path]/route.ts exists with useNativeEsbuild: true
- ✓ next.config.js updated with esbuild in serverExternalPackages
- ✓ package.json contains esbuild devDependency
- ✓ pnpm-lock.yaml updated
- ✓ Commit af10071 exists in git history
- ✓ Production build completes successfully

---
*Phase: quick-18*
*Completed: 2026-02-09*
