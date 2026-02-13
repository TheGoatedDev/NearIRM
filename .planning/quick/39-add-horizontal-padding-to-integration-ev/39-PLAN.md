# Quick Task 39: Add horizontal padding to integration event log sheet content

## Goal
Add left and right padding to the integration event log Sheet content so items don't sit flush against the edges.

## Tasks

### Task 1: Add px-4 to ScrollArea content containers
**File:** `src/app/(dashboard)/dashboard/settings/_components/integration-event-log.tsx`

Add `px-4` class to the three content containers inside the ScrollArea:
1. Loading skeleton container
2. Empty state container
3. Events list container

This provides consistent horizontal padding across all states of the event log sheet.
