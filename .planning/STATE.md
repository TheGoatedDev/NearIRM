# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-01-31)

**Core value:** Alerts reach the right person, reliably, every time.
**Current focus:** Phase 13 - Marketing Pages (in progress)

## Current Position

Phase: 13 of 15 (Marketing Pages)
Plan: 5 of 6 in current phase
Status: In progress
Last activity: 2026-02-01 — Completed 13-05-PLAN.md (contact page)

Progress: [█████████████████░░░░░░░░░░░] 81% (v1.0+v1.1 complete, v1.2 phases 10-12 complete, 13-01 to 13-05 done)

## Previous Milestone Performance (v1.0 + v1.1)

**Velocity:**
- Total plans completed: 46
- Average duration: 5.5min
- Total execution time: 182min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-infrastructure-teams | 4/4 | 12min | 3min |
| 02-alert-ingestion | 6/6 | 21min | 3.5min |
| 03-schedules-user-preferences | 10/10 | 26.4min | 2.64min |
| 04-notification-policies | 5/5 | 12.2min | 2.44min |
| 05-alert-lifecycle-escalation | 7/7 | 22.4min | 3.2min |
| 06-foundation-pages | 4/4 | 53min | 13.3min |
| 07-complex-configuration | 6/6 | 24min | 4min |
| 08-alert-management | 4/4 | 10min | 2.5min |
| 09-settings-hub | 5/5 | 16min | 3.2min |

*v1.2 metrics will be tracked from Phase 10 onwards*

**v1.2 Milestone Performance:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 10-route-structure-foundation | 3/3 | 12min | 4min |
| 11-marketing-layout | 2/2 | 4min | 2min |
| 12-seo-foundation | 3/3 | 11min | 3.7min |
| 13-marketing-pages | 5/6 | 12min | 2.4min |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

**v1.2 Roadmap Decisions:**
- v1.2: Route groups for marketing vs authenticated pages (enables distinct layouts)
- v1.2: Fumadocs for documentation (native App Router, Tailwind v4 compatible)
- v1.2: Content Collections for blog (replaces abandoned Contentlayer)
- v1.2: Static MDX blog (no CMS, keeps deployment simple)
- v1.2: English only for v1.2 (defer multi-language until international demand)

**Phase 10 Implementation Decisions:**
- Keep `/settings` at root level (no `/dashboard` prefix) - top-level section but still in `(dashboard)` route group
- Preserve email verification flow (redirect to `/auth/verify-email` after signup) - maintains security
- Use `proxy.ts` for auth guards (Next.js 16 deprecates middleware.ts)
- Validate redirect URLs are internal - prevents open redirect vulnerabilities
- Separate login and signup pages - clearer UX than combined form
- Logo links to /dashboard when authenticated - clearer navigation intent
- Remove old auth pages - all replaced by (public) routes

**Phase 11 Implementation Decisions:**
- Purple-400 for hover states (Linear-inspired, using Tailwind built-in colors)
- 20px scroll threshold for header transformation
- SheetClose wrapper for auto-close on navigation
- Purple 270 hue for custom CSS variables (vibrant but not oversaturated)
- Server component footer (no client JS needed)
- pt-16 padding for fixed header space

**Phase 12 Implementation Decisions:**
- Use @takumi-rs/image-response for OG images (native binary performance)
- Set metadataBase to https://nearirm.com (production URL for all relative metadata resolution)
- Use Node.js runtime for OG images (Takumi native bindings incompatible with Edge runtime in Turbopack)
- Sitemap includes home/login/signup only (marketing pages added in Phase 13)
- .tsx extension for JsonLd component (JSX return type)
- Login page noindex (low SEO value for auth pages)
- Signup page indexed (conversion target)

**Phase 13 Implementation Decisions:**
- CSS animations over Framer Motion (zero bundle overhead, native looping)
- Lucide icons for integration logos (already installed, tree-shakable)
- Placeholder company logos for social proof (real logos post-launch)
- role="img" with aria-label for placeholder screenshot divs (accessibility compliance)
- Pain point cards with destructive border styling (border-l-destructive/50)
- Comparison tables use alternating row colors for readability
- Migration guide links to /docs placeholder (works after Phase 14)
- Native details/summary for FAQ (no accordion JS needed)
- Static cost comparison for 10-person team (not interactive calculator)
- Turnstile optional for contact form (graceful degradation in dev)
- Email delivery only for contact form (no database storage)
- Toast + clear form on success (no thank-you page redirect)

### Pending Todos

None yet.

### Blockers/Concerns

**Phase 13 In Progress - Marketing Pages:**
- 13-01: Home page with animated hero, features, social proof, CTAs
- 13-02: Features page with capability grid, comparison table, integration section
- 13-03: Pricing page with toggle, FAQ, cost comparison
- 13-04: Why NearIRM page with pain-focused narrative and comparison table
- 13-05: Contact page with Turnstile-protected form and SMTP delivery
- Remaining: 13-06 (verification)

**v1.2 Marketing Site — Next Steps:**
- No documentation framework installed yet (Phase 14)
- Research validated: Fumadocs v16 compatible with Tailwind v4
- Content Collections actively maintained (Contentlayer replacement)

## Session Continuity

Last session: 2026-02-01
Stopped at: Completed 13-05-PLAN.md (contact page)
Resume file: None
Next: 13-06-PLAN.md (phase verification)
