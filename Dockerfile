# Multi-stage Dockerfile for Next.js + BullMQ workers
# Optimized for production deployment via Coolify

# Stage 1: Base image with pnpm
FROM node:24-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.24.0 --activate
ENV PNPM_HOME=/usr/local/bin

# Stage 2: Install dependencies
FROM base AS deps
WORKDIR /app

# Copy package files
COPY package.json pnpm-lock.yaml ./

# Install production dependencies
RUN pnpm install --frozen-lockfile --prod=false

# Stage 3: Build Next.js application
FROM base AS builder
WORKDIR /app

# Copy dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Skip environment validation during build
# Env vars will be provided at runtime via Coolify
ENV SKIP_ENV_VALIDATION=1
ENV NEXT_TELEMETRY_DISABLED=1

# Generate Prisma client and Zod schemas (gitignored, must be generated in build)
RUN pnpm db:generate

# Build Next.js with standalone output
RUN pnpm build
# Next standalone output omits instrumentation assets by default; copy traced files in.
RUN pnpm tsx scripts/ensure-standalone-instrumentation.ts

# Stage 4: Runner (Next.js production server)
FROM base AS runner
WORKDIR /app

# Install curl for health checks
RUN apk add --no-cache curl

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

# Create non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy standalone output
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Copy files needed for Prisma migrations
COPY --from=builder --chown=nextjs:nodejs /app/package.json ./package.json
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nextjs:nodejs /app/prisma.config.ts ./prisma.config.ts
COPY --from=deps --chown=nextjs:nodejs /app/node_modules ./node_modules

# Copy entrypoint script
COPY --chown=nextjs:nodejs docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh

USER nextjs

EXPOSE 3000

CMD ["./docker-entrypoint.sh"]

# Stage 5: Worker (BullMQ workers)
FROM base AS worker
WORKDIR /app

ENV NODE_ENV=production

# Copy dependencies and source code
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Generate Prisma client (needed for DB access in workers)
RUN pnpm db:generate

# Worker needs tsx to run TypeScript
RUN pnpm add -D tsx

# Note: Could use pnpm worker:start but explicit command is clearer
CMD ["pnpm", "worker:start"]
