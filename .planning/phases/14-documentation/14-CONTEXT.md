# Phase 14: Documentation - Context

**Gathered:** 2026-02-01
**Status:** Ready for planning

<domain>
## Phase Boundary

Documentation site at `/docs` with sidebar navigation, search, getting started guide, feature documentation, API reference, and migration guides. Users can find what they need to set up and use NearIRM.

</domain>

<decisions>
## Implementation Decisions

### Content Structure
- Hybrid organization: Getting Started first, then feature areas, API reference at end
- 2 levels of nesting maximum (Section → Page). Flat and easy to scan.
- Inline essentials, link to extras for deep dives. Core info on page, avoid bouncing.

### Writing Tone & Depth
- Progressive technical level: Quick intro to concept, then dive into specifics. Works for both beginners and experienced DevOps.
- Friendly but professional voice: "Let's set up your first schedule." Conversational but not casual.
- Screenshots sparingly: Only for complex flows. Text-first to reduce maintenance burden.

### Search & Navigation
- Search at top of sidebar, always visible. Primary way to find things.
- Right sidebar "on this page" TOC for long pages. Jump to any section.
- Prev/next navigation at bottom of pages. Encourages linear reading through sections.
- Hamburger menu for mobile navigation. Standard responsive pattern.

### Migration Guide Approach
- Cover PagerDuty and Opsgenie migrations. Two biggest competitors, Atlassian users are target audience.
- Both mapping tables and narrative: Side-by-side concept mapping up front, then explanation below.
- Checklist + key gotchas: High-level steps with callouts for tricky parts. Not click-by-click.
- Focus on what exists: Highlight NearIRM strengths. Don't draw attention to feature gaps.

### Claude's Discretion
- Getting Started guide format (single page vs multi-page) based on content length
- Code example density per page based on what the page covers
- Specific Fumadocs configuration choices

</decisions>

<specifics>
## Specific Ideas

No specific requirements — open to standard approaches

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 14-documentation*
*Context gathered: 2026-02-01*
