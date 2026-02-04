---
phase: quick-012
plan: 012
subsystem: ui
tags: [react, svg, shadcn-ui, component, mockup]

# Dependency graph
requires:
  - phase: quick-011
    provides: shadcn/ui theme with violet/zinc colors and JetBrains Mono font
provides:
  - IPhoneMockup component for embedding interactive React content in iPhone frame
affects: [marketing-pages, demos, documentation]

# Tech tracking
tech-stack:
  added: []
  patterns: [SVG-based device mockups, children prop for interactive content]

key-files:
  created: [src/components/ui/iphone-mockup.tsx]
  modified: []

key-decisions:
  - "Accept children prop for any React content (not just static images)"
  - "Use calculated percentages for screen positioning to maintain aspect ratio"
  - "Dynamic Island rendered as SVG with camera dot detail"

patterns-established:
  - "Device mockup pattern: SVG frame + absolute positioned content area"
  - "Screen area uses overflow-hidden with calculated border-radius for clipping"

# Metrics
duration: 1min
completed: 2026-02-04
---

# Quick Task 012: iPhone Mockup Component Summary

**Reusable iPhone 15 Pro mockup component accepting interactive React children for marketing demos**

## Performance

- **Duration:** 1 min
- **Started:** 2026-02-04T21:07:46Z
- **Completed:** 2026-02-04T21:08:33Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- Created IPhoneMockup component with iPhone 15 Pro SVG frame
- Dynamic Island with camera dot detail
- Side buttons (silent switch, volume up/down, power button)
- Accepts any React children for interactive demos
- Light/dark mode support via Tailwind variants
- Follows shadcn/ui patterns (ComponentProps, cn(), data-slot)

## Task Commits

Each task was committed atomically:

1. **Task 1: Create IPhoneMockup component** - `b807c30` (feat)

## Files Created/Modified
- `src/components/ui/iphone-mockup.tsx` - iPhone 15 Pro SVG mockup with interactive content area

## Decisions Made

**1. Children prop for interactive content**
- Rationale: Unlike Magic UI reference (src/videoSrc only), this accepts any React node for interactive demos (forms, animations, buttons)
- Enables embedding live app UIs inside phone frame for marketing pages

**2. Calculated percentages for screen positioning**
- Rationale: Using percentages (left: 4.91%, top: 2.18%) maintains correct positioning at any size
- Border-radius: 14.31% / 6.61% matches iPhone screen curve

**3. SVG frame architecture**
- Rationale: Vector graphics scale perfectly, light/dark variants via Tailwind classes
- Side buttons and Dynamic Island add realism for marketing materials

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Component ready for use in landing pages and documentation
- Can be used for hero sections, feature demos, testimonials
- Supports any React content: static images, videos, or interactive UIs

**Usage example:**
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

---
*Quick Task: 012*
*Completed: 2026-02-04*
