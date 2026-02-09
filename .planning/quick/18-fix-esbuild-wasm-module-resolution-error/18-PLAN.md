---
phase: 18-fix-esbuild-wasm-module-resolution-error
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/app/serwist/[path]/route.ts
  - next.config.js
  - package.json
  - pnpm-lock.yaml
autonomous: true
must_haves:
  truths:
    - "Production build completes without esbuild-wasm module resolution errors"
    - "Service worker route still functions correctly at runtime"
    - "Serwist uses native esbuild for bundling the service worker"
  artifacts:
    - path: "src/app/serwist/[path]/route.ts"
      provides: "Serwist route with useNativeEsbuild: true"
      contains: "useNativeEsbuild: true"
    - path: "next.config.js"
      provides: "Updated serverExternalPackages with esbuild instead of esbuild-wasm"
      contains: "esbuild"
    - path: "package.json"
      provides: "esbuild as explicit devDependency"
      contains: "esbuild"
  key_links:
    - from: "src/app/serwist/[path]/route.ts"
      to: "@serwist/turbopack"
      via: "createSerwistRoute config"
      pattern: "useNativeEsbuild.*true"
---

<objective>
Fix the production build error where the server runtime cannot find the `esbuild-wasm` package, causing `ERR_MODULE_NOT_FOUND` in CI/production.

Purpose: The `@serwist/turbopack` package defaults to using `esbuild-wasm` for bundling the service worker on non-Windows platforms. However, `esbuild-wasm` is only an optional peer dependency and is not installed/resolvable in pnpm's strict isolation mode. The fix switches to native `esbuild` (which is faster and more reliable) and adds it as an explicit devDependency.

Output: Working production build with no esbuild-wasm resolution errors.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@next.config.js
@src/app/serwist/[path]/route.ts
@package.json

Root cause analysis:
- `@serwist/turbopack` has `esbuild-wasm` as an optional peer dep with `useNativeEsbuild` defaulting to `false` on non-Windows (see `node_modules/@serwist/turbopack/dist/chunks/index.schema.js` line 140: `z.boolean().prefault(process.platform === "win32")`)
- At runtime, `createSerwistRoute` calls `import('esbuild-wasm')` which fails because pnpm does not hoist optional peer deps
- The error: `Cannot find package 'esbuild-wasm' imported from .next/server/chunks/...`
- Native `esbuild` is already in the dependency tree (via drizzle-kit, vite/tsx) but not resolvable from the project root due to pnpm strict mode
</context>

<tasks>

<task type="auto">
  <name>Task 1: Switch serwist to native esbuild and add explicit dependency</name>
  <files>src/app/serwist/[path]/route.ts, next.config.js, package.json, pnpm-lock.yaml</files>
  <action>
1. In `src/app/serwist/[path]/route.ts`, add `useNativeEsbuild: true` to the `createSerwistRoute()` options object. This tells serwist to `import('esbuild')` instead of `import('esbuild-wasm')`.

2. In `next.config.js`, update `serverExternalPackages` to replace `"esbuild-wasm"` with `"esbuild"`. The array should be: `["esbuild", "@takumi-rs/core"]`. This ensures the bundler treats native esbuild as external (not bundled into server chunks).

3. Add `esbuild` as an explicit devDependency in `package.json`. Run `pnpm add -D esbuild` to install it. This makes esbuild resolvable from the project root in pnpm's strict isolation mode, since it currently only exists as a transitive dependency of drizzle-kit/vite.

Why native esbuild over esbuild-wasm:
- Native esbuild is significantly faster (no WASM overhead)
- esbuild-wasm has ESM module resolution issues (no "exports" field in its package.json, only "main": "lib/main.js")
- @serwist/turbopack already supports both; we just need to opt in on non-Windows
  </action>
  <verify>
1. Run `pnpm build` -- must complete without `ERR_MODULE_NOT_FOUND` for esbuild-wasm
2. Run `pnpm typecheck` -- must pass
3. Verify `node -e "require.resolve('esbuild')"` resolves successfully from the project root (confirming pnpm hoists it)
  </verify>
  <done>
- `pnpm build` succeeds without esbuild-wasm errors
- `useNativeEsbuild: true` is set in the serwist route config
- `esbuild` is in devDependencies and resolvable
- `serverExternalPackages` references `esbuild` instead of `esbuild-wasm`
  </done>
</task>

</tasks>

<verification>
- `pnpm build` completes without module resolution errors
- `pnpm typecheck` passes
- Service worker route (`/serwist/sw.js`) is generated during build
</verification>

<success_criteria>
Production build succeeds without `ERR_MODULE_NOT_FOUND` for `esbuild-wasm`. The service worker continues to be bundled correctly using native esbuild.
</success_criteria>

<output>
After completion, create `.planning/quick/18-fix-esbuild-wasm-module-resolution-error/18-01-SUMMARY.md`
</output>
