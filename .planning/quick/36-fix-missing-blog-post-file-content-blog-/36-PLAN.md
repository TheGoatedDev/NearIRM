---
phase: quick-36
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/lib/blog/get-posts.ts
  - src/app/(public)/blog/[slug]/page.tsx
autonomous: true
must_haves:
  truths:
    - "Blog post pages render without ENOENT errors"
    - "Reading time is displayed correctly on blog post pages"
    - "No filesystem access is needed for reading time calculation"
  artifacts:
    - path: "src/lib/blog/get-posts.ts"
      provides: "BlogPost with structuredData instead of getRawText"
      contains: "structuredData"
    - path: "src/app/(public)/blog/[slug]/page.tsx"
      provides: "Reading time calculated from structuredData"
      contains: "calculateReadingTime"
  key_links:
    - from: "src/lib/blog/get-posts.ts"
      to: "src/app/(public)/blog/[slug]/page.tsx"
      via: "BlogPost.structuredData property"
      pattern: "post\\.structuredData"
---

<objective>
Fix ENOENT error on blog post pages caused by `getText("raw")` failing when the CWD doesn't match the project root during Turbopack SSR.

Purpose: Blog posts crash with "ENOENT: no such file or directory, open 'content/blog/welcome-to-nearirm.mdx'" because fumadocs' `getText("raw")` reads from the filesystem using a relative path that breaks in certain server contexts.

Output: Blog post pages that compute reading time from in-memory `structuredData` instead of reading raw files from disk.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/lib/blog/get-posts.ts
@src/app/(public)/blog/[slug]/page.tsx
@source.config.ts

Root cause: fumadocs-mdx's `getText("raw")` (in `node_modules/fumadocs-mdx/dist/runtime/server.js`) does `readFile(info.fullPath)` where `fullPath` is `path.join(base, file)` — a relative path like `content/blog/welcome-to-nearirm.mdx`. During Turbopack SSR, the CWD may not be the project root, causing ENOENT.

Fix approach: fumadocs-mdx `doc` collections already provide `structuredData` (type `StructuredData` from `fumadocs-core/mdx-plugins/remark-structure`) which contains `headings` and `contents` arrays with all post text already parsed in memory. Replace filesystem-dependent `getRawText` with `structuredData` and compute word count from the content strings directly. This eliminates the filesystem dependency entirely.

The `StructuredData` type has:
- `headings: { id: string; content: string }[]`
- `contents: { heading: string | undefined; content: string }[]`
</context>

<tasks>

<task type="auto">
  <name>Task 1: Replace getRawText with structuredData in BlogPost</name>
  <files>src/lib/blog/get-posts.ts</files>
  <action>
1. Add import for `StructuredData` from `fumadocs-core/mdx-plugins/remark-structure`.

2. In the `BlogPost` interface:
   - Remove the `getRawText: () => Promise<string>` property
   - Add `structuredData: StructuredData` property with JSDoc: "Structured content data for reading time calculation"

3. In the `transformPost` function:
   - Remove `getRawText: () => post.getText("raw")` line
   - Add `structuredData: post.structuredData` line

This replaces the filesystem-dependent `getText("raw")` with the already-in-memory `structuredData` that fumadocs provides on all `doc` type collections.
  </action>
  <verify>Run `pnpm typecheck` — the only errors should be in `page.tsx` (addressed in Task 2) where `getRawText` is referenced. The `post.structuredData` access should type-check cleanly since fumadocs `doc` collections include `DocData` which has `structuredData`.</verify>
  <done>BlogPost interface uses structuredData instead of getRawText, no filesystem access in get-posts.ts</done>
</task>

<task type="auto">
  <name>Task 2: Compute reading time from structuredData</name>
  <files>src/app/(public)/blog/[slug]/page.tsx</files>
  <action>
1. Import `StructuredData` from `fumadocs-core/mdx-plugins/remark-structure`.

2. Replace the `calculateReadingTime` function. The new implementation should:
   - Accept `structuredData: StructuredData` parameter (not a function returning a Promise)
   - Extract all text by joining heading contents and paragraph contents from `structuredData.headings` and `structuredData.contents`
   - Specifically: `const allText = [...structuredData.headings.map(h => h.content), ...structuredData.contents.map(c => c.content)].join(" ")`
   - Count words with `allText.split(/\s+/).filter(Boolean).length`
   - Calculate minutes at 200 WPM: `Math.max(1, Math.ceil(wordCount / 200))`
   - Return `${minutes} min read` string
   - Make it a synchronous function (no longer async since no filesystem IO)
   - Return type: `string`

3. Update the call site in `BlogPostPage` (around line 116):
   - Change from: `const readingTime = await calculateReadingTime(post.getRawText);`
   - Change to: `const readingTime = calculateReadingTime(post.structuredData);`

The function no longer needs to be async since structuredData is already in memory.
  </action>
  <verify>
1. Run `pnpm typecheck` — should pass with zero errors
2. Run `pnpm build` — should build successfully without ENOENT errors
3. Run `pnpm dev` and visit a blog post page (e.g., `/blog/welcome-to-nearirm`) — should render with reading time displayed, no console errors
  </verify>
  <done>Blog post pages render without ENOENT errors, reading time shows correctly (e.g., "3 min read"), `pnpm typecheck` and `pnpm build` both pass</done>
</task>

</tasks>

<verification>
1. `pnpm typecheck` passes
2. `pnpm build` completes without ENOENT errors
3. Blog post page renders reading time from structuredData
</verification>

<success_criteria>
- Blog post pages no longer throw ENOENT errors
- Reading time is accurately calculated from in-memory structuredData
- No filesystem access required for reading time feature
- TypeScript compiles cleanly
- Production build succeeds
</success_criteria>

<output>
After completion, create `.planning/quick/36-fix-missing-blog-post-file-content-blog-/36-01-SUMMARY.md`
</output>
