# On-Call Scheduling

**Created:** 2026-01-29
**Last Updated:** 2026-01-29

<overview>
## Overview

On-Call Scheduling manages rotation schedules with timezone-aware resolution, layers, and shift swap overrides. Determines which team is currently on-call for routing alerts through the escalation system.

</overview>

<current_state>
## Current State

- **Rotation Types**: Weekly only (v1 decision - covers 80% use case)
- **Layers**: Single layer support (multi-layer deferred to v2)
- **Timezone Handling**: IANA string storage, handoff time as local HH:MM:SS
- **Resolution Algorithm**: Calculates rotation position from start date + elapsed time
- **Override System**: Team-to-team shift swaps, auto-approved in v1 (approval workflow deferred)
- **DST Handling**: Verified via TDD with date-fns-tz

</current_state>

<rules>
## Rules/Conventions

- **Date Library**: Use date-fns over moment.js (moment deprecated, date-fns is modern and ESM-native)
- **Timezone Validation**: Use `Intl.supportedValuesOf('timeZone')` for always up-to-date validation
- **Weekly Rotation**: Hardcoded to 604800 seconds (7 days) per Phase 1 decision
- **Query Performance**: Use combined schedule/layers query to reduce DB roundtrips
- **Queries Before Start**: Return first team when query time is before rotation start
- **Team Ordering**: Use orderIndex for deterministic rotation sequence
- **Override Priority**: Approved overrides replace base team during their time window
- **No Cascade on Override Teams**: Preserve audit trail even if team references are deleted

</rules>

<related_files>
## Related Files

### Core Files
- `src/lib/schedules/resolve.ts` - Schedule resolution algorithm (getCurrentOnCallTeam, getScheduleResolution)
- `src/lib/schedules/shift-swap.ts` - Shift swap request handling
- `src/lib/schedules/index.ts` - Module exports

### Schema
- `src/server/db/schema/schedules.ts` - Database schema (schedules, scheduleLayers, scheduleLayerTeams, scheduleOverrides)

### API
- `src/server/routers/schedules.ts` - tRPC router for schedule CRUD and rotation management

### Tests
- `src/lib/schedules/__tests__/resolve.test.ts` - 12 comprehensive tests via TDD

</related_files>
