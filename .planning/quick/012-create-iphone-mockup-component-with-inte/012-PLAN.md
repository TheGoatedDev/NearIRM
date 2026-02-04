---
id: quick-012
type: quick
title: Create iPhone mockup component with interactive React support
files_modified:
  - src/components/ui/iphone-mockup.tsx
autonomous: true
---

<objective>
Create an iPhone 15 Pro mockup component that renders a realistic phone frame with a screen area that accepts any React children for interactive demos.

Purpose: Enable embedding interactive React components (forms, animations, app UIs) inside a phone frame for marketing/demo purposes on landing pages.

Output: A reusable `IPhoneMockup` component following shadcn/ui patterns.
</objective>

<context>
@src/components/ui/card.tsx (pattern reference for props typing, cn() usage, data-slot)
@src/lib/utils.ts (cn utility)
@src/styles/globals.css (theme variables for light/dark mode)

Reference implementation: Magic UI iPhone component (https://magicui.design/docs/components/iphone)
- Uses SVG for the phone frame with precise dimensions
- Dynamic Island/notch area
- Side buttons (volume, power)
- Screen bezel with rounded corners
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create IPhoneMockup component</name>
  <files>src/components/ui/iphone-mockup.tsx</files>
  <action>
Create the iPhone mockup component with these specifications:

1. **Component structure** (following card.tsx patterns):
   - Use `React.ComponentProps<"div">` for base props typing
   - Add custom props: `children?: React.ReactNode` for screen content
   - Use `cn()` from `@/lib/utils` for class merging
   - Use `data-slot="iphone-mockup"` attribute

2. **SVG frame** (adapted from Magic UI):
   - Viewport: 433x882 (iPhone 15 Pro proportions)
   - Frame color: `fill-[#E5E5E5] dark:fill-[#404040]` for outer frame
   - Inner frame: `fill-white dark:fill-[#262626]`
   - Side buttons: Left side (silent switch, volume up/down), Right side (power)
   - Dynamic Island: Pill shape at top with camera dot

3. **Screen area for children**:
   - Position absolutely within the frame
   - Use calculated percentages for positioning:
     - left: 4.91%, top: 2.18%, width: 89.95%, height: 95.63%
     - border-radius: 14.31% / 6.61% (matches screen curve)
   - `overflow-hidden` to clip content to screen bounds
   - Children render INSIDE screen area (interactive, not just images)

4. **Responsive sizing**:
   - Default: `w-full` with aspect-ratio constraint
   - Accept className for custom sizing (e.g., `w-[300px]`, `max-w-sm`)

5. **Export pattern**:
   ```typescript
   export { IPhoneMockup }
   ```

Key difference from Magic UI: Support `children` prop for ANY React content, not just `src`/`videoSrc` for static media. This enables interactive demos.
  </action>
  <verify>
    - File exists at src/components/ui/iphone-mockup.tsx
    - TypeScript compiles without errors: `pnpm tsc --noEmit`
    - Component exports IPhoneMockup function
  </verify>
  <done>
    - IPhoneMockup component created with SVG frame, dynamic island, side buttons
    - Accepts children prop for interactive React content in screen area
    - Follows shadcn/ui patterns (ComponentProps, cn(), data-slot)
    - Supports light/dark mode via CSS variables
  </done>
</task>

</tasks>

<verification>
- `pnpm tsc --noEmit` passes
- Component can be imported: `import { IPhoneMockup } from "@/components/ui/iphone-mockup"`
- Renders phone frame with children visible in screen area
</verification>

<success_criteria>
- IPhoneMockup component exists and exports correctly
- SVG renders iPhone 15 Pro frame with dynamic island and side buttons
- Children prop accepts any React node and renders within screen bounds
- Light/dark mode styling works via Tailwind dark: variants
- Component follows established shadcn/ui patterns
</success_criteria>

<output>
Component ready at: src/components/ui/iphone-mockup.tsx

Usage example:
```tsx
import { IPhoneMockup } from "@/components/ui/iphone-mockup"

<IPhoneMockup className="w-[300px]">
  <div className="h-full bg-gradient-to-b from-violet-500 to-purple-600 p-4">
    <h1 className="text-white text-lg font-bold">My App</h1>
    <button className="mt-4 bg-white text-purple-600 px-4 py-2 rounded">
      Interactive Button
    </button>
  </div>
</IPhoneMockup>
```
</output>
