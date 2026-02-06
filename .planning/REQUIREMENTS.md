# Requirements: NearIRM v1.2

**Defined:** 2026-01-31
**Core Value:** Alerts reach the right person, reliably, every time.
**Milestone Focus:** Marketing site, documentation, and SEO — establish public presence and convert visitors to users.

## v1.2 Requirements

Requirements for this milestone. Each maps to roadmap phases.

### Route Infrastructure

- [ ] **ROUTE-01**: Root `/` displays marketing home page (not dashboard)
- [ ] **ROUTE-02**: Dashboard accessible at `/dashboard` for authenticated users
- [ ] **ROUTE-03**: Auth redirects point to `/dashboard` after login
- [ ] **ROUTE-04**: Marketing pages use `(marketing)` route group with shared layout
- [ ] **ROUTE-05**: Authenticated pages use `(authenticated)` route group with sidebar

### Marketing Layout

- [ ] **LAYOUT-01**: Marketing header with logo and navigation (Home, Features, Pricing, Docs, Blog)
- [ ] **LAYOUT-02**: Marketing footer with links, legal, and social
- [ ] **LAYOUT-03**: Marketing layout is mobile responsive (375px minimum)
- [ ] **LAYOUT-04**: CTA buttons in header lead to signup/login

### Landing Page

- [ ] **HOME-01**: Hero section with animated mockup showing alert flow (15-second loop)
- [ ] **HOME-02**: Clear value proposition headline and subhead (PagerDuty alternative positioning)
- [ ] **HOME-03**: Social proof section with placeholder for testimonials/logos
- [ ] **HOME-04**: Feature highlight section with key capabilities
- [ ] **HOME-05**: CTA buttons throughout page leading to signup

### Features Page

- [ ] **FEAT-01**: Feature grid with icons showcasing key capabilities
- [ ] **FEAT-02**: Feature detail sections with screenshots/mockups
- [ ] **FEAT-03**: Comparison table (NearIRM vs competitors feature matrix)
- [ ] **FEAT-04**: Integration logos section (Grafana, Prometheus, Slack, etc.)

### Pricing Page

- [ ] **PRICE-01**: Single tier pricing card with clear price and feature list
- [ ] **PRICE-02**: Annual/monthly billing toggle showing savings
- [ ] **PRICE-03**: FAQ section answering common pricing questions
- [ ] **PRICE-04**: Cost calculator comparing NearIRM vs PagerDuty at different team sizes
- [ ] **PRICE-05**: CTA button linking to signup with trial

### Why NearIRM (Comparison)

- [ ] **COMPARE-01**: Pain points section describing problems with complex enterprise tools
- [ ] **COMPARE-02**: Head-to-head comparison table (NearIRM vs PagerDuty features/pricing)
- [ ] **COMPARE-03**: Migration guide teaser with link to documentation

### Documentation

- [ ] **DOCS-01**: Documentation site using Fumadocs with sidebar navigation
- [ ] **DOCS-02**: Documentation search functionality
- [ ] **DOCS-03**: Getting started guide for new users
- [ ] **DOCS-04**: Feature documentation (policies, schedules, integrations, alerts)
- [ ] **DOCS-05**: API reference (webhook formats, authentication, examples)
- [ ] **DOCS-06**: Migration from PagerDuty guide

### Blog

- [ ] **BLOG-01**: Blog index page with category filtering
- [ ] **BLOG-02**: Individual blog post pages with proper MDX styling
- [ ] **BLOG-03**: RSS feed for blog posts
- [ ] **BLOG-04**: Author attribution with avatar on posts
- [ ] **BLOG-05**: Blog posts stored as MDX files in repository

### SEO

- [ ] **SEO-01**: Meta tags (title, description) on all pages
- [ ] **SEO-02**: Open Graph tags for social sharing
- [ ] **SEO-03**: Sitemap.ts generating dynamic sitemap
- [ ] **SEO-04**: Robots.txt configured correctly
- [ ] **SEO-05**: JSON-LD structured data on key pages (Organization, Product, FAQ)
- [ ] **SEO-06**: Dynamic OG images generated for blog posts and docs

### Contact

- [ ] **CONTACT-01**: Contact page with form
- [ ] **CONTACT-02**: Form submissions delivered via email
- [ ] **CONTACT-03**: Form validation with error messages

### Polar Payment Integration

- [x] **POLAR-01**: Polar.sh SDK installed and configured with BetterAuth integration
- [x] **POLAR-02**: Subscription checkout flow works end-to-end (user can subscribe)
- [x] **POLAR-03**: Billing portal accessible from settings page (replaces Stripe portal)
- [x] **POLAR-04**: Webhook handlers process Polar events (subscription created, cancelled, updated)
- [x] **POLAR-05**: Existing Stripe code and references fully removed from codebase

## Future Requirements

Deferred to v1.3 or later. Tracked but not in current roadmap.

### Enhanced Marketing

- **MARKET-01**: A/B testing infrastructure for landing page variants
- **MARKET-02**: Multi-language support (i18n)
- **MARKET-03**: Video product tour/demo
- **MARKET-04**: Customer testimonials with real quotes

### Advanced Documentation

- **DOCS-07**: Interactive API playground
- **DOCS-08**: Video tutorials embedded in docs
- **DOCS-09**: Community forum integration

### Growth

- **GROWTH-01**: Referral program
- **GROWTH-02**: Live chat widget
- **GROWTH-03**: In-app product tours

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| CMS for blog | Static MDX files sufficient; keeps deployment simple |
| Multi-language | English only for v1.2; add when international demand exists |
| Video content | Expensive to produce; written docs more searchable |
| Live chat | Support burden without team to staff it |
| Community forum | Moderation burden; defer until user base grows |
| AI chatbot for docs | Complexity without proven value |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| ROUTE-01 | Phase 10 | Complete |
| ROUTE-02 | Phase 10 | Complete |
| ROUTE-03 | Phase 10 | Complete |
| ROUTE-04 | Phase 10 | Complete |
| ROUTE-05 | Phase 10 | Complete |
| LAYOUT-01 | Phase 11 | Complete |
| LAYOUT-02 | Phase 11 | Complete |
| LAYOUT-03 | Phase 11 | Complete |
| LAYOUT-04 | Phase 11 | Complete |
| SEO-01 | Phase 12 | Complete |
| SEO-02 | Phase 12 | Complete |
| SEO-03 | Phase 12 | Complete |
| SEO-04 | Phase 12 | Complete |
| SEO-05 | Phase 12 | Complete |
| SEO-06 | Phase 12 | Complete |
| HOME-01 | Phase 13 | Complete |
| HOME-02 | Phase 13 | Complete |
| HOME-03 | Phase 13 | Complete |
| HOME-04 | Phase 13 | Complete |
| HOME-05 | Phase 13 | Complete |
| FEAT-01 | Phase 13 | Complete |
| FEAT-02 | Phase 13 | Complete |
| FEAT-03 | Phase 13 | Complete |
| FEAT-04 | Phase 13 | Complete |
| PRICE-01 | Phase 13 | Complete |
| PRICE-02 | Phase 13 | Complete |
| PRICE-03 | Phase 13 | Complete |
| PRICE-04 | Phase 13 | Complete |
| PRICE-05 | Phase 13 | Complete |
| COMPARE-01 | Phase 13 | Complete |
| COMPARE-02 | Phase 13 | Complete |
| COMPARE-03 | Phase 13 | Complete |
| CONTACT-01 | Phase 13 | Complete |
| CONTACT-02 | Phase 13 | Complete |
| CONTACT-03 | Phase 13 | Complete |
| DOCS-01 | Phase 14 | Complete |
| DOCS-02 | Phase 14 | Complete |
| DOCS-03 | Phase 14 | Complete |
| DOCS-04 | Phase 14 | Complete |
| DOCS-05 | Phase 14 | Complete |
| DOCS-06 | Phase 14 | Complete |
| BLOG-01 | Phase 15 | Complete |
| BLOG-02 | Phase 15 | Complete |
| BLOG-03 | Phase 15 | Complete |
| BLOG-04 | Phase 15 | Complete |
| BLOG-05 | Phase 15 | Complete |
| POLAR-01 | Phase 16 | Complete |
| POLAR-02 | Phase 16 | Complete |
| POLAR-03 | Phase 16 | Complete |
| POLAR-04 | Phase 16 | Complete |
| POLAR-05 | Phase 16 | Complete |

**Coverage:**
- v1.2 requirements: 51 total
- Mapped to phases: 51 (100%)
- Unmapped: 0

**Phase breakdown:**
- Phase 10 (Route Structure): 5 requirements (ROUTE 1-5)
- Phase 11 (Marketing Layout): 4 requirements (LAYOUT 1-4)
- Phase 12 (SEO Foundation): 6 requirements (SEO 1-6)
- Phase 13 (Marketing Pages): 20 requirements (HOME 1-5, FEAT 1-4, PRICE 1-5, COMPARE 1-3, CONTACT 1-3)
- Phase 14 (Documentation): 6 requirements (DOCS 1-6)
- Phase 15 (Blog): 5 requirements (BLOG 1-5)
- Phase 16 (Polar Payment): 5 requirements (POLAR 1-5)

---
*Requirements defined: 2026-01-31*
*Last updated: 2026-02-05 after Phase 16 completion*
