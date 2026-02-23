# Lenis Scroll-Pinned Pipeline Design

**Date:** 2026-02-23
**Replaces:** `2026-02-23-pipeline-scroll-animation.md` (IntersectionObserver approach)

---

## Goal

Replace the IntersectionObserver-driven pipeline animation with a Lenis scroll-pinned section. The pipeline visualization stays centred in the viewport while the user scrolls through it; scroll progress drives which pipeline stage is active.

---

## What Changes

| File | Change |
|------|--------|
| `package.json` | Add `lenis` dependency |
| `src/components/marketing/lenis-provider.tsx` | **New.** `"use client"` wrapper around `ReactLenis root`. |
| `src/app/(public)/layout.tsx` | Wrap children in `<LenisProvider>`. |
| `src/components/marketing/pipeline-section.tsx` | **Rewrite.** Scroll-pinned container + `useLenis` progress tracking. Remove IntersectionObserver. |

`pipeline-visualization.tsx`, `globals.css`, and `page.tsx` are **unchanged**.

---

## Scroll-Pinning Mechanics

The outer `<div>` is `300vh` on mobile and `500vh` on desktop (approximately 60vh / 100vh per step). The inner content is `position: sticky; top: 0; height: 100vh` — it locks in the viewport while the user burns through the extra scroll distance.

```
Section outer div: 500vh (desktop) / 300vh (mobile)
 └── Sticky inner: 100vh (always centred)
      ├── Left column: all 5 steps, active one highlighted
      └── Right column: PipelineVisualization (activeStep)

Scroll range = sectionHeight - vh (400vh desktop / 200vh mobile)
Progress = (scroll - sectionTop) / scrollRange  →  0..1
activeStep = clamp(floor(progress * 5), 0, 4)
```

---

## Lenis Setup

`lenis/react` exports `ReactLenis` and `useLenis`. Because `(public)/layout.tsx` is a server component, a thin `"use client"` wrapper is needed.

```tsx
// src/components/marketing/lenis-provider.tsx
"use client";
import { ReactLenis } from "lenis/react";
export function LenisProvider({ children }: { children: React.ReactNode }) {
  return <ReactLenis root>{children}</ReactLenis>;
}
```

`useLenis(callback)` in `PipelineSection` fires on every Lenis scroll tick — no `addEventListener` / cleanup needed.

---

## PipelineSection Architecture

```
<div ref={sectionRef} className="h-[300vh] lg:h-[500vh]">     ← scroll room
  <div className="sticky top-0 h-screen flex items-center">   ← pinned inner
    <div className="container ...">
      <div className="grid lg:grid-cols-2 lg:items-center">
        <StepList steps={steps} activeStep={activeStep} />    ← left column
        <PipelineVisualization activeStep={activeStep} />     ← right column
      </div>
    </div>
  </div>
</div>
```

`useLenis` callback derives `activeStep`:
```ts
const sectionTop = section.offsetTop;
const scrollRange = section.offsetHeight - window.innerHeight;
const progress = (scroll - sectionTop) / scrollRange;     // 0..1
const step = Math.min(4, Math.floor(progress * 5));        // 0..4
setActiveStep(progress >= 0 && progress <= 1 ? step : null);
```

---

## Left Column Behaviour

All 5 steps are always visible. Active step: dot grows + brightens, title goes full white (`text-foreground`). Inactive steps: dimmed dot (`bg-purple-500/40`), muted title. Transitions: `duration-300` on both.

---

## Mobile

Single column below `lg`. Section height `300vh` (60vh per step) — enough scroll room without being excessive on a small screen. Grid collapses: visualization above, steps below it within the sticky container.

---

## Lenis Options

Default Lenis options (`lerp: 0.1`) — no custom config needed. The `<ReactLenis root>` sets smooth scrolling on `document.documentElement`.
