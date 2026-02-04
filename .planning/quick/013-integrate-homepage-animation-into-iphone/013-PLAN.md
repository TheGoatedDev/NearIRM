---
phase: quick
plan: 013
type: execute
wave: 1
depends_on: []
files_modified:
  - src/components/marketing/hero-animation.tsx
autonomous: true
---

<objective>
Integrate the animated phone content from HeroAnimation into the new IPhoneMockup component.

Purpose: Replace the custom phone frame styling with the realistic iPhone 15 Pro SVG mockup while preserving all animation functionality.
Output: HeroAnimation uses IPhoneMockup as its phone frame, with screen content passed as children.
</objective>

<context>
Current state:
- `hero-animation.tsx` has its own phone frame (rounded-[2.5rem], border-4, etc.)
- `iphone-mockup.tsx` is a new SVG-based iPhone 15 Pro mockup accepting children
- The mockup's screen area is positioned at ~5%/2% with ~90%/96% dimensions

IPhoneMockup key details:
- Uses `aspectRatio: "433 / 882"` (~0.49 ratio)
- Screen content area has `borderRadius: "14.31% / 6.61%"` for the rounded corners
- Children render inside the screen area automatically
</context>

<tasks>

<task type="auto">
  <name>Task 1: Refactor HeroAnimation to use IPhoneMockup</name>
  <files>src/components/marketing/hero-animation.tsx</files>
  <action>
1. Import IPhoneMockup from "@/components/ui/iphone-mockup"

2. Replace the outer structure:
   - Keep the outer wrapper div with relative positioning for the glow effect
   - Replace the phone frame div (lines 9-80) with IPhoneMockup
   - Size IPhoneMockup with className="w-64" (the aspect ratio handles height automatically)

3. Extract screen content as IPhoneMockup children:
   - Remove the "Phone frame" div (rounded-[2.5rem], border-4, etc.)
   - Remove the "Phone screen" wrapper div but KEEP its content
   - The screen content should be wrapped in a single div with the gradient background: `className="relative h-full w-full bg-gradient-to-b from-muted/50 to-background p-4"`
   - This inner div contains: status bar, app header, alert indicator, notification card, resolved state

4. Keep the glow effect div OUTSIDE the IPhoneMockup (line 83)

5. Adjust outer container sizing:
   - Change from `h-[500px] w-64` to just `w-64` since IPhoneMockup handles its own aspect ratio
   - The IPhoneMockup at w-64 (256px) will be ~522px tall based on the 433/882 aspect ratio

Final structure should be:
```tsx
<div className="relative mx-auto w-64">
  <IPhoneMockup>
    <div className="relative h-full w-full bg-gradient-to-b from-muted/50 to-background p-4">
      {/* status bar */}
      {/* app header */}
      {/* alert indicator */}
      {/* notification card */}
      {/* resolved state */}
    </div>
  </IPhoneMockup>
  {/* glow effect */}
  <div className="absolute -inset-4 -z-10 rounded-[3rem] bg-purple-500/5 blur-xl" />
</div>
```
  </action>
  <verify>
1. Run `pnpm build` - should compile without errors
2. Run `pnpm dev` and visit homepage - phone should display with iPhone 15 Pro frame
3. Animation cycle should still work: alert pulse -> notification slide -> tap gesture -> resolved state
  </verify>
  <done>
- HeroAnimation imports and uses IPhoneMockup component
- Custom phone frame styling removed (no more border-4, rounded-[2.5rem])
- All animated screen content preserved as children of IPhoneMockup
- Glow effect remains outside the mockup
- Visual appearance shows realistic iPhone 15 Pro frame with Dynamic Island
  </done>
</task>

</tasks>

<verification>
- `pnpm build` completes successfully
- Homepage displays iPhone mockup with animated content
- Animation sequence plays correctly (8-second cycle)
- No visual regression in the alert notification demo
</verification>

<success_criteria>
- IPhoneMockup component is used instead of custom phone frame
- All animations continue to function
- Build passes without TypeScript errors
</success_criteria>

<output>
After completion, create `.planning/quick/013-integrate-homepage-animation-into-iphone/013-SUMMARY.md`
</output>
