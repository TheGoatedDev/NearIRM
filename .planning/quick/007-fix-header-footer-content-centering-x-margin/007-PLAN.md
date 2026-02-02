---
quick: 007
type: execute
files_modified:
  - src/components/marketing/header.tsx
  - src/components/marketing/footer.tsx
autonomous: true

must_haves:
  truths:
    - "Header content is horizontally centered on all screen sizes"
    - "Footer content is horizontally centered on all screen sizes"
  artifacts:
    - path: "src/components/marketing/header.tsx"
      provides: "Centered header container"
      contains: "mx-auto"
    - path: "src/components/marketing/footer.tsx"
      provides: "Centered footer container"
      contains: "mx-auto"
---

<objective>
Fix header and footer content centering by adding `mx-auto` to container divs.

Purpose: In Tailwind CSS v4, the `container` class sets max-width but does NOT automatically add `margin: auto`. Content appears left-aligned instead of centered.

Output: Header and footer content properly centered on all screen sizes.
</objective>

<context>
@.planning/STATE.md
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add mx-auto to header and footer containers</name>
  <files>
    src/components/marketing/header.tsx
    src/components/marketing/footer.tsx
  </files>
  <action>
    In header.tsx line 37:
    - Change: `className="container flex h-16 items-center justify-between px-4 md:px-6"`
    - To: `className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6"`

    In footer.tsx line 36:
    - Change: `className="container px-4 py-12"`
    - To: `className="container mx-auto px-4 py-12"`

    The `mx-auto` class adds `margin-left: auto; margin-right: auto;` which centers the container within its parent.
  </action>
  <verify>
    Run `pnpm build` to ensure no build errors.
    Visually inspect header and footer at http://localhost:3000 - content should be centered.
  </verify>
  <done>
    Header container div includes `mx-auto` class.
    Footer container div includes `mx-auto` class.
    Content appears centered on marketing pages.
  </done>
</task>

</tasks>

<verification>
- `pnpm build` succeeds
- `grep -n "mx-auto" src/components/marketing/header.tsx` shows the container line
- `grep -n "mx-auto" src/components/marketing/footer.tsx` shows the container line
</verification>

<success_criteria>
- Header content horizontally centered on all viewport widths
- Footer content horizontally centered on all viewport widths
- No visual regressions on marketing pages
</success_criteria>

<output>
After completion, create `.planning/quick/007-fix-header-footer-content-centering-x-margin/007-SUMMARY.md`
</output>
