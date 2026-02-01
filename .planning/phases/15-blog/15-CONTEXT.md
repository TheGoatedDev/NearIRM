# Phase 15: Blog - Context

**Gathered:** 2026-02-01
**Status:** Ready for planning

<domain>
## Phase Boundary

MDX blog with categories, RSS feed, and author attribution. Posts stored as MDX files in the repository. Enables SEO-optimized content marketing to drive organic traffic. Comments, reactions, and newsletter signup are out of scope.

</domain>

<decisions>
## Implementation Decisions

### Post layout & display
- Magazine-style index: featured post large at top, smaller cards below
- Featured images optional with fallback — use post image if provided, otherwise generate OG-style image from title
- Rich card metadata: title, date, author name, category, auto-calculated read time, and 2-3 line excerpt
- Individual posts: full context with TOC sidebar + related posts at bottom (no author bio card)

### Category & filtering
- Multiple categories per post supported
- Soft limit of 1-3 categories recommended (not enforced)
- Horizontal pill tabs for filtering on index ("All" resets)
- Client-side instant filtering — URL stays /blog, no page reload

### Author attribution
- Authors defined in config file with name, avatar URL, bio
- Byline only on posts: small avatar + name at top of article
- No author bio card, no footer bio section
- Single author per post only (no co-author support)
- No author archive pages — author name is display-only

### RSS & discovery
- RSS feed at /feed.xml (site root)
- Full article content in feed (not excerpt-only)
- Related posts determined by same category matching
- Traditional pagination with page numbers (/blog?page=2)

### Claude's Discretion
- Exact magazine layout proportions and breakpoints
- TOC sidebar implementation details
- Number of related posts to show
- Posts per page for pagination
- Category color coding or styling

</decisions>

<specifics>
## Specific Ideas

- Read time should be auto-calculated from content length (not manual frontmatter)
- Magazine layout implies visual hierarchy — one hero post stands out

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 15-blog*
*Context gathered: 2026-02-01*
