# Questions

Open unknowns and resolved answers for the NEAR IRM project.

---

## Open Questions

### [Architecture] How should soft deletes work in multi-tenant setup?

- **Why it matters:** Need to ensure deleted records don't leak across organizations
- **Current understanding:** Drizzle ORM supports `deletedAt` timestamps, but need to decide on global vs per-org soft delete strategy
- **Potential sources:** Drizzle docs, multi-tenancy best practices
- **Added:** 2026-01-16

---

### [Backend] What's the optimal caching strategy for alerts and deliveries?

- **Why it matters:** Frequent reads could benefit from caching, but need to handle invalidation
- **Current understanding:** No caching currently implemented
- **Potential sources:** tRPC caching docs, React Query
- **Added:** 2026-01-16

---

### [Deployment] What's the production deployment strategy?

- **Why it matters:** Need to plan for CI/CD, database migrations, environment variables
- **Current understanding:** Project structure suggests Vercel, but not confirmed
- **Potential sources:** Next.js deployment docs, Drizzle migration guides
- **Added:** 2026-01-16

---

### [Security] How are API routes protected in multi-tenant setup?

- **Why it matters:** Must ensure users can only access their organization's data
- **Current understanding:** `org-guard.ts` exists, need to understand implementation
- **Potential sources:** Better Auth docs, tRPC middleware
- **Added:** 2026-01-16

---

## Resolved Questions

### [UI] Should we allow card nesting for special cases?

- **Answer:** No. Strict flat hierarchy rule with zero exceptions. Use alternative grouping methods instead (backgrounds, separators, borders).
- **Source:** UI design review, documented in UI.md
- **Resolved:** 2026-01-15
- **See also:** [LEARNINGS.md](./LEARNINGS.md#2026-01-15-card-nesting-creates-visual-clutter)

---

### [UI] Which Shadcn style variant to use?

- **Answer:** New York style (more modern, matches design goals better than Default style)
- **Source:** Shadcn documentation, configured in `components.json`
- **Resolved:** 2026-01-15
- **See also:** [DECISIONS_LOG.md](./DECISIONS_LOG.md#2026-01-15-shadcn-ui-as-component-library)

---

### [Styling] CSS-in-JS or Tailwind?

- **Answer:** Tailwind CSS v4 with CSS variables for theming
- **Source:** Team decision based on performance and DX considerations
- **Resolved:** 2026-01-15
- **See also:** [DECISIONS_LOG.md](./DECISIONS_LOG.md#2026-01-15-tailwind-css-v4-for-styling)

---

## Question Templates

### Template for Open Questions

```markdown
### [Category] Question text?

- **Why it matters:** Context and importance
- **Current understanding:** What we know so far
- **Potential sources:** Where to look for answers
- **Added:** YYYY-MM-DD
```

### Template for Resolved Questions

```markdown
### [Category] Question text?

- **Answer:** What we learned
- **Source:** Where the answer came from
- **Resolved:** YYYY-MM-DD
- **See also:** Link to detailed documentation
```

---

## Categories

Use these categories for organizing questions:

- **Architecture** - System design, patterns
- **Backend** - Server-side logic, APIs
- **Frontend** - UI/UX, components
- **Database** - Schema, queries, migrations
- **Security** - Auth, authorization, data protection
- **Performance** - Optimization, caching
- **Deployment** - CI/CD, hosting, infrastructure
- **Testing** - Test strategy, tools
- **DevEx** - Developer experience, tooling
- **UI** - Design system, components
- **Styling** - CSS, theming
