---
phase: quick
plan: 001
subsystem: infrastructure
tags: [docker, docker-compose, coolify, deployment, production]

requires: []
provides:
  - Production-ready Dockerfile with multi-stage build
  - Docker Compose orchestration for all services
  - Coolify deployment configuration

affects:
  - Production deployment workflow
  - DevOps infrastructure

tech-stack:
  added:
    - Docker multi-stage builds
    - Docker Compose service orchestration
  patterns:
    - Multi-stage Docker build pattern
    - Standalone Next.js output for containers
    - Service health checks and dependencies

key-files:
  created:
    - Dockerfile
    - docker-compose.yml
    - .dockerignore
  modified:
    - next.config.js

decisions:
  - id: docker-001
    choice: "Multi-stage Dockerfile with separate runner and worker targets"
    rationale: "Optimizes image size and allows running app server and BullMQ workers as separate containers"
  - id: docker-002
    choice: "Standalone Next.js output mode"
    rationale: "Reduces Docker image size by 200-300MB by excluding unused dependencies"
  - id: docker-003
    choice: "Service health checks with depends_on conditions"
    rationale: "Ensures MySQL and Redis are ready before app/worker start, prevents startup race conditions"
  - id: docker-004
    choice: "Environment variable injection via \${VAR} syntax"
    rationale: "Coolify manages env vars externally, no .env files in containers"

metrics:
  duration: 5min
  completed: 2026-01-29
---

# Quick Task 001: Docker & Coolify Production Setup

**One-liner:** Production Docker configuration with multi-stage builds, Docker Compose orchestration, and Coolify deployment readiness.

## What Was Built

Created complete Docker infrastructure for production deployment via Coolify:

### 1. Multi-Stage Dockerfile (5 stages)

**Stage 1: base** - Node 22 Alpine with pnpm 10.24.0
**Stage 2: deps** - Install all dependencies with frozen lockfile
**Stage 3: builder** - Build Next.js with standalone output and env validation skip
**Stage 4: runner** - Production Next.js server (non-root user, port 3000)
**Stage 5: worker** - BullMQ workers via tsx execution

### 2. Docker Compose Configuration

Orchestrates 4 services with health checks and proper startup order:

- **app**: Next.js server on port 3000 (health: wget /api/health)
- **worker**: BullMQ workers (alert, escalation, resolution, notification)
- **db**: MySQL 8.0 with persistent volume (health: mysqladmin ping)
- **redis**: Redis 7 with AOF persistence (health: redis-cli ping)

All services use `depends_on` with `service_healthy` conditions to prevent race conditions.

### 3. Build Optimization

Created `.dockerignore` to exclude:
- Secrets (.env files)
- Development artifacts (node_modules, .next, coverage)
- Version control (.git)
- Documentation (.planning, *.md except README)

## Implementation Details

### Next.js Configuration

Updated `next.config.js` to enable `output: "standalone"`:
- Reduces Docker image size by ~200-300MB
- Next.js traces only required dependencies for runtime
- Excludes devDependencies and unused packages

### Environment Variables

All 24 environment variables from `src/env.js` configured via `${VAR}` syntax:
- Coolify injects these at runtime (no .env files in containers)
- Optional vars use `${VAR:-}` for empty string fallback
- REDIS_HOST hardcoded to `redis` (Docker Compose service name)
- DATABASE_URL points to Docker Compose MySQL service

### Security

- Non-root user (nextjs:nodejs) in runner container
- No secrets in build context (.env excluded via .dockerignore)
- No hardcoded credentials (all via environment variables)
- Build-time env validation skipped (SKIP_ENV_VALIDATION=1)

## Verification Results

All verification steps passed:

1. ✅ Runner target builds successfully: `docker build --target runner`
2. ✅ Worker target builds successfully: `docker build --target worker`
3. ✅ Compose config validates: `docker compose config`
4. ✅ .dockerignore excludes .env files

## Success Criteria Met

- ✅ Dockerfile builds Next.js app with standalone output in multi-stage build
- ✅ Dockerfile has separate worker target for BullMQ workers
- ✅ docker-compose.yml defines app, worker, db, redis services
- ✅ All services have health checks and proper depends_on
- ✅ Environment variables use ${VAR} syntax for Coolify injection
- ✅ .dockerignore prevents secrets and unnecessary files from build context

## Deviations from Plan

None - plan executed exactly as written.

## Deployment Instructions

### For Coolify

1. Create new project in Coolify
2. Set deployment type to "Docker Compose"
3. Point to repository with docker-compose.yml
4. Configure environment variables (24 required, see src/env.js)
5. Deploy - Coolify will build and orchestrate all 4 services

### Required Environment Variables

**Auth:**
- BETTER_AUTH_SECRET (production only)
- BETTER_AUTH_URL
- API_KEY_SECRET (optional, falls back to BETTER_AUTH_SECRET)

**SMTP:**
- SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, SMTP_SECURE

**Database:**
- DATABASE_URL (e.g., mysql://user:pass@db:3306/near_irm)

**Web Push:**
- WEB_PUSH_PUBLIC_KEY, WEB_PUSH_PRIVATE_KEY, WEB_PUSH_SUBJECT
- NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY (client-side)

**Stripe:**
- STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET
- NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY (client-side)

**Redis:** (handled internally, but configurable)
- REDIS_PASSWORD (optional)

**MySQL:** (for db service)
- MYSQL_ROOT_PASSWORD
- MYSQL_DATABASE (defaults to near_irm)

**WhatsApp:** (optional)
- WAHA_API_URL (if using WAHA for WhatsApp)

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Create Dockerfile with multi-stage build | 77a27f7 | Dockerfile, next.config.js |
| 2 | Create docker-compose.yml for Coolify | 29d4a56 | docker-compose.yml |
| 3 | Create .dockerignore | 970ad38 | .dockerignore |

## Next Steps

1. Push to repository
2. Configure Coolify project with environment variables
3. Deploy via Coolify
4. Run database migrations: `docker compose exec app pnpm db:push`
5. Verify all services healthy: `docker compose ps`
6. Test webhook endpoints and worker processing

## Notes

- Docker Compose version field is obsolete (ignored in modern Docker Compose)
- Health check endpoints: app uses /api/health, db uses mysqladmin, redis uses redis-cli
- Worker graceful shutdown via SIGTERM/SIGINT handlers already implemented
- WAHA service not included (users deploy WAHA separately if needed)
