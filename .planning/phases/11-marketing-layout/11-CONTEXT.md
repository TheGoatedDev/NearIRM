# Phase 11: Marketing Layout - Context

**Gathered:** 2026-01-31
**Status:** Ready for planning

<domain>
## Phase Boundary

Consistent header, footer, and responsive layout shell for marketing pages. Works on mobile (375px minimum). Actual page content (home, features, pricing) comes in Phase 13.

</domain>

<decisions>
## Implementation Decisions

### Header design
- Logo links to home page (`/`) always, even when authenticated
- Navigation links: Features, Pricing, Docs, Blog
- CTA buttons: Login (secondary) + Sign Up (primary)
- Fixed at top, transforms on scroll:
  - At top of page: full-width, standard appearance
  - After scrolling: floating pill with top margin, semi-transparent background

### Footer structure
- Multi-column layout: Product, Company, Resources, Legal
- No social links
- No newsletter signup
- Bottom row: Logo + copyright + legal links (Privacy, Terms)

### Mobile navigation
- Hamburger menu with slide-in drawer from left
- Breakpoint: 768px (tablets and phones get mobile nav)
- Drawer includes Login + Sign Up buttons at bottom
- Nav links same as desktop: Features, Pricing, Docs, Blog

### Visual foundation
- Dark mode only, no light/dark toggle
- Purple-based color scheme (modern, creative)
- Vibe: Linear-inspired (clean, refined, purple accents, smooth)
- Dark backgrounds throughout marketing pages

### Claude's Discretion
- Exact purple shades and accent colors
- Typography scale and font choices
- Spacing rhythm and padding values
- Header scroll transition timing and animation
- Drawer animation duration and easing
- Footer column content (specific links within categories)

</decisions>

<specifics>
## Specific Ideas

- Header scroll behavior: starts full-width at top, becomes floating pill with margin and transparency after scrolling — still fixed, just transforms appearance
- Linear as the visual reference — dark, purple, refined, modern SaaS aesthetic

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 11-marketing-layout*
*Context gathered: 2026-01-31*
