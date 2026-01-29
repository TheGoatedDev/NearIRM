---
phase: quick
plan: 001
type: execute
wave: 1
depends_on: []
files_modified:
  - Dockerfile
  - docker-compose.yml
  - .dockerignore
autonomous: true

must_haves:
  truths:
    - "Docker build produces runnable Next.js image"
    - "Docker Compose orchestrates app, worker, MySQL, and Redis"
    - "Coolify can deploy using Docker Compose"
  artifacts:
    - path: "Dockerfile"
      provides: "Multi-stage Next.js build with standalone output"
      min_lines: 40
    - path: "docker-compose.yml"
      provides: "Service orchestration for app, worker, MySQL, Redis"
      min_lines: 50
    - path: ".dockerignore"
      provides: "Excludes node_modules, .git, .env from build context"
      min_lines: 10
  key_links:
    - from: "docker-compose.yml"
      to: "Dockerfile"
      via: "build context"
      pattern: "build:.*context"
    - from: "Dockerfile"
      to: "next.config.js"
      via: "standalone output mode"
      pattern: "output.*standalone"
---

<objective>
Create Docker and Docker Compose configuration for Coolify production deployment.

Purpose: Enable production deployment of the near-irm application via Coolify's Docker Compose support. The app requires Next.js server, BullMQ worker process, MySQL database, and Redis queue backend.

Output: Production-ready Dockerfile, docker-compose.yml, and .dockerignore that Coolify can deploy.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
Project: Next.js 16 with pnpm 10.24.0
Database: MySQL (DATABASE_URL connection string)
Queue: Redis (REDIS_HOST, REDIS_PORT, REDIS_PASSWORD)
Workers: BullMQ workers run via `tsx scripts/start-worker.ts`
Env validation: Skip with SKIP_ENV_VALIDATION=1 during build

Key files:
@package.json - scripts and dependencies
@src/env.js - environment variable schema
@next.config.js - Next.js config (enable standalone output)
@scripts/start-worker.ts - worker startup script
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create Dockerfile with multi-stage build</name>
  <files>Dockerfile, next.config.js</files>
  <action>
Create a multi-stage Dockerfile for Next.js with pnpm:

1. Update next.config.js to add `output: "standalone"` for Docker optimization

2. Create Dockerfile with these stages:

**Stage 1: base**
- FROM node:22-alpine AS base
- Enable corepack and prepare pnpm@10.24.0

**Stage 2: deps**
- Copy package.json, pnpm-lock.yaml
- Run pnpm install --frozen-lockfile

**Stage 3: builder**
- Copy source code and deps
- Set SKIP_ENV_VALIDATION=1
- Run pnpm build

**Stage 4: runner (production)**
- FROM node:22-alpine
- Set NODE_ENV=production
- Create non-root user (nextjs:nodejs)
- Copy standalone output, static, public folders
- Set HOSTNAME=0.0.0.0, PORT=3000
- EXPOSE 3000
- CMD ["node", "server.js"]

**Stage 5: worker (production)**
- FROM base AS worker
- Copy node_modules and source for tsx execution
- Set NODE_ENV=production
- CMD ["pnpm", "worker:start"]

Use ARG for build-time variables, ENV for runtime. Do NOT hardcode secrets.
  </action>
  <verify>
docker build --target runner -t near-irm:test . 2>&1 | grep -q "Successfully" || docker build --target runner -t near-irm:test .
  </verify>
  <done>Dockerfile exists with multi-stage build, next.config.js has standalone output</done>
</task>

<task type="auto">
  <name>Task 2: Create docker-compose.yml for Coolify</name>
  <files>docker-compose.yml</files>
  <action>
Create docker-compose.yml with these services:

**app** (Next.js server):
- build: context: ., target: runner
- ports: "3000:3000"
- depends_on: db, redis (with condition: service_healthy)
- environment: All env vars from src/env.js using ${VAR} syntax
- restart: unless-stopped
- healthcheck: curl localhost:3000/api/trpc/health or wget

**worker** (BullMQ workers):
- build: context: ., target: worker
- depends_on: db, redis (with condition: service_healthy)
- environment: Same as app (minus NEXT_PUBLIC_* and port)
- restart: unless-stopped

**db** (MySQL):
- image: mysql:8.0
- volumes: mysql_data:/var/lib/mysql
- environment: MYSQL_ROOT_PASSWORD, MYSQL_DATABASE
- healthcheck: mysqladmin ping
- restart: unless-stopped

**redis**:
- image: redis:7-alpine
- volumes: redis_data:/data
- command: redis-server --appendonly yes (optional: --requirepass)
- healthcheck: redis-cli ping
- restart: unless-stopped

Include volumes section for mysql_data and redis_data.

For Coolify compatibility:
- Use environment variables with ${VAR} syntax (Coolify injects these)
- Do NOT include .env file reference (Coolify manages env vars)
- Add labels for Coolify service discovery if needed
  </action>
  <verify>docker compose config</verify>
  <done>docker-compose.yml validates and defines all 4 services with health checks</done>
</task>

<task type="auto">
  <name>Task 3: Create .dockerignore</name>
  <files>.dockerignore</files>
  <action>
Create .dockerignore with standard exclusions:

# Dependencies (installed in container)
node_modules
.pnpm-store

# Git
.git
.gitignore

# Environment (secrets, local config)
.env
.env.*
!.env.example

# Build artifacts
.next
out
dist

# Development
.planning
*.md
!README.md

# IDE
.vscode
.idea
*.swp
*.swo

# Testing
coverage
.playwright
playwright-report
test-results

# OS
.DS_Store
Thumbs.db
  </action>
  <verify>test -f .dockerignore && wc -l .dockerignore</verify>
  <done>.dockerignore exists with appropriate exclusions</done>
</task>

</tasks>

<verification>
1. Dockerfile builds successfully: `docker build --target runner -t near-irm:test .`
2. Worker target builds: `docker build --target worker -t near-irm-worker:test .`
3. Compose config validates: `docker compose config`
4. .dockerignore excludes sensitive files: `grep -q ".env" .dockerignore`
</verification>

<success_criteria>
- Dockerfile builds Next.js app with standalone output in multi-stage build
- Dockerfile has separate worker target for BullMQ workers
- docker-compose.yml defines app, worker, db, redis services
- All services have health checks and proper depends_on
- Environment variables use ${VAR} syntax for Coolify injection
- .dockerignore prevents secrets and unnecessary files from build context
</success_criteria>

<output>
After completion, create `.planning/quick/001-docker-coolify-production/001-SUMMARY.md`
</output>
