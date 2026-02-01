# Phase 14: Documentation - Research

**Researched:** 2026-02-01
**Domain:** Documentation framework (Fumadocs), technical writing, content architecture
**Confidence:** HIGH

## Summary

This research covers implementing a documentation site using Fumadocs, a React.js documentation framework built natively for Next.js App Router. The standard approach uses Fumadocs for the docs framework, MDX for content authoring, and built-in Orama search. Documentation follows a hybrid content structure with Getting Started first, feature areas second, and API reference last, maintaining 2 levels of nesting maximum.

Key findings:
- **Fumadocs v16** is the current stable version with native Tailwind CSS v4 support and shadcn/ui integration
- **Content structure** uses meta.json files for navigation configuration and MDX frontmatter for page metadata
- **Search** via Orama is built-in and free, requiring minimal configuration for self-hosted deployment
- **Writing best practices** emphasize clarity over eloquence, progressive disclosure, and code examples over prose
- **API documentation** requires five core sections: resource descriptions, endpoints, parameters, request examples, and response examples

**Primary recommendation:** Use Fumadocs with file-based MDX content, Orama search, and progressive documentation structure that serves both beginners and experienced users.

---

## Standard Stack

The established libraries/tools for documentation in the Next.js ecosystem:

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| fumadocs-core | ^16.0.4 | Document search, content adapters, Markdown extensions | Core documentation utilities for React frameworks |
| fumadocs-ui | ^16.4.7 | Pre-built UI components, layouts, theme | Beautifully designed theme with interactive components |
| fumadocs-mdx | ^16.x | MDX content source integration | Official content processor for Fumadocs |
| @types/mdx | latest | TypeScript definitions for MDX | Type safety for MDX components |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @orama/orama | latest | Search engine (if using static mode) | Static site export or client-side search |
| @orama/tokenizers | latest | CJK language tokenization | Chinese/Japanese documentation |
| remark-gfm | latest | GitHub-flavored Markdown | Tables, strikethrough, task lists |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Fumadocs | Nextra 4 | Nextra only released App Router support in Jan 2025, less mature, known i18n bugs |
| Fumadocs | Docusaurus | Not Next.js, requires separate application, no integration with existing stack |
| Fumadocs | Raw @next/mdx | No navigation, sidebar, or search out of the box - significant boilerplate |
| Orama | Algolia | Algolia requires account/billing, Orama is free and self-hosted |

**Installation:**

```bash
pnpm add fumadocs-core fumadocs-ui fumadocs-mdx @types/mdx
```

---

## Architecture Patterns

### Recommended Project Structure

```
content/
  docs/
    index.mdx                    # Docs home
    meta.json                    # Root navigation config
    getting-started/
      index.mdx                  # Getting started overview
      installation.mdx
      quick-start.mdx
      meta.json                  # Section navigation
    features/
      policies.mdx               # Notification policies
      schedules.mdx              # On-call scheduling
      integrations.mdx           # Webhook integrations
      alerts.mdx                 # Alert management
      meta.json
    api/
      authentication.mdx         # API auth guide
      webhooks.mdx               # Webhook formats
      errors.mdx                 # Error codes
      meta.json
    migration/
      from-pagerduty.mdx         # PagerDuty migration
      from-opsgenie.mdx          # Opsgenie migration
      meta.json

app/
  docs/
    [[...slug]]/
      page.tsx                   # Docs page component
    layout.tsx                   # DocsLayout wrapper
    source.ts                    # Generated source object
  api/
    search/
      route.ts                   # Orama search API

source.config.ts                 # Fumadocs MDX config
```

### Pattern 1: DocsLayout Configuration

**What:** Configure sidebar navigation and page tree using DocsLayout component

**When to use:** Every documentation layout to provide consistent navigation

**Example:**

```typescript
// app/docs/layout.tsx
// Source: https://www.fumadocs.dev/docs/ui/layouts/docs
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { source } from './source';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <DocsLayout
      tree={source.pageTree}
      sidebar={{
        defaultOpenLevel: 1,
        collapsible: true,
        tabs: {
          transform: (option, node) => {
            // Customize tab icons/styles if needed
            return option;
          },
        },
      }}
    >
      {children}
    </DocsLayout>
  );
}
```

### Pattern 2: MDX Content Source Configuration

**What:** Define content collections and processing rules in source.config.ts

**When to use:** Initial setup and when adding new documentation sections

**Example:**

```typescript
// source.config.ts
// Source: https://www.fumadocs.dev/docs/mdx
import { defineDocs, defineConfig } from 'fumadocs-mdx/config';

export const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    schema: (z) => ({
      // Custom frontmatter fields
      title: z.string(),
      description: z.string(),
      icon: z.string().optional(),
    }),
  },
});

export default defineConfig();
```

### Pattern 3: Meta.json Navigation Configuration

**What:** Use meta.json files to control folder visibility, ordering, and root folder tabs

**When to use:** Every documentation folder to control navigation structure

**Example:**

```json
// content/docs/meta.json
{
  "title": "Documentation",
  "pages": [
    "getting-started",
    "---Features---",
    "features",
    "---API Reference---",
    "api",
    "---Migration---",
    "migration"
  ]
}

// content/docs/getting-started/meta.json
{
  "title": "Getting Started",
  "defaultOpen": true,
  "pages": [
    "index",
    "installation",
    "quick-start"
  ]
}
```

### Pattern 4: Orama Search Implementation

**What:** Set up server-side search endpoint with Orama

**When to use:** Every documentation site for built-in search functionality

**Example:**

```typescript
// app/api/search/route.ts
// Source: https://www.fumadocs.dev/docs/ui/search/orama
import { source } from '@/app/docs/source';
import { createFromSource } from 'fumadocs-core/search/server';

export const { GET } = createFromSource(source);
```

```typescript
// app/docs/layout.tsx (search integration)
import { RootProvider } from 'fumadocs-ui/provider';

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <RootProvider
      search={{
        enabled: true,
      }}
    >
      <DocsLayout tree={source.pageTree}>
        {children}
      </DocsLayout>
    </RootProvider>
  );
}
```

### Pattern 5: MDX Frontmatter Structure

**What:** Consistent frontmatter for all documentation pages

**When to use:** Every MDX file for metadata, navigation, and SEO

**Example:**

```mdx
---
title: Getting Started with NearIRM
description: Learn how to set up NearIRM and send your first alert
icon: Rocket
---

## Welcome to NearIRM

[Content here...]
```

### Anti-Patterns to Avoid

- **Deep nesting beyond 2 levels:** Users struggle to find information in deeply nested structures. Keep hierarchies flat.
- **Ordered lists for sequential steps:** Natural reading flow (top-to-bottom) is sufficient. "First... then... finally..." creates unnecessary friction.
- **Excessive screenshots:** Text is faster to read and easier to maintain. Only use screenshots for complex UI flows.
- **Jargon-heavy writing:** Most readers aren't native English speakers. Prioritize clarity over eloquence.
- **Duplicate content across pages:** Creates maintenance burden. Consolidate or link instead.
- **Missing code examples:** Developers comprehend code faster than prose. Show, don't just tell.

---

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Documentation search | Custom search implementation | Orama (built into Fumadocs) | Handles tokenization, indexing, ranking, highlighting - non-trivial for docs |
| Sidebar navigation | Custom tree renderer | DocsLayout component | Handles collapsible folders, active states, mobile responsiveness |
| Table of contents | Custom heading parser | Built-in TOC from fumadocs-core | Extracts headings from MDX, generates anchor links automatically |
| MDX processing | Custom MDX compiler setup | fumadocs-mdx | Handles remark/rehype plugins, structured data extraction, type safety |
| Code syntax highlighting | Custom Prism/Highlight.js setup | Built-in CodeBlock component | Handles language detection, line numbers, copy buttons |
| Dark mode toggle | Custom theme switcher | Built-in theme support | Integrates with next-themes (already in stack) |

**Key insight:** Documentation frameworks solve dozens of edge cases (mobile nav, search ranking, anchor scrolling, keyboard navigation, etc.). Custom solutions underestimate this complexity.

---

## Common Pitfalls

### Pitfall 1: Information Overload on Day One

**What goes wrong:** Getting Started guides try to teach everything upfront, overwhelming new users

**Why it happens:** Writers assume comprehensive = helpful, but beginners need focused paths

**How to avoid:**
- Progressive disclosure: Quick intro to concept, then dive into specifics
- Single-page quick start for "hello world" in 5 minutes
- Separate deep-dive pages linked from essentials
- Follow 90-day onboarding pattern: Week 1 (basics), Week 2-3 (real usage), Week 4 (independence)

**Warning signs:**
- Getting started page is >3000 words
- Users ask "where do I start?" in support channels
- High bounce rate on docs landing page

### Pitfall 2: Missing the "Why" in Code Examples

**What goes wrong:** Documentation shows code snippets without explaining the reasoning or context

**Why it happens:** Writers assume readers have the same mental model and domain knowledge

**How to avoid:**
- Every code example needs context: "When to use this pattern"
- Explain the problem being solved before showing the solution
- Include both successful requests AND error cases
- Link to related concepts for deeper understanding

**Warning signs:**
- Support questions mirror documented code but miss the concept
- Users copy-paste code without understanding
- Frequent "why didn't this work?" questions

### Pitfall 3: Stale or Missing API Examples

**What goes wrong:** API documentation lacks real request/response examples or examples are outdated

**Why it happens:** Manual examples drift from implementation as API evolves

**How to avoid:**
- Generate examples from OpenAPI/schema when possible
- Test all examples in CI/CD
- Include curl, JavaScript, and language-specific examples
- Show both success (200) and error (400, 401, 403, 500) responses
- Document authentication flow with real tokens (redacted)

**Warning signs:**
- Examples return errors when copy-pasted
- Support asks for "real examples"
- API changes don't trigger doc updates

### Pitfall 4: Unclear Migration Path

**What goes wrong:** Migration guides are too high-level or too detailed, failing to help users actually switch

**Why it happens:** Writers either assume too much knowledge or try to document every edge case

**How to avoid:**
- Start with concept mapping table (their feature → your feature)
- Provide high-level checklist (5-7 steps)
- Call out key gotchas inline (not in separate section)
- Focus on what exists in your product, not feature gaps
- Include 30-90 day "hypercare" support mention
- Test with actual users migrating from competitor

**Warning signs:**
- Users start migration but abandon midway
- Support overwhelmed with "how do I migrate X?" questions
- Migration guide has high bounce rate

### Pitfall 5: Search Returns No Results

**What goes wrong:** Search returns no results for common queries or fails to index new content

**Why it happens:** Content not indexed, poor tokenization, or search configuration missing

**How to avoid:**
- Verify structuredData is extracted from all MDX files
- Test search with common terms users would actually use
- Monitor "no results" queries in analytics
- Ensure synonyms/alternate terms are indexed
- For CJK languages, configure appropriate tokenizers

**Warning signs:**
- Users report "can't find X" when X is documented
- Analytics show high "no results" rate
- Search only works for exact title matches

### Pitfall 6: Mobile Navigation Breaks

**What goes wrong:** Sidebar navigation doesn't work on mobile or is unusable

**Why it happens:** Desktop-first design without mobile testing

**How to avoid:**
- DocsLayout includes mobile hamburger menu by default
- Test on actual mobile devices, not just browser resize
- Verify sidebar collapses properly
- Ensure search is accessible on mobile

**Warning signs:**
- High mobile bounce rate
- Support tickets from mobile users
- Sidebar overlaps content on small screens

---

## Code Examples

Verified patterns from official sources:

### Setting Up Fumadocs with Next.js

```typescript
// next.config.ts
// Source: https://www.fumadocs.dev/docs/mdx
import type { NextConfig } from "next";
import { createMDX } from "fumadocs-mdx/next";

const withMDX = createMDX();

const nextConfig: NextConfig = {
  // Existing config
};

export default withMDX(nextConfig);
```

### Documenting Webhook Payload

```mdx
---
title: Webhook Formats
description: Understanding webhook payloads and authentication
---

## Grafana Webhook

NearIRM accepts alerts from Grafana Alertmanager.

### Authentication

Include your API key in the `X-API-Key` header:

```bash
curl -X POST https://irm.nearlunar.com/api/webhooks/grafana/abc123 \
  -H "X-API-Key: irm_def456..." \
  -H "Content-Type: application/json" \
  -d @payload.json
```

### Request Format

```json
{
  "receiver": "webhook",
  "status": "firing",
  "alerts": [
    {
      "status": "firing",
      "labels": {
        "alertname": "HighErrorRate",
        "severity": "critical",
        "service": "api"
      },
      "annotations": {
        "summary": "Error rate above 5%",
        "description": "API service error rate is 8.2%"
      }
    }
  ]
}
```

### Response

**Success (202 Accepted):**
Alert queued for processing. Returns immediately.

```json
{
  "success": true,
  "message": "Alert queued for processing"
}
```

**Error (401 Unauthorized):**
Invalid or missing API key.

```json
{
  "error": "Invalid API key"
}
```

### Severity Mapping

Configure how Grafana severities map to NearIRM levels:

| Grafana | NearIRM |
|---------|---------|
| critical | critical |
| warning | high |
| info | low |

Custom mappings can be configured per integration.
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Nextra (Pages Router) | Fumadocs (App Router native) | 2023-2024 | Better RSC support, streaming, no compatibility shims |
| Contentlayer | Content Collections / Fumadocs MDX | 2024 | Contentlayer abandoned, active alternatives required |
| Algolia for all search | Orama self-hosted | 2023-2024 | Free, works offline, no external account needed |
| Manual meta.json for all pages | Auto-generated page tree with meta.json overrides | 2024 | Less boilerplate, optional customization |
| next-seo package | Built-in Next.js Metadata API | 2022 (Next.js 13) | Zero dependencies, native TypeScript support |

**Deprecated/outdated:**
- **Contentlayer:** Abandoned after Stackbit acquisition, use Content Collections or Fumadocs MDX
- **Nextra for new projects:** App Router support immature, use Fumadocs for new Next.js docs
- **next-seo:** Replaced by built-in Metadata API in Next.js 13+
- **Markdown-only docs:** MDX allows component embedding, essential for interactive docs

---

## Open Questions

Things that couldn't be fully resolved:

1. **CJK language support**
   - What we know: Requires @orama/tokenizers for Chinese/Japanese
   - What's unclear: Performance impact with large docs, exact configuration pattern
   - Recommendation: Start with English, add CJK tokenization only if needed (project is English-first)

2. **Static export compatibility**
   - What we know: Fumadocs supports static export, requires staticGET for search
   - What's unclear: Whether project needs static export capability
   - Recommendation: Use standard SSR deployment (Vercel/serverless), defer static export unless required

3. **Multi-version documentation**
   - What we know: Fumadocs supports versioned docs via root folders
   - What's unclear: Whether v1.0 needs version switching (likely not for initial release)
   - Recommendation: Single version for v1.0, plan versioning for v2.0+

---

## Sources

### Primary (HIGH confidence)

- [Fumadocs Documentation](https://www.fumadocs.dev/docs) - Official framework documentation
- [Fumadocs Docs Layout](https://www.fumadocs.dev/docs/ui/layouts/docs) - DocsLayout component reference
- [Fumadocs MDX Setup](https://www.fumadocs.dev/docs/mdx) - Content source configuration
- [Fumadocs Orama Search](https://www.fumadocs.dev/docs/ui/search/orama) - Search implementation
- [How to Write Good Docs by Fuma Nama](https://fuma-nama.vercel.app/blog/good-docs) - Best practices from Fumadocs creator
- [I'd Rather Be Writing - API Documentation](https://idratherbewriting.com/learnapidoc/) - Comprehensive API doc course

### Secondary (MEDIUM confidence)

- [6 Strategies for Documenting Webhooks - Nordic APIs](https://nordicapis.com/6-strategies-for-documenting-webhooks/) - Webhook documentation patterns
- [Technical Documentation Best Practices 2026 - Documind](https://www.documind.chat/blog/technical-documentation-best-practices) - Current best practices
- [On-site Search Best Practices - Meilisearch](https://www.meilisearch.com/blog/onsite-search) - Search implementation
- [Software Onboarding Guide - UserGuiding](https://userguiding.com/blog/software-onboarding) - Getting started patterns
- [Fumadocs with Next.js in 5 Minutes - Daniel Full Stack](https://www.danielfullstack.com/article/setup-fumadocs-with-nextjs-in-5-minutes) - Quick setup guide

### Tertiary (LOW confidence)

- [Documentation Search Best Practices - Various](https://www.prefixbox.com/blog/ecommerce-site-search-best-practices/) - General search UX (e-commerce focused, not docs-specific)
- [Migration Guide Best Practices - Various](https://medium.com/@kanerika/data-migration-best-practices-your-ultimate-guide-for-2026-7cbd5594d92e) - General migration patterns (data-focused, not docs-focused)

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Fumadocs v16 compatibility verified, shadcn/ui integration confirmed
- Architecture: HIGH - Patterns from official docs and Fumadocs creator's blog
- Pitfalls: MEDIUM - Derived from general documentation best practices, not Fumadocs-specific issues
- Writing best practices: HIGH - From Fumadocs creator and established technical writing resources
- API documentation: HIGH - From Tom Johnson's authoritative API doc course and Nordic APIs

**Research date:** 2026-02-01
**Valid until:** 2026-03-01 (30 days - Fumadocs actively maintained, check for updates)

---

## Key Constraints from CONTEXT.md

The following user decisions constrain planning:

**Content Structure (LOCKED):**
- Hybrid organization: Getting Started → Feature areas → API reference
- Maximum 2 levels of nesting
- Inline essentials, link to extras

**Writing Tone (LOCKED):**
- Progressive technical level
- Friendly but professional voice
- Screenshots sparingly (text-first)

**Search & Navigation (LOCKED):**
- Search at top of sidebar, always visible
- Right sidebar "on this page" TOC
- Prev/next navigation at bottom
- Hamburger menu for mobile

**Migration Guides (LOCKED):**
- Cover both PagerDuty and Opsgenie
- Mapping tables + narrative
- Checklist + key gotchas
- Focus on what exists (NearIRM strengths)

**Claude's Discretion:**
- Getting Started format (single vs multi-page) based on content length
- Code example density per page
- Specific Fumadocs configuration choices

These decisions should directly inform task structure and verification criteria in planning.
