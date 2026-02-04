---
phase: quick-014
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/components/marketing/hero-animation.tsx
autonomous: true

must_haves:
  truths:
    - "Animation content fits within iPhone mockup screen area without overflow"
    - "All UI elements remain visually balanced and readable"
    - "Animation sequence continues to work correctly"
  artifacts:
    - path: "src/components/marketing/hero-animation.tsx"
      provides: "Scaled down hero animation content"
      contains: "p-2"
  key_links:
    - from: "src/components/marketing/hero-animation.tsx"
      to: "src/components/ui/iphone-mockup.tsx"
      via: "IPhoneMockup wrapper component"
      pattern: "<IPhoneMockup>"
---

<objective>
Scale down content elements within HeroAnimation to fit the iPhone mockup's tall aspect ratio (433:882).

Purpose: The current content sizing was designed for a different phone frame. Elements are too large and overflow the screen area within the new IPhoneMockup component.

Output: Updated hero-animation.tsx with proportionally scaled down padding, margins, and icon sizes.
</objective>

<context>
@src/components/marketing/hero-animation.tsx
@src/components/ui/iphone-mockup.tsx (reference only - DO NOT MODIFY)
</context>

<tasks>

<task type="auto">
  <name>Task 1: Scale down HeroAnimation content elements</name>
  <files>src/components/marketing/hero-animation.tsx</files>
  <action>
Update the following Tailwind classes to proportionally scale down content:

**Outer wrapper and padding:**
- Keep outer wrapper `w-64` (controls overall mockup size)
- Content area: `p-4` -> `p-2`

**Status bar:**
- `mb-8` -> `mb-4`

**App header:**
- Icon container: `h-8 w-8` -> `h-6 w-6`
- Icon inside: `h-4 w-4` -> `h-3 w-3`
- Title: keep `text-sm`
- Margin: `mb-6` -> `mb-4`

**Alert indicator:**
- Position: `top-20 right-6` -> `top-14 right-4`
- Bell icon: `h-5 w-5` -> `h-4 w-4`
- Alert dot: `h-3 w-3` -> `h-2 w-2`

**Notification card:**
- Card padding: `p-4` -> `p-3`
- Icon container: `h-10 w-10` -> `h-8 w-8`
- Alert icon: `h-5 w-5` -> `h-4 w-4`
- Keep text sizes (`text-sm`, `text-xs`)
- Button: `py-2` -> `py-1.5`
- Button margin: `mt-4` -> `mt-3`

**Resolved state:**
- Check circle: `h-16 w-16` -> `h-12 w-12`
- Check icon: `h-8 w-8` -> `h-6 w-6`
- Margin: `mb-3` -> `mb-2`
- Keep text sizes
  </action>
  <verify>
Run `pnpm dev` and visually inspect the hero animation at http://localhost:3000 - all content should fit within the iPhone mockup's screen area without overflow or clipping.
  </verify>
  <done>
All content elements scaled down proportionally, fitting within the iPhone mockup's tall aspect ratio. Animation sequence still functions correctly.
  </done>
</task>

</tasks>

<verification>
- [ ] No TypeScript errors: `pnpm typecheck` passes
- [ ] Content fits within iPhone mockup screen bounds
- [ ] All animation states (alert indicator, notification slide, tap gesture, resolved state) display correctly
- [ ] Text remains readable at scaled sizes
</verification>

<success_criteria>
HeroAnimation content fits comfortably within the IPhoneMockup component's screen area with appropriate visual spacing. No elements overflow or get clipped by the mockup frame.
</success_criteria>

<output>
After completion, create `.planning/quick/014-scale-down-hero-animation-content-for-ip/014-SUMMARY.md`
</output>
