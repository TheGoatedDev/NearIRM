---
phase: 41-create-several-blog-posts-with-varying-d
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - content/blog/on-call-handoff-guide.mdx
  - content/blog/postmortem-culture.mdx
  - content/blog/escalation-policy-design.mdx
  - content/blog/monitoring-vs-observability.mdx
  - content/blog/oncall-rotation-tips.mdx
autonomous: true
must_haves:
  truths:
    - "5 new blog posts exist in content/blog/ with .mdx extension"
    - "Post dates span August 2025 to December 2025 (2-6 months ago)"
    - "Each post has valid frontmatter (title, description, date, author, categories, published)"
    - "Posts follow CLAUDE.md writing style (no em dashes, no banned phrases, casual tone)"
    - "Topics are relevant to IRM, on-call, alerting, and DevOps"
  artifacts:
    - path: "content/blog/on-call-handoff-guide.mdx"
      provides: "Blog post about on-call handoffs"
      contains: "date: 2025-08"
    - path: "content/blog/postmortem-culture.mdx"
      provides: "Blog post about postmortem culture"
      contains: "date: 2025-09"
    - path: "content/blog/escalation-policy-design.mdx"
      provides: "Blog post about escalation policies"
      contains: "date: 2025-10"
    - path: "content/blog/monitoring-vs-observability.mdx"
      provides: "Blog post about monitoring vs observability"
      contains: "date: 2025-11"
    - path: "content/blog/oncall-rotation-tips.mdx"
      provides: "Blog post about on-call rotation tips"
      contains: "date: 2025-12"
  key_links: []
---

<objective>
Create 5 blog posts for NearIRM backfilling content from August 2025 to December 2025.

Purpose: Populate the blog with realistic historical content so it doesn't look empty or brand new. Topics cover core IRM/on-call themes relevant to the product.
Output: 5 new .mdx blog posts in content/blog/
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@content/blog/CLAUDE.md
@content/blog/welcome-to-nearirm.mdx
@content/blog/incident-response-mistakes.mdx
@content/blog/alert-fatigue-guide.mdx
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create 3 blog posts (Aug, Sep, Oct 2025)</name>
  <files>
    content/blog/on-call-handoff-guide.mdx
    content/blog/postmortem-culture.mdx
    content/blog/escalation-policy-design.mdx
  </files>
  <action>
Create 3 blog posts following the style and frontmatter format of existing posts. Author is "team" for all. Each should be 400-700 words. Follow content/blog/CLAUDE.md strictly: no em dashes, no banned AI phrases, casual and direct tone, varied sentence lengths.

**Post 1: on-call-handoff-guide.mdx** (date: 2025-08-20)
- Title: something about on-call handoffs/shift transitions
- Categories: ["on-call", "engineering"]
- Content: practical advice on doing on-call handoffs well. Cover what context to pass along, how to document active issues during a shift, what makes a bad handoff, and how to keep handoff overhead low. Include specific examples (e.g., a Slack message template, a handoff checklist). Don't be preachy. Acknowledge that most handoffs are just "nothing happened, you're good."

**Post 2: postmortem-culture.mdx** (date: 2025-09-12)
- Title: something about blameless postmortems / learning from incidents
- Categories: ["incident-response", "engineering"]
- Content: why postmortems often suck (turn into blame sessions, nobody reads them, action items never get done). Give concrete advice: keep them short, focus on timeline accuracy, assign owners to action items with deadlines, skip the "5 whys" if it's not helping. Be opinionated. It's okay to say certain popular practices don't work well.

**Post 3: escalation-policy-design.mdx** (date: 2025-10-05)
- Title: something about designing good escalation policies
- Categories: ["alerting", "incident-response"]
- Content: how to structure escalation policies that actually work. Cover: timeout durations between escalation levels, who should be at each tier, when to skip tiers, how to handle escalation for different severity levels. Use concrete examples (e.g., "Tier 1: on-call engineer, 5 min timeout. Tier 2: team lead, 10 min timeout"). Mention common mistakes like having too many tiers or escalating to managers who can't fix anything.
  </action>
  <verify>
All 3 files exist in content/blog/. Each has valid frontmatter with correct date, author "team", categories array, and published: true. Content has no em dashes and none of the banned phrases from CLAUDE.md. Each post is 400-700 words.
  </verify>
  <done>3 blog posts created with dates in Aug, Sep, Oct 2025. Each follows the established style and frontmatter format.</done>
</task>

<task type="auto">
  <name>Task 2: Create 2 blog posts (Nov, Dec 2025)</name>
  <files>
    content/blog/monitoring-vs-observability.mdx
    content/blog/oncall-rotation-tips.mdx
  </files>
  <action>
Create 2 more blog posts following the same style guidelines. Author is "team". Each 400-700 words. Follow content/blog/CLAUDE.md strictly.

**Post 4: monitoring-vs-observability.mdx** (date: 2025-11-18)
- Title: something about monitoring vs observability (but not a dry definition post)
- Categories: ["engineering", "alerting"]
- Content: take a practical angle. Most teams don't need full observability platforms, they need better monitoring first. Talk about what monitoring actually tells you vs what observability adds. When does investing in tracing/structured logging pay off? Be honest that "observability" has become a buzzword. Give guidance on when a simple dashboard + good alerts is enough vs when you need distributed tracing. Keep it grounded with real scenarios (e.g., "if you have 3 services, you probably don't need Jaeger yet").

**Post 5: oncall-rotation-tips.mdx** (date: 2025-12-03)
- Title: something about setting up fair on-call rotations
- Categories: ["on-call", "engineering"]
- Content: practical tips for building on-call schedules that don't burn people out. Cover: rotation length (weekly vs daily), handling holidays and time zones, compensating on-call engineers (time off, pay), what to do when someone is solo on-call and gets overwhelmed. Be direct about the fact that on-call sucks sometimes and the goal is to make it suck less, not pretend it's fun. Mention override schedules for vacations.
  </action>
  <verify>
Both files exist in content/blog/. Each has valid frontmatter with correct date, author "team", categories array, and published: true. Content has no em dashes and none of the banned phrases from CLAUDE.md. Each post is 400-700 words.
  </verify>
  <done>2 blog posts created with dates in Nov and Dec 2025. Each follows the established style and frontmatter format.</done>
</task>

</tasks>

<verification>
- `ls content/blog/*.mdx` shows 8 total files (3 existing + 5 new)
- All 5 new posts have dates between 2025-08 and 2025-12
- `pnpm build` succeeds (blog posts are valid MDX)
- No banned phrases from CLAUDE.md appear in any new post
</verification>

<success_criteria>
5 new blog posts exist in content/blog/ with dates spread across Aug-Dec 2025, valid frontmatter, IRM-relevant topics, and writing that follows the established casual, direct style without AI-sounding language.
</success_criteria>

<output>
After completion, create `.planning/quick/41-create-several-blog-posts-with-varying-d/41-SUMMARY.md`
</output>
