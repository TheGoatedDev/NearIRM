---
phase: 13-marketing-pages
plan: 01
subsystem: marketing-frontend
tags: [home-page, css-animations, hero, cta, marketing]
requires:
  - "Phase 12 (SEO Foundation) - metadata patterns, JSON-LD"
  - "Phase 11 (Marketing Layout) - header, footer, layout structure"
provides:
  - "Complete home page with hero, features, social proof, and CTAs"
  - "HeroAnimation component with 15-second CSS animation loop"
  - "Centralized pricing constants (PRICING)"
affects:
  - "Phase 13 plans 02-06 (features, pricing pages import PRICING)"
  - "Future landing pages can reuse HeroAnimation pattern"
tech-stack:
  added: []
  patterns:
    - "CSS keyframe animations for looping sequences"
    - "GPU-accelerated transform/opacity animations"
key-files:
  created:
    - src/lib/pricing.ts
    - src/components/marketing/hero-animation.tsx
  modified:
    - src/app/(public)/page.tsx
    - src/styles/globals.css
decisions:
  - decision: "CSS animations over Framer Motion"
    rationale: "Zero bundle overhead, native looping support, sufficient for simple notification sequence"
  - decision: "Lucide icons for integration logos"
    rationale: "Already installed, tree-shakable, consistent with existing UI"
  - decision: "Placeholder company logos for social proof"
    rationale: "Real logos to be added post-launch when testimonials available"
metrics:
  duration: "2 minutes"
  completed: "2026-02-01"
---

# Phase 13 Plan 01: Home Page with Animated Hero Summary

CSS-animated hero mockup showing alert notification flow (15s loop), pain-focused value proposition headline, feature cards, and CTAs to signup.

## What Was Built

### Hero Animation Component
Created `src/components/marketing/hero-animation.tsx` with:
- Phone frame mockup using CSS (rounded corners, shadow, screen content)
- Four-stage animation sequence:
  1. Alert indicator pulses (0-20%)
  2. Notification card slides down (20-40%)
  3. Acknowledge button tap gesture (40-60%)
  4. Checkmark resolution appears (60-80%)
  5. Reset for loop (80-100%)
- All animations use `transform` and `opacity` only (GPU-accelerated)
- 15-second infinite loop via CSS `animation-iteration-count: infinite`

### Pricing Constants
Created `src/lib/pricing.ts`:
```typescript
export const PRICING = {
  monthly: 29,
  annual: 290,
  get savings() {
    return Math.round((1 - this.annual / (this.monthly * 12)) * 100);
  },
} as const;
```
Used in JSON-LD structured data; will be consumed by pricing page.

### Complete Home Page
Replaced placeholder home page with full marketing content:

1. **Hero Section**
   - Headline: "On-call shouldn't be complicated" (pain-focused per CONTEXT.md)
   - Subheadline emphasizing simplicity and reliability
   - Primary CTA: "Get started free" -> /signup
   - Secondary CTA: "See how it works" -> #features anchor
   - Integration logos: Grafana, Prometheus, Custom webhooks (Lucide icons)

2. **Social Proof Section**
   - "Trusted by on-call teams" heading
   - 5 placeholder logo slots (gray rounded boxes with pulse animation)

3. **Feature Highlights Section**
   - 3-column responsive grid
   - Feature cards with purple accent icons:
     - Bell: "Instant Alerts" - push, WhatsApp, or email
     - Users: "Team Routing" - automatic routing to on-call team
     - Calendar: "Smart Schedules" - rotations in minutes

4. **Bottom CTA Section**
   - "Ready to simplify on-call?" heading
   - "Get started free" button
   - "No credit card required" subtext

## CSS Keyframes Added

Added 5 keyframes to `src/styles/globals.css`:
- `alert-pulse` - pulsing red dot indicator
- `notification-slide` - notification card entrance
- `tap-gesture` - button press animation
- `tap-ripple` - ripple effect on tap
- `check-appear` - checkmark scale-in with bounce

Animation classes:
- `.animate-alert-pulse`
- `.animate-notification-slide`
- `.animate-tap-gesture`
- `.animate-check-appear`

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

| Criterion | Status |
|-----------|--------|
| TypeScript compilation | Passed |
| HeroAnimation component exists (88 lines) | Passed |
| Home page exists (224 lines) | Passed |
| PRICING exported | Passed |
| HeroAnimation import pattern | Passed |
| /signup link pattern | Passed (2 instances) |

## Files Changed

| File | Change Type | Lines |
|------|-------------|-------|
| src/lib/pricing.ts | Created | 7 |
| src/components/marketing/hero-animation.tsx | Created | 88 |
| src/styles/globals.css | Modified | +73 |
| src/app/(public)/page.tsx | Modified | +150 |

## Commits

| Hash | Message |
|------|---------|
| 95a4d72 | feat(13-01): add pricing constants and hero animation component |
| 87c0d23 | feat(13-01): build complete home page with hero, features, and CTAs |

## Next Phase Readiness

Ready for Phase 13 plans 02-06:
- PRICING constant available for pricing page
- Hero animation pattern can be referenced for features page visuals
- Marketing layout (header/footer) already integrated
- Purple accent colors established for consistency

No blockers identified.
