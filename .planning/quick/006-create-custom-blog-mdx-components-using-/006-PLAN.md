---
type: quick
plan: 006
files_modified:
  - src/app/(public)/blog/_components/mdx-components.tsx
  - src/app/(public)/blog/[slug]/page.tsx
  - src/app/(public)/blog/layout.tsx
autonomous: true
---

<objective>
Create custom blog MDX components using shadcn/ui patterns to replace fumadocs default components.

Purpose: Maintain visual consistency between blog posts and the marketing site styling (purple accents, slate prose, shadcn patterns).

Output:
- Custom MDX component set at `src/app/(public)/blog/_components/mdx-components.tsx`
- Blog layout cleaned of fumadocs dependencies (no RootProvider)
- Blog post page using custom components instead of defaultMdxComponents
</objective>

<context>
@src/app/(public)/blog/[slug]/page.tsx - currently imports fumadocs-ui/style.css and defaultMdxComponents
@src/app/(public)/blog/layout.tsx - currently wraps in fumadocs RootProvider
@src/components/ui/alert.tsx - existing Alert component pattern for callouts
@src/styles/globals.css - project design tokens (purple scale, prose styling via @tailwindcss/typography)
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create custom MDX components</name>
  <files>src/app/(public)/blog/_components/mdx-components.tsx</files>
  <action>
Create a new file with custom MDX components that match marketing site styling:

**Headings (h1-h6):**
- Each heading gets an `id` derived from slugified text content
- Include anchor link icon (lucide-react Link2 or Hash) that appears on hover
- Use project font styling: `font-bold tracking-tight`
- Size scale: h1=text-3xl, h2=text-2xl, h3=text-xl, h4=text-lg, h5/h6=text-base
- Add `scroll-mt-20` for sticky header offset

**Code blocks (pre/code):**
- Inline code: `bg-muted px-1.5 py-0.5 rounded text-sm font-mono`
- Code blocks: `bg-muted rounded-lg p-4 overflow-x-auto` with `text-sm font-mono`
- No syntax highlighting for now (keep simple)

**Callout (custom component):**
- Use shadcn Alert pattern with variants: default, info, warning, destructive
- Accept `type` prop: "note" | "info" | "warning" | "danger"
- Map to appropriate icons (Info, AlertTriangle, AlertCircle from lucide-react)

**Links:**
- Internal links (start with /): use Next.js Link component
- External links: add `target="_blank" rel="noopener noreferrer"` and external link icon
- Style: `text-primary underline underline-offset-4 hover:text-primary/80`

**Images:**
- Use Next.js Image component with `rounded-lg` styling
- Optional caption support via figcaption

**Tables:**
- Use project prose styling (`prose-table`)
- Add `overflow-x-auto` wrapper for mobile

**Blockquote:**
- Style: `border-l-4 border-primary pl-4 italic text-muted-foreground`

Export as `mdxComponents` object with proper typing for MDXComponents.
  </action>
  <verify>File exists at src/app/(public)/blog/_components/mdx-components.tsx with all components exported</verify>
  <done>Custom MDX components created with shadcn/ui patterns and project design tokens</done>
</task>

<task type="auto">
  <name>Task 2: Update blog layout and page to use custom components</name>
  <files>src/app/(public)/blog/layout.tsx, src/app/(public)/blog/[slug]/page.tsx</files>
  <action>
**Update blog layout (src/app/(public)/blog/layout.tsx):**
- Remove fumadocs RootProvider import
- Remove RootProvider wrapper entirely
- Layout becomes a simple passthrough: `return <>{children}</>`
- Or remove layout.tsx entirely if it serves no other purpose (check if metadata or other config exists - if not, delete file)

**Update blog post page (src/app/(public)/blog/[slug]/page.tsx):**
- Remove import of `"fumadocs-ui/style.css"` (line 6)
- Remove import of `defaultMdxComponents from "fumadocs-ui/mdx"` (line 5)
- Add import: `import { mdxComponents } from "../_components/mdx-components"`
- Change MDX render from `<MDX components={{ ...defaultMdxComponents }} />` to `<MDX components={mdxComponents} />`

The prose wrapper `<div className="prose prose-slate dark:prose-invert max-w-none">` should remain - it provides base typography from @tailwindcss/typography plugin.
  </action>
  <verify>
- Run `pnpm build` - should complete without errors
- Blog post page no longer imports from fumadocs-ui
- Visit a blog post in dev mode - content renders with custom styling
  </verify>
  <done>
- fumadocs-ui/style.css removed from blog post page
- fumadocs RootProvider removed from blog layout
- Blog posts render with custom MDX components matching marketing site style
  </done>
</task>

</tasks>

<verification>
- `pnpm build` passes
- No fumadocs-ui imports in blog directory (except any intentional ones in docs)
- Blog post renders correctly with custom heading anchors, code blocks, and styling
</verification>

<success_criteria>
- Custom MDX components created at src/app/(public)/blog/_components/mdx-components.tsx
- Blog layout no longer wraps content in fumadocs RootProvider
- Blog post page uses custom components instead of fumadocs defaultMdxComponents
- Visual consistency with marketing site maintained (purple accents, shadcn patterns)
</success_criteria>
