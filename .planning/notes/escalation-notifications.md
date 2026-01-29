# Escalation & Notifications

**Created:** 2026-01-29
**Last Updated:** 2026-01-29

<overview>
## Overview

Escalation & Notifications executes policy steps with timed escalation, multi-channel delivery, and re-escalation cycles. The system routes alerts through escalation steps, resolves targets dynamically, and sends notifications via the user's preferred channel.

</overview>

<current_state>
## Current State

- **Job Queues**: BullMQ with Redis for escalation, notification, and resolution queues
- **Step Execution**: First step immediate, subsequent steps via delayed jobs
- **Target Resolution**: 3 types - user (direct), team (all members), schedule (current on-call resolved dynamically)
- **Race Condition Defense**: Check alert/escalation status before each step and notification
- **Re-escalation**: Triggered if acknowledged alert not resolved within timeout
  - Default timeout: 30 minutes
  - Max cycles: 3
  - Notifies at important tier
- **Channel Dispatch**: Email, push, Slack, webhook, WhatsApp (via WAHA)
- **Delivery Tracking**: Status updated inline during send

</current_state>

<rules>
## Rules/Conventions

- **Job Deduplication**: Use `{escalationId}_step_{stepNumber}` pattern for jobId
- **Status Check First**: Always verify escalation status before executing step (race condition defense)
- **Dynamic Schedule Resolution**: Resolve getCurrentOnCallTeam at execution time, not at escalation start
- **Re-escalation Tier**: Always use "important" tier for re-escalation notifications
- **Exhausted Status**: Set when no more steps exist or max re-escalation cycles reached
- **Worker Concurrency**: 10 for notifications (lighter operations)
- **Job Name Routing**: Use job.name (e.g., "send-notification", "re-escalation-check") to route within single queue
- **Stop Escalation**: Remove all pending jobs by iterating jobId pattern up to step 20

</rules>

<related_files>
## Related Files

### Core Logic
- `src/lib/policies/escalation.ts` - Escalation execution engine (startEscalation, executeEscalationStep, executeReEscalation, stopEscalation)

### Workers
- `src/server/queue/workers/escalation.ts` - Escalation timeout worker
- `src/server/queue/workers/notification.ts` - Notification delivery worker
- `src/server/queue/workers/resolution.ts` - Auto-resolution worker

### Queue Config
- `src/server/queue/connection.ts` - Redis connection config
- `src/server/queue/queues.ts` - Queue definitions (escalationQueue, notificationQueue, resolutionQueue)

### Notification Delivery
- `src/server/notifications/send.ts` - Multi-channel send logic
- `src/server/notifications/senders.ts` - Channel-specific senders (email, push, Slack, webhook, WhatsApp)

</related_files>
