# Pipeline Scroll Animation Design

**Date:** 2026-02-23
**Section:** "From webhook to phone in seconds" (`#pipeline`)
**Approach:** IntersectionObserver per step + sticky right panel

---

## Goal

Animate the pipeline visualization so that as the user scrolls down through the five left-column steps, the right-column visualization highlights the corresponding stage in sync.

---

## Component Changes

| File | Change |
|------|--------|
| `src/components/marketing/pipeline-section.tsx` | **New.** Client component owning `activeStep` state. Renders both columns. |
| `src/components/marketing/pipeline-visualization.tsx` | **Updated.** Add `activeStep: number \| null` prop. Apply conditional styles per step. |
| `src/app/(public)/page.tsx` | **Minor.** Replace inline pipeline grid with `<PipelineSection steps={pipelineSteps} />`. |
| `src/styles/globals.css` | **Minor.** Add `connector-flow` and `card-glow` keyframes. |

---

## Layout

- **Left column:** 5 step rows, each with an `IntersectionObserver`. Each step has `min-height ~120px` so the right panel has time to respond cleanly between steps.
- **Right column:** `sticky top-24` — stays in view the entire time the left steps scroll.
- **Mobile (`lg:hidden`):** Single column, right panel below steps, static (no observer, no sticky). Existing `FadeIn` behaviour preserved.

---

## State

```ts
const [activeStep, setActiveStep] = useState<number | null>(null);
```

Starts `null` (no step highlighted until one is observed). Lives in `PipelineSection`.

---

## IntersectionObserver Setup

Each step row gets its own observer via `useEffect` + `useRef`.

```ts
rootMargin: "-20% 0px -50% 0px"
threshold: 0
```

This creates a trigger band in the top 30% of the viewport. When a step's top edge enters this band, `setActiveStep(index)` is called. Observers are **not** disconnected after firing, so scrolling back up re-activates earlier steps correctly.

---

## Per-Step Visual States (Right Panel)

| activeStep | Visual change |
|------------|--------------|
| `0` — Webhook received | Webhook card: border brightens to `border-red-400`, add `animate-card-glow` (purple glow pulse). Small animated "incoming" dot in top-right corner. |
| `1` — Normalized & deduplicated | Normalize then Deduplicate pills light up (staggered 150ms): brighter background, scale up slightly. |
| `2` — Matched to policy | Match Policy pill lights up. All three pills remain active. |
| `3` — On-call person found | Wednesday circle pulses (scale + opacity). Alex Chen row gets a green shimmer highlight on background. |
| `4` — Notified instantly | Push card fires: `animate-ring` (expanding ring), icon `animate-bounce`. |

---

## Connector Animations

The three dashed vertical connectors each become "active" when the step **below** them is active (i.e., connector 0→1 active when `activeStep >= 1`).

Active connectors switch from a static dashed border to an animated flowing gradient:

```css
@keyframes connector-flow {
  from { background-position-y: 0px; }
  to   { background-position-y: 20px; }
}
```

Background: `repeating-linear-gradient(to bottom, purple 0, purple 4px, transparent 4px, transparent 10px)` animating position downward — no SVG needed.

---

## Left Timeline Active State

- **Active step:** dot scales up (`h-3 w-3` → `h-4 w-4`), becomes `bg-purple-400`. Title goes full `text-foreground` brightness.
- **Inactive steps:** title `text-muted-foreground`, dot `bg-purple-500/40`.
- Transitions: `transition-all duration-300` on dot and text.

---

## New CSS Keyframes (globals.css)

```css
@keyframes connector-flow {
  from { background-position-y: 0px; }
  to   { background-position-y: 20px; }
}

@keyframes card-glow {
  0%, 100% { box-shadow: 0 0 0 0 oklch(0.65 0.22 285 / 0.15); }
  50%       { box-shadow: 0 0 18px 4px oklch(0.65 0.22 285 / 0.25); }
}
```

---

## Mobile Behaviour

Below `lg` breakpoint: right panel renders statically below the left steps, wrapped in `FadeIn`. No sticky, no observers. Preserves existing experience on small screens without added complexity.
