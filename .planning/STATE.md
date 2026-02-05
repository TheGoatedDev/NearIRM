# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-01-31)

**Core value:** Alerts reach the right person, reliably, every time.
**Current focus:** v1.2 Milestone complete - ready for archive

## Current Position

Phase: 15 of 15 (Blog)
Plan: 4 of 4 in current phase
Status: Complete
Last activity: 2026-02-02 — Phase 15 verified (5/5 criteria passed)

Progress: [██████████████████████████████] 100% (v1.0+v1.1+v1.2 complete)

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
| 13-marketing-pages | 6/6 | 15min | 2.5min |
| 14-documentation | 5/5 | 20min | 4min |
| 15-blog | 4/4 | 44min | 11min |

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

**Phase 14 Implementation Decisions:**
- Use fumadocs-ui/provider/next for Next.js framework integration
- @/.source path alias for generated content directory
- Flat sidebar with separator headers (no collapsible folders)
- Nav header with Home, Pricing, Dashboard links for marketing site navigation
- Fumadocs CSS imported in docs layout only (not root layout)
- URL-based authentication (integrationId in URL, no separate API keys)
- Migration guides focus on essential alerting, not all competitor features

**Phase 15-01 Implementation Decisions:**
- Used fumadocs-mdx defineCollections (not separate content-collections package) for consistency with docs
- Reading time calculated at runtime via getRawText() instead of at build time (fumadocs-mdx limitation)
- Fixed DocsLayout links prop location (fumadocs-ui API changed in recent version)

**Phase 15-02 Implementation Decisions:**
- BlogPostPreview type excludes functions for Server/Client Component boundary serialization
- Date serialized as ISO string for client transport
- Magazine layout with featured first post spanning 2 columns on desktop
- 9 posts per page with ellipsis pagination

**Phase 15-03 Implementation Decisions:**
- Used fumadocs-core TOCItemType for TOC structure (consistent with docs)
- Related posts scored by shared category count, sorted by score then date
- OG image matches existing /api/og design with NearIRM Blog branding

**Quick Task 007 Implementation Decisions:**
- Tailwind v4 container class no longer auto-centers (requires explicit mx-auto)

### Pending Todos

None yet.

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|
| 006 | Create custom blog MDX components using shadcn/ui | 2026-02-02 | 6fb05e3 | [006-create-custom-blog-mdx-components-using-](./quick/006-create-custom-blog-mdx-components-using-/) |
| 007 | Fix header and footer content centering with mx-auto | 2026-02-02 | 50ebda8 | [007-fix-header-footer-content-centering-x-margin](./quick/007-fix-header-footer-content-centering-x-margin/) |
| 008 | Fix Docker build ESM require error in env.js | 2026-02-02 | 7ef9667 | [008-fix-docker-build-esm-require-error-in-en](./quick/008-fix-docker-build-esm-require-error-in-en/) |
| 009 | Fix all lint issues from pnpm check --unsafe | 2026-02-02 | 3a80a8b | [009-pnpm-check-unsafe-and-fix-all-issues](./quick/009-pnpm-check-unsafe-and-fix-all-issues/) |
| 010 | Fix pnpm build and Docker build errors | 2026-02-02 | 2d9723a | [010-fix-pnpm-build-and-docker-build-typescri](./quick/010-fix-pnpm-build-and-docker-build-typescri/) |
| 011 | Update shadcn theme to violet/zinc mira style | 2026-02-04 | 0509876 | [011-update-shadcn-theme-violet-zinc-mira](./quick/011-update-shadcn-theme-violet-zinc-mira/) |
| 012 | Create iPhone mockup component with interactive React support | 2026-02-04 | b807c30 | [012-create-iphone-mockup-component-with-inte](./quick/012-create-iphone-mockup-component-with-inte/) |
| 013 | Integrate homepage animation into iPhone mockup | 2026-02-04 | 60cc616 | [013-integrate-homepage-animation-into-iphone](./quick/013-integrate-homepage-animation-into-iphone/) |
| 014 | Scale down hero animation content for iPhone mockup | 2026-02-04 | 7964a6b | [014-scale-down-hero-animation-content-for-ip](./quick/014-scale-down-hero-animation-content-for-ip/) |
| 015 | Move settings pages to /dashboard/settings route | 2026-02-05 | 27f6189 | [015-move-settings-page-to-dashboard-route-gr](./quick/015-move-settings-page-to-dashboard-route-gr/) |

### Blockers/Concerns

**Phase 15-03 Complete — Blog Post Page:**
- Individual blog post route with MDX rendering
- TOC sidebar navigation (sticky, desktop only)
- Related posts section with category scoring
- Dynamic OG images per post
- JSON-LD BlogPosting structured data

**Next Plans in Phase 15:**
- 15-04: RSS feed generation

## Session Continuity

Last session: 2026-02-05
Stopped at: Completed quick task 015 (Move settings pages to /dashboard/settings route)
Resume file: None
Next: Run /gsd:complete-milestone to archive v1.2
