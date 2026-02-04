---
phase: quick
plan: 011
type: execute
wave: 1
depends_on: []
files_modified:
  - components.json
  - src/styles/globals.css
  - src/app/layout.tsx
autonomous: true

must_haves:
  truths:
    - "Primary/accent colors use violet palette"
    - "Base/neutral colors use zinc palette"
    - "Border radius is 0 (sharp corners)"
    - "Font is JetBrains Mono throughout"
  artifacts:
    - path: "components.json"
      provides: "shadcn config with mira style, zinc base, hugeicons"
    - path: "src/styles/globals.css"
      provides: "CSS variables using OKLCH zinc/violet values"
    - path: "src/app/layout.tsx"
      provides: "JetBrains Mono font import and variable"
  key_links:
    - from: "src/app/layout.tsx"
      to: "src/styles/globals.css"
      via: "--font-jetbrains-mono variable"
---

<objective>
Update shadcn/ui theming to mira style with violet theme, zinc base color, no radius, and JetBrains Mono font.

Purpose: Apply a refined, modern aesthetic with violet accents on a zinc neutral base, sharp corners, and monospace typography.
Output: Updated theme configuration across components.json, globals.css, and layout.tsx.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
</context>

<tasks>

<task type="auto">
  <name>Task 1: Update components.json for mira style</name>
  <files>components.json</files>
  <action>
Update components.json to configure shadcn for the new theme:

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "new-york",
  "rsc": true,
  "tsx": true,
  "tailwind": {
    "config": "",
    "css": "src/styles/globals.css",
    "baseColor": "zinc",
    "cssVariables": true,
    "prefix": ""
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  },
  "iconLibrary": "hugeicons"
}
```

Changes:
- baseColor: "neutral" -> "zinc"
- iconLibrary: "lucide" -> "hugeicons"
- Keep style as "new-york" (mira is a theme variant, not a style)
  </action>
  <verify>Read components.json and confirm baseColor is "zinc" and iconLibrary is "hugeicons"</verify>
  <done>components.json updated with zinc base and hugeicons icon library</done>
</task>

<task type="auto">
  <name>Task 2: Update CSS variables to violet/zinc OKLCH values</name>
  <files>src/styles/globals.css</files>
  <action>
Replace the HSL color values with OKLCH values for zinc (base) and violet (primary/accent). Keep the existing fumadocs imports, @custom-variant, @keyframes, and custom variables (--severity-*, --status-*, --purple-*).

Update :root (light mode):
```css
:root {
  --background: oklch(0.985 0 0);
  --foreground: oklch(0.141 0.005 285.823);
  --card: oklch(0.985 0 0);
  --card-foreground: oklch(0.141 0.005 285.823);
  --popover: oklch(0.985 0 0);
  --popover-foreground: oklch(0.141 0.005 285.823);
  --primary: oklch(0.541 0.281 293.009);
  --primary-foreground: oklch(0.969 0.016 293.756);
  --secondary: oklch(0.92 0.004 286.32);
  --secondary-foreground: oklch(0.141 0.005 285.823);
  --muted: oklch(0.92 0.004 286.32);
  --muted-foreground: oklch(0.552 0.016 285.938);
  --accent: oklch(0.92 0.004 286.32);
  --accent-foreground: oklch(0.141 0.005 285.823);
  --destructive: oklch(0.577 0.245 27.325);
  --destructive-foreground: oklch(0.985 0 0);
  --border: oklch(0.871 0.006 286.286);
  --input: oklch(0.871 0.006 286.286);
  --ring: oklch(0.606 0.25 292.717);
  --radius: 0rem;
  --sidebar: oklch(0.967 0.001 286.375);
  --sidebar-foreground: oklch(0.37 0.013 285.805);
  --sidebar-primary: oklch(0.541 0.281 293.009);
  --sidebar-primary-foreground: oklch(0.969 0.016 293.756);
  --sidebar-accent: oklch(0.92 0.004 286.32);
  --sidebar-accent-foreground: oklch(0.141 0.005 285.823);
  --sidebar-border: oklch(0.871 0.006 286.286);
  --sidebar-ring: oklch(0.606 0.25 292.717);
  /* Keep all --severity-* and --status-* variables unchanged */
}
```

Update .dark (dark mode):
```css
.dark {
  --background: oklch(0.141 0.005 285.823);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.141 0.005 285.823);
  --card-foreground: oklch(0.985 0 0);
  --popover: oklch(0.141 0.005 285.823);
  --popover-foreground: oklch(0.985 0 0);
  --primary: oklch(0.606 0.25 292.717);
  --primary-foreground: oklch(0.141 0.005 285.823);
  --secondary: oklch(0.274 0.006 286.033);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.274 0.006 286.033);
  --muted-foreground: oklch(0.705 0.015 286.067);
  --accent: oklch(0.274 0.006 286.033);
  --accent-foreground: oklch(0.985 0 0);
  --destructive: oklch(0.577 0.245 27.325);
  --destructive-foreground: oklch(0.985 0 0);
  --border: oklch(0.274 0.006 286.033);
  --input: oklch(0.274 0.006 286.033);
  --ring: oklch(0.702 0.183 293.541);
  --sidebar: oklch(0.21 0.006 285.885);
  --sidebar-foreground: oklch(0.92 0.004 286.32);
  --sidebar-primary: oklch(0.606 0.25 292.717);
  --sidebar-primary-foreground: oklch(0.141 0.005 285.823);
  --sidebar-accent: oklch(0.274 0.006 286.033);
  --sidebar-accent-foreground: oklch(0.92 0.004 286.32);
  --sidebar-border: oklch(0.274 0.006 286.033);
  --sidebar-ring: oklch(0.702 0.183 293.541);
  /* Keep all --severity-*, --status-*, and --purple-* variables unchanged */
}
```

Key mappings:
- --background: zinc-50 (light) / zinc-950 (dark)
- --foreground: zinc-950 (light) / zinc-50 (dark)
- --primary: violet-600 (light) / violet-500 (dark)
- --primary-foreground: violet-50 (light) / zinc-950 (dark)
- --secondary/muted/accent: zinc-200 (light) / zinc-800 (dark)
- --border/input: zinc-300 (light) / zinc-800 (dark)
- --ring: violet-500 (light) / violet-400 (dark)
- --radius: 0rem (sharp corners)

Update the @theme block to use the new font variable:
```css
@theme {
  --font-sans:
    var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, "SF Mono", Menlo,
    Consolas, "Liberation Mono", monospace;
}
```
  </action>
  <verify>Grep for "oklch" in globals.css to confirm new color format; grep for "--radius: 0rem" to confirm no radius</verify>
  <done>CSS variables updated to OKLCH format with violet primary, zinc base, and 0 radius</done>
</task>

<task type="auto">
  <name>Task 3: Update font to JetBrains Mono</name>
  <files>src/app/layout.tsx</files>
  <action>
Replace Poppins font with JetBrains Mono:

1. Change import from `Poppins` to `JetBrains_Mono`:
```typescript
import { JetBrains_Mono } from "next/font/google";
```

2. Update font configuration:
```typescript
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});
```

3. Update html className:
```typescript
<html className={`${jetbrainsMono.variable} dark`} lang="en">
```

Note: JetBrains_Mono uses underscore in import name per next/font/google convention.
  </action>
  <verify>Grep for "JetBrains_Mono" in layout.tsx to confirm import; grep for "--font-jetbrains-mono" to confirm variable</verify>
  <done>JetBrains Mono font configured as the default sans-serif font</done>
</task>

</tasks>

<verification>
- `pnpm build` completes without errors
- Dev server shows violet accents on zinc base
- All corners are sharp (0 radius)
- Text renders in JetBrains Mono
</verification>

<success_criteria>
- components.json has baseColor: "zinc" and iconLibrary: "hugeicons"
- globals.css uses OKLCH values for all theme variables
- globals.css has --radius: 0rem
- layout.tsx imports and applies JetBrains Mono font
- Build passes without errors
</success_criteria>

<output>
After completion, create `.planning/quick/011-update-shadcn-theme-violet-zinc-mira/011-SUMMARY.md`
</output>
