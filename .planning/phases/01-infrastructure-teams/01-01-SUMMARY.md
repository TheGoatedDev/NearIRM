---
phase: 01-infrastructure-teams
plan: 01
subsystem: queue-infrastructure
tags: [redis, bullmq, async-jobs, health-monitoring]
dependencies:
  requires: []
  provides:
    - redis-connection
    - queue-definitions
    - health-endpoint
  affects:
    - 01-04 # Phase verification will test queue health
    - 02-* # Alert ingestion will use notification queue
    - 05-* # Escalation will use escalation queue
tech-stack:
  added:
    - bullmq: 5.67.0
    - ioredis: 5.9.2
  patterns:
    - separate-redis-connections # Queue vs Worker connection configs
    - graceful-degradation # Error handlers prevent crashes
    - exponential-backoff # 5 retry attempts with 2s base delay
key-files:
  created:
    - src/server/queue/connection.ts
    - src/server/queue/queues.ts
    - src/app/api/health/route.ts
  modified:
    - src/env.js
    - package.json
decisions:
  - id: redis-defaults
    what: Use localhost:6379 as default Redis connection
    why: Enables local development without extra configuration
    alternative: Require explicit configuration
    outcome: Development friction reduced
  - id: queue-worker-separation
    what: Separate Redis connections for queues and workers
    why: Different retry requirements (fast-fail vs persistent)
    alternative: Single shared connection
    outcome: Better resilience and failure handling
  - id: job-retention
    what: Keep completed jobs 1 hour, failed jobs indefinitely
    why: Balance debugging needs with storage concerns
    alternative: Keep all jobs or purge immediately
    outcome: Failed jobs preserved for investigation
metrics:
  duration: 3 minutes
  completed: 2026-01-24
---

# Phase 01 Plan 01: Redis/BullMQ Infrastructure Summary

**One-liner:** Redis + BullMQ async job infrastructure with dual connection patterns, exponential retry, and health monitoring endpoint.

## What Was Built

Established the foundation for asynchronous job processing using Redis and BullMQ:

1. **Package Installation:** Added BullMQ 5.67.0 and ioredis 5.9.2 to dependencies
2. **Environment Configuration:** Added Redis connection variables (host, port, password) with sensible defaults
3. **Redis Connections:** Created dual connection pattern:
   - `redisConnection` for Queue instances (fast-fail, 20 retries)
   - `workerConnection` for Worker instances (persistent, infinite retries)
4. **Queue Definitions:** Created two queues with exponential backoff:
   - `notificationQueue` for sending notifications
   - `escalationQueue` for escalation timeout jobs
5. **Health Endpoint:** Public GET /api/health endpoint for external monitoring

## Decisions Made

### 1. Dual Connection Pattern
**Decision:** Separate Redis connections for queues vs workers
**Context:** Queues (producers) need fast-fail behavior, workers (consumers) need persistence
**Outcome:** `redisConnection` with `maxRetriesPerRequest: 20`, `workerConnection` with `maxRetriesPerRequest: null`

### 2. Retry Configuration
**Decision:** 5 attempts with exponential backoff starting at 2s
**Context:** Balance reliability with avoiding long-running failures
**Outcome:** Retry delays: 2s, 4s, 8s, 16s, 32s (total ~62s max per job)

### 3. Job Retention Policy
**Decision:** Completed jobs kept 1 hour (max 100), failed jobs kept indefinitely
**Context:** Need debugging visibility without unbounded storage growth
**Outcome:** Failed jobs preserved for investigation, completed jobs auto-purged

### 4. Error Handling Strategy
**Decision:** Log Redis errors but don't crash process
**Context:** App should degrade gracefully when Redis unavailable
**Outcome:** Added error event listeners on both connections

### 5. Health Endpoint Simplicity
**Decision:** Return only {status: "healthy"} or {status: "unhealthy"}
**Context:** External monitoring systems need simple binary health check
**Outcome:** Public /api/health endpoint with PING-based Redis check

## Technical Approach

### Redis Connection Architecture
Following research Pattern 1 (Shared Redis Connection), created two optimized instances:

```typescript
// Queue connection - fast-fail for producers
redisConnection: {
  maxRetriesPerRequest: 20,
  enableOfflineQueue: false
}

// Worker connection - persistent for consumers
workerConnection: {
  maxRetriesPerRequest: null,
  enableOfflineQueue: true
}
```

### Queue Configuration
Following research Pattern 2 (Queue Definition with Retry), configured both queues identically:
- 5 retry attempts with exponential backoff (2s base)
- Completed jobs: 1 hour retention, max 100
- Failed jobs: Retained indefinitely for debugging
- Error event listeners to prevent crashes

### Health Check Pattern
Following research Pattern 7 (Health Check Endpoint), implemented simple PING-based check:
- Returns 200 when Redis responds with PONG
- Returns 503 when Redis fails or times out
- No authentication required (public monitoring endpoint)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Added error handlers for Redis connections**
- **Found during:** Task 3 (Redis connection creation)
- **Issue:** Build process threw unhandled error events when Redis unavailable
- **Fix:** Added error event listeners on both `redisConnection` and `workerConnection`
- **Files modified:** `src/server/queue/connection.ts`
- **Commit:** b20750d

## Testing Notes

### Build Verification
- TypeScript compilation: ✓ No errors
- Next.js build: ✓ Succeeds (with SKIP_ENV_VALIDATION=1)
- Redis errors during build: Expected (Redis not running), gracefully handled

### Runtime Verification Deferred
Full runtime verification requires Redis to be running. The health endpoint can be tested manually once Redis is configured by the user in plan 01-04 (phase verification).

### Expected Behavior
When Redis is available:
- Health endpoint returns 200 {"status": "healthy"}
- Queues can be instantiated without errors
- Jobs can be enqueued and processed

When Redis is unavailable:
- Health endpoint returns 503 {"status": "unhealthy"}
- Queue operations fail gracefully (logged, not crashed)
- Application continues to function (graceful degradation)

## Next Phase Readiness

### Dependencies Satisfied
None - this plan had no dependencies.

### What's Available for Future Work
- **Redis connections:** Available for any queue or worker usage
- **Queue definitions:** Ready for job enqueueing in later phases
- **Health monitoring:** External systems can poll /api/health

### Known Limitations
- Workers not yet implemented (queue definitions exist, worker processes deferred)
- No job processors defined (will be added as needed per phase)
- No queue monitoring UI (Bull Board deferred to ops phase if needed)

### Blockers for Next Plans
None. Queue infrastructure is ready.

## Key Files

### Created
| File | Purpose | Exports |
|------|---------|---------|
| `src/server/queue/connection.ts` | Redis connection instances | `redisConnection`, `workerConnection`, `checkRedisHealth` |
| `src/server/queue/queues.ts` | BullMQ queue definitions | `notificationQueue`, `escalationQueue` |
| `src/app/api/health/route.ts` | Health check endpoint | `GET` handler |

### Modified
| File | Changes |
|------|---------|
| `src/env.js` | Added REDIS_HOST, REDIS_PORT, REDIS_PASSWORD with defaults |
| `package.json` | Added bullmq 5.67.0, ioredis 5.9.2 |

## Commits

| Commit | Type | Message |
|--------|------|---------|
| b1f85d5 | chore | Install BullMQ and ioredis packages |
| 6a93dc1 | feat | Add Redis environment variables |
| 53c5175 | feat | Create Redis connection module |
| 22f5c21 | feat | Create queue definitions |
| 817e1c4 | feat | Create health check endpoint |
| b20750d | fix | Add error handlers for Redis connections |

**Total commits:** 6
**Duration:** 3 minutes

## Lessons Learned

### What Went Well
1. Research patterns (01-RESEARCH.md) mapped directly to implementation
2. Dual connection pattern prevents worker crashes from Redis blips
3. Error handlers enable graceful degradation (build succeeds without Redis)
4. Sensible defaults (localhost:6379) reduce development friction

### What Could Be Better
1. Consider lazy connection initialization to avoid build-time connection attempts
2. Could add connection pooling metrics for future monitoring
3. Health endpoint could include connection pool status (deferred to v2)

### Recommendations for Future Plans
1. Test queue reliability with Redis restarts (verify retry behavior)
2. Consider adding Bull Board monitoring UI for ops visibility
3. Add worker process implementation in separate plan (not API routes)
4. Document Redis deployment requirements (maxmemory-policy, persistence)

---

*Summary completed: 2026-01-24*
*Plan execution: 3 minutes*
*Phase: 01-infrastructure-teams*
