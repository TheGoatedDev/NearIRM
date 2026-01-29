# Notification Policies

**Created:** 2026-01-29
**Last Updated:** 2026-01-29

<overview>
## Overview

Notification Policies routes alerts to targets based on first-match-wins rules with severity/source/label matching and suppression windows. Each policy defines matching criteria and escalation steps that determine who gets notified and when.

</overview>

<current_state>
## Current State

- **Matching Rules**: JSON structure with severity array, sources array, and label matchers
- **Policy Priority**: Position-based ordering (lower position = higher priority)
- **Target Types**: Three types - team, schedule (resolves to on-call team), user
- **Escalation Steps**: Each step has stepNumber, target, timeoutMinutes, notificationTier
- **Notification Tiers**: standard, important, critical (controls urgency of delivery)
- **Suppression Windows**: Time-based maintenance windows that block all alerts
- **Default Policy**: Fallback when no other policy matches (cannot be deleted/deactivated)
- **Lifecycle Config**: autoResolveTimeoutMinutes, reAckBehavior (clear_on_fire/keep_acknowledged)

</current_state>

<rules>
## Rules/Conventions

- **First-Match-Wins**: Policies evaluated in position order, first match ends evaluation
- **Empty Rules = Catch-All**: Null or empty matchingRules matches all alerts
- **Severity/Sources OR'd**: Alert must match ANY value in array
- **Labels AND'd**: Alert must match ALL label matchers
- **Label Operators**: "equals" for exact match, "exists" (or value "*") for key presence
- **Default Policy Protection**: Cannot delete, deactivate, or reorder the default policy
- **Position Normalization**: Positions renumbered after delete/reorder operations
- **Atomic Step Updates**: Steps replaced via delete+insert pattern (not diff-based)
- **Target Validation**: All target references validated during step updates
- **Future-Only Windows**: Suppression windows must have startTime in the future

</rules>

<related_files>
## Related Files

### Schema
- `src/server/db/schema/policies.ts` - Database schema (notificationPolicies, policyEscalationSteps, alertEscalations, suppressionWindows)

### Core Logic
- `src/lib/policies/match.ts` - Policy matching algorithm (findMatchingPolicy, evaluateMatchingRules)
- `src/lib/policies/suppression.ts` - Suppression window checking
- `src/lib/policies/escalation.ts` - Escalation execution and control

### API
- `src/server/routers/policies.ts` - tRPC router (12 procedures: CRUD, position ordering, step management, suppression windows)

</related_files>
