# Queue Workers

**Created:** 2026-01-29
**Last Updated:** 2026-01-29

<overview>
## Overview

Queue Workers uses BullMQ with Redis for async job processing across notification, escalation, alert ingestion, and resolution queues. Provides reliable background job execution with retry handling and delayed job support.

</overview>

<current_state>
## Current State

- **Queue Library**: BullMQ with ioredis
- **Queues**:
  - `notifications` - Send notifications via all channels
  - `escalations` - Timeout-based escalation step execution
  - `alert-ingestion` - Process incoming webhook alerts
  - `resolutions` - Auto-resolution after acknowledgment timeout
- **Redis Connections**: Dual connections with different retry strategies
  - Queue (producer): Fast-fail, maxRetriesPerRequest: 20
  - Worker (consumer): Persistent, maxRetriesPerRequest: null
- **Retry Strategy**: Exponential backoff (2s base for most, 1s for time-sensitive alerts)

</current_state>

<rules>
## Rules/Conventions

- **Dual Redis Connections**: Queues use fast-fail, workers use persistent connection
- **Retry Attempts**: 5 for notifications/escalations, 3 for alerts/resolution (faster failure visibility)
- **Backoff Base**: 2s for standard queues, 1s for alert processing (time-sensitive)
- **Job Retention**: Keep completed jobs 1 hour, keep failed jobs indefinitely for debugging
- **Error Handlers**: Log errors but don't crash process (graceful degradation)
- **Health Check**: Use PING command via checkRedisHealth()
- **Worker Concurrency**: 10 for notifications (lighter), default for others

</rules>

<related_files>
## Related Files

### Infrastructure
- `src/server/queue/connection.ts` - Redis connection config (dual connections)
- `src/server/queue/queues.ts` - Queue definitions with default job options

### Workers
- `src/server/queue/workers/notification.ts` - Notification delivery worker
- `src/server/queue/workers/escalation.ts` - Escalation timeout worker
- `src/server/queue/workers/alert.ts` - Alert ingestion worker
- `src/server/queue/workers/resolution.ts` - Auto-resolution worker

### Test Utilities
- `src/server/queue/test-job.ts` - Test job for queue verification

</related_files>
