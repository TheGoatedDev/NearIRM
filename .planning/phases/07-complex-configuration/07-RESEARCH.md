# Phase 7: Complex Configuration - Research

**Researched:** 2026-01-31
**Domain:** Visual form builders, drag-and-drop UI, calendar scheduling, timezone handling
**Confidence:** HIGH

## Summary

Phase 7 requires building two complex visual configuration interfaces: a policy builder with reorderable escalation steps, and a schedule calendar with timezone-aware rotation display. Both require sophisticated UX patterns including drag-and-drop reordering, dynamic nested form arrays, multi-select tag inputs, and custom calendar rendering.

The standard stack centers on **dnd-kit** for accessible drag-and-drop, **React Hook Form** with `useFieldArray` for dynamic form arrays, existing **date-fns/date-fns-tz** for timezone operations, and custom calendar components (no off-the-shelf solution fits monthly rotation display requirements). The project's existing Radix UI and TanStack Table foundations continue to serve well.

Key insight: This phase combines well-established patterns (form arrays, drag-and-drop) with custom UI requirements (monthly rotation calendar, vertical timeline steps) that require thoughtful composition rather than drop-in libraries.

**Primary recommendation:** Use dnd-kit's sortable preset for policy/step reordering, React Hook Form's useFieldArray for escalation steps, build custom monthly calendar grid component for rotation display, and follow UTC storage with local display conversion for all timezone handling.

## Standard Stack

The established libraries/tools for this domain:

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @dnd-kit/core | Latest | Drag-and-drop foundation | Modern, accessible, touch-enabled, actively maintained |
| @dnd-kit/sortable | Latest | Reorderable lists | Built-in sorting strategies, keyboard navigation, industry standard |
| React Hook Form | 7.x | Form state with nested arrays | Best performance for large forms, useFieldArray handles dynamic fields |
| date-fns | 4.1.0 (installed) | Date manipulation and formatting | Modern, tree-shakeable, ESM-native (already decided in 03-04) |
| date-fns-tz | 3.2.0 (installed) | Timezone conversions | Explicit control, prevents magic conversion bugs |
| Zod | 4.3.5 (installed) | Form validation | Already project standard, integrates with React Hook Form |
| TanStack React Table | 8.21.3 (installed) | Data table for policy list | Already established in Phase 6 (06-02 decision) |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @dnd-kit/modifiers | Latest | Drag constraints | Touch sensor configuration, snap-to-grid behavior |
| @dnd-kit/utilities | Latest | Helper functions | arrayMove for reordering, collision detection utilities |
| cmdk | Latest | Command menu/combobox | Tag input with autocomplete for matching rules |
| Radix UI Dialog | 1.1.15 (installed) | Modal overlays | Step creation form, override creation (if using modals) |
| class-variance-authority | 0.7.1 (installed) | Component variants | Calendar block styling (regular vs override) |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| dnd-kit | hello-pangea/dnd (react-beautiful-dnd fork) | hello-pangea is higher-level and easier for simple lists, but less flexible for custom animations and grid layouts |
| Custom calendar | react-big-calendar | react-big-calendar excels at event scheduling but doesn't fit rotation block display; custom component gives control over rotation visualization |
| Custom calendar | FullCalendar | Commercial licensing, event-focused rather than rotation-focused |
| cmdk | Custom combobox | cmdk provides battle-tested accessibility and keyboard navigation out of the box |
| React Hook Form | TanStack Form | TanStack Form is newer with good array support, but React Hook Form has more mature ecosystem and better performance track record |

**Installation:**
```bash
pnpm add @dnd-kit/core @dnd-kit/sortable @dnd-kit/modifiers @dnd-kit/utilities cmdk
```

## Architecture Patterns

### Recommended Project Structure
```
src/app/(authenticated)/
├── policies/
│   ├── page.tsx                    # Policy list with drag-reorder
│   ├── [id]/
│   │   └── page.tsx                # Policy detail/edit with escalation builder
│   └── _components/
│       ├── policy-form.tsx         # Policy metadata and matching rules
│       ├── escalation-timeline.tsx # Vertical timeline of steps with drag-reorder
│       ├── escalation-step-card.tsx # Individual step display
│       ├── tag-input.tsx           # Multi-select chip input with autocomplete
│       └── suppression-window-dialog.tsx
├── schedules/
│   ├── page.tsx                    # Schedule list
│   ├── [id]/
│   │   └── page.tsx                # Schedule detail with calendar
│   └── _components/
│       ├── schedule-form.tsx       # Schedule metadata (name, timezone)
│       ├── rotation-form.tsx       # Team selection and ordering
│       ├── monthly-calendar.tsx    # Custom month grid component
│       ├── calendar-day-cell.tsx   # Individual day with on-call team
│       ├── calendar-detail-panel.tsx # Day detail with override option
│       └── override-form.tsx       # Shift override creation
└── dashboard/
    └── _components/
        └── on-call-widget.tsx      # Current on-call display with countdown
```

### Pattern 1: Sortable List with dnd-kit

**What:** Reorderable list with visual feedback and touch support
**When to use:** Policy priority reordering, escalation step ordering
**Example:**
```typescript
// Source: https://docs.dndkit.com/presets/sortable
import { DndContext, closestCenter, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

function SortableItem({ id, children }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      {children}
    </div>
  );
}

function SortableList({ items, onReorder }) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 }
    })
  );

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      const oldIndex = items.findIndex(item => item.id === active.id);
      const newIndex = items.findIndex(item => item.id === over.id);
      onReorder(arrayMove(items, oldIndex, newIndex));
    }
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        {items.map(item => (
          <SortableItem key={item.id} id={item.id}>
            {/* item content */}
          </SortableItem>
        ))}
      </SortableContext>
    </DndContext>
  );
}
```

**Critical for touch support:** Use PointerSensor + TouchSensor with delay (250ms) and tolerance (5px) to prevent conflicts with scrolling on mobile/tablet.

### Pattern 2: Dynamic Form Arrays with useFieldArray

**What:** Nested dynamic form with validation for escalation steps
**When to use:** Policy escalation step builder
**Example:**
```typescript
// Source: https://react-hook-form.com/docs/usefieldarray
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const stepSchema = z.object({
  targetType: z.enum(['team', 'schedule', 'user']),
  targetId: z.string().uuid(),
  timeoutMinutes: z.number().min(1).max(1440),
  tier: z.enum(['standard', 'important', 'critical'])
});

const policySchema = z.object({
  name: z.string().min(1),
  matchingRules: z.object({
    severity: z.array(z.string()).optional(),
    source: z.array(z.string()).optional(),
    labels: z.array(z.object({ key: z.string(), operator: z.enum(['equals', 'exists']), value: z.string().optional() })).optional()
  }),
  steps: z.array(stepSchema).min(1)
});

function PolicyForm() {
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(policySchema),
    defaultValues: { steps: [{ targetType: 'team', targetId: '', timeoutMinutes: 15, tier: 'standard' }] }
  });

  const { fields, append, remove, move } = useFieldArray({ control, name: 'steps' });

  const handleDragEnd = (event) => {
    const { active, over } = event;
    const oldIndex = fields.findIndex(f => f.id === active.id);
    const newIndex = fields.findIndex(f => f.id === over.id);
    move(oldIndex, newIndex);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <DndContext onDragEnd={handleDragEnd}>
        <SortableContext items={fields} strategy={verticalListSortingStrategy}>
          {fields.map((field, index) => (
            <SortableItem key={field.id} id={field.id}>
              {/* Step form fields using control and index */}
            </SortableItem>
          ))}
        </SortableContext>
      </DndContext>
      <button type="button" onClick={() => append({...})}>Add Step</button>
    </form>
  );
}
```

**Key insight:** `move()` from useFieldArray updates form state without re-mounting components, preventing input focus loss during drag.

### Pattern 3: Timezone-Aware Calendar Display

**What:** Monthly calendar showing rotation blocks in user's timezone
**When to use:** Schedule visualization with shift overrides
**Example:**
```typescript
// Source: https://date-fns.org/ + https://jsdev.space/howto/timezones-date-fns/
import { startOfMonth, endOfMonth, eachDayOfInterval, format, getDay } from 'date-fns';
import { utcToZonedTime, zonedTimeToUtc } from 'date-fns-tz';

function MonthlyCalendar({ schedule, overrides, userTimezone }) {
  const today = new Date();
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Calculate on-call team for each day in schedule's timezone
  const getOnCallForDay = (date) => {
    // Convert display date to schedule's timezone for calculation
    const dateInScheduleTz = zonedTimeToUtc(format(date, 'yyyy-MM-dd') + 'T00:00:00', schedule.timezone);

    // Calculate rotation offset from schedule start
    const daysSinceStart = Math.floor((dateInScheduleTz - schedule.startDate) / (1000 * 60 * 60 * 24));
    const rotationIndex = Math.floor(daysSinceStart / 7) % schedule.teams.length;

    // Check for override
    const override = overrides.find(o =>
      date >= utcToZonedTime(o.startTime, userTimezone) &&
      date <= utcToZonedTime(o.endTime, userTimezone)
    );

    return override ? { team: override.team, isOverride: true } : { team: schedule.teams[rotationIndex], isOverride: false };
  };

  return (
    <div className="grid grid-cols-7 gap-1">
      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
        <div key={day} className="font-semibold text-center">{day}</div>
      ))}
      {/* Empty cells for days before month start */}
      {Array.from({ length: getDay(monthStart) }).map((_, i) => (
        <div key={`empty-${i}`} />
      ))}
      {days.map(day => {
        const { team, isOverride } = getOnCallForDay(day);
        return (
          <CalendarDayCell
            key={day.toISOString()}
            date={day}
            team={team}
            isOverride={isOverride}
            onClick={() => showDetailPanel(day)}
          />
        );
      })}
    </div>
  );
}
```

**Critical principle:** Store dates in UTC, calculate rotations in schedule's timezone, display in user's timezone. Never mix timezone contexts in calculations.

### Pattern 4: Relative Time Countdown

**What:** Display time until next rotation in human-readable format
**When to use:** On-call widget countdown display
**Example:**
```typescript
// Source: https://date-fns.org/
import { formatDistanceToNow, intervalToDuration, formatDuration } from 'date-fns';

function OnCallWidget({ schedule, nextRotationTime }) {
  // Simple relative format: "in 2 days"
  const simpleCountdown = formatDistanceToNow(nextRotationTime, { addSuffix: true });

  // Detailed format: "2 days 3 hours"
  const duration = intervalToDuration({ start: new Date(), end: nextRotationTime });
  const detailedCountdown = formatDuration(duration, { format: ['days', 'hours'] });

  return (
    <div>
      <h3>On-Call Now</h3>
      <p>{schedule.currentTeam.name}</p>
      <p className="text-sm text-muted-foreground">Rotates {simpleCountdown}</p>
    </div>
  );
}
```

**Note:** Use `formatDistanceToNow` for simple countdowns per context requirement ("Rotates in 2 days"). Updates automatically with client-side interval.

### Pattern 5: Multi-Select Tag Input with Autocomplete

**What:** Chip-style input for matching rules with autocomplete suggestions
**When to use:** Policy matching rules (severity, source, labels)
**Example:**
```typescript
// Source: https://ui.shadcn.com/docs/components/combobox + community patterns
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from 'cmdk';
import { Badge } from '@/components/ui/badge';

function TagInput({ value = [], onChange, suggestions = [], placeholder }) {
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');

  const handleSelect = (tag) => {
    if (!value.includes(tag)) {
      onChange([...value, tag]);
    }
    setInputValue('');
  };

  const handleRemove = (tag) => {
    onChange(value.filter(v => v !== tag));
  };

  return (
    <div className="flex flex-wrap gap-2 p-2 border rounded-md">
      {value.map(tag => (
        <Badge key={tag} variant="secondary">
          {tag}
          <button type="button" onClick={() => handleRemove(tag)} className="ml-1">×</button>
        </Badge>
      ))}
      <Command>
        <CommandInput
          value={inputValue}
          onValueChange={setInputValue}
          placeholder={placeholder}
        />
        {open && (
          <CommandGroup>
            {suggestions.filter(s => !value.includes(s) && s.includes(inputValue)).map(suggestion => (
              <CommandItem key={suggestion} onSelect={() => handleSelect(suggestion)}>
                {suggestion}
              </CommandItem>
            ))}
            <CommandEmpty>No results found.</CommandEmpty>
          </CommandGroup>
        )}
      </Command>
    </div>
  );
}
```

**Accessibility note:** cmdk provides ARIA attributes and keyboard navigation (Arrow keys, Enter, Escape) out of the box.

### Anti-Patterns to Avoid

- **Mixing timezone contexts in calculations:** Never calculate rotation offsets using display timezone. Always use schedule's timezone for calculations, then convert for display only.
- **Form state in drag-and-drop:** Don't manage form array order separately from form state. Use useFieldArray's `move()` to keep form state and UI in sync.
- **Re-mounting sortable items:** Using array index as key causes re-mounts during reorder. Use stable IDs from useFieldArray's `fields[].id`.
- **Synchronous mutation after drag:** Saving to server after every drag creates poor UX. Update local state optimistically, save on explicit submit or blur.
- **HTML5 drag-and-drop on touch:** Native HTML5 drag-and-drop doesn't work on touch devices. Always use dnd-kit or similar library with proper sensor configuration.

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Accessible drag-and-drop | Custom mouse/touch handlers | @dnd-kit/core + @dnd-kit/sortable | Keyboard navigation, screen reader support, touch gestures, collision detection, and WCAG compliance are complex to implement correctly |
| Timezone conversion | Manual UTC offset math | date-fns-tz with utcToZonedTime/zonedTimeToUtc | DST transitions, historical timezone rule changes, and leap seconds make manual timezone math error-prone |
| Relative time formatting | Custom duration calculation | date-fns formatDistanceToNow + formatDuration | Handles pluralization, internationalization, and edge cases (e.g., "a few seconds ago" vs "just now") |
| Multi-select combobox | Custom dropdown + search | cmdk (Command) | Keyboard navigation, fuzzy search, ARIA attributes, focus management, and portal rendering are non-trivial |
| Form array validation | Manual field tracking | React Hook Form useFieldArray + Zod | Handles nested validation, touched/dirty state, error messages, and re-validation on dependency changes |
| Touch-friendly drag | Mouse event + touch event handlers | dnd-kit TouchSensor with delay/tolerance | Prevents scroll conflicts, handles multi-touch, manages gesture cancellation, and provides consistent cross-device behavior |

**Key insight:** Accessibility, timezone handling, and complex form state are domains where library solutions prevent subtle bugs that surface in production.

## Common Pitfalls

### Pitfall 1: Timezone Conversion at Wrong Layer

**What goes wrong:** Converting future times to UTC at save time causes incorrect times after DST changes
**Why it happens:** Developer converts schedule handoff time (e.g., "9:00 AM PST") to UTC when creating schedule, storing "17:00 UTC". When DST ends, 9:00 AM PST becomes 18:00 UTC, but stored value is still 17:00 UTC.
**How to avoid:** Store handoff time as local time string ("09:00:00") + timezone string ("America/Los_Angeles"). Convert to UTC only when calculating "who's on call right now".
**Warning signs:** Shift handoff times appear to change after DST transitions; on-call widget shows wrong team near DST boundaries.

**Prior decision alignment:** This follows 03-01 decision to store handoff time as local time string in schedule's timezone. Already correctly implemented in backend.

### Pitfall 2: Drag-and-Drop State Sync Issues

**What goes wrong:** Form validation errors after reordering, or reorder doesn't persist after blur/re-focus
**Why it happens:** Drag-and-drop updates local state array but doesn't update React Hook Form's internal state, causing divergence.
**How to avoid:** Use useFieldArray's `move(oldIndex, newIndex)` in onDragEnd handler. This updates form state atomically without triggering re-validation.
**Warning signs:** Console errors about "uncontrolled to controlled component", validation errors on untouched fields, order resets on blur.

**Example fix:**
```typescript
// BAD: Updates local state but not form state
const [steps, setSteps] = useState(formSteps);
const handleDragEnd = (event) => {
  setSteps(arrayMove(steps, oldIndex, newIndex));
};

// GOOD: Updates form state via useFieldArray
const { fields, move } = useFieldArray({ control, name: 'steps' });
const handleDragEnd = (event) => {
  move(oldIndex, newIndex);
};
```

### Pitfall 3: Touch Drag Activates Scroll

**What goes wrong:** User tries to reorder on tablet/phone but page scrolls instead of dragging
**Why it happens:** Touch events trigger scroll by default. No activation constraint means drag activates immediately on touch-down, conflicting with scroll gesture.
**How to avoid:** Configure TouchSensor with `activationConstraint: { delay: 250, tolerance: 5 }`. User must press-and-hold 250ms or move >5px before drag activates, allowing normal scrolling.
**Warning signs:** Drag-and-drop works on desktop but not on touch devices; users report "reordering doesn't work on my phone".

**Source:** https://docs.dndkit.com/presets/sortable - Official dnd-kit documentation recommendation

### Pitfall 4: Nested Array Validation Timing

**What goes wrong:** Adding new step shows validation errors immediately; deleting step leaves ghost errors
**Why it happens:** React Hook Form validates on change by default. Adding empty step triggers "required" errors. Deleting step doesn't clear its validation state immediately.
**How to avoid:** Set validation mode to `onBlur` or `onSubmit`, not `onChange`. Use `shouldUnregister: true` in useFieldArray to clean up validation state on removal.
**Warning signs:** Red error messages on pristine fields; error count doesn't match visible errors; "step 5 is required" but there are only 3 steps.

**Example configuration:**
```typescript
const { control } = useForm({
  mode: 'onBlur', // Not onChange
  resolver: zodResolver(schema)
});

const { fields, remove } = useFieldArray({
  control,
  name: 'steps',
  shouldUnregister: true // Clean up on remove
});
```

**Prior decision alignment:** Follows 06-02 decision for validation on blur pattern.

### Pitfall 5: Calendar Day Click While Dragging

**What goes wrong:** Clicking a calendar day to view details accidentally triggers when ending a drag operation
**Why it happens:** DndContext doesn't stop click event propagation. onDragEnd fires, then onClick fires on the drop target.
**How to avoid:** Track drag state with isDragging from useSortable. Disable onClick handlers when isDragging is true, or add short debounce after drag end.
**Warning signs:** Detail panel opens when finishing drag; double-action on drop (reorder + navigate).

**Example fix:**
```typescript
const { isDragging } = useSortable({ id: item.id });

<CalendarDay
  onClick={isDragging ? undefined : handleDayClick}
/>
```

### Pitfall 6: Optimistic Update Rollback Complexity

**What goes wrong:** Optimistic reorder fails on server, but UI rollback leaves stale data or causes flicker
**Why it happens:** TanStack Query cache update during optimistic update doesn't snapshot previous state correctly, or rollback happens after user made additional changes.
**How to avoid:** For simple reordering, use UI-only optimistic update (update local state, submit on blur/save button). For immediate persistence, use TanStack Query's onMutate to snapshot previous cache value, return it, and use it in onError for rollback.
**Warning signs:** Items jump positions after save fails; duplicate items appear briefly; "flickering" on error.

**Prior decision alignment:** Follows 06-02 decision for optimistic updates pattern.

**Recommended approach for Phase 7:**
```typescript
// Policy reordering: Optimistic UI, save on explicit action (not per-drag)
const [localPolicies, setLocalPolicies] = useState(policies);

// Escalation step reordering: Form-managed, save on submit
const { move } = useFieldArray({ control, name: 'steps' });
```

## Code Examples

Verified patterns from official sources:

### Combining dnd-kit with React Hook Form
```typescript
// Source: dnd-kit docs + React Hook Form docs integration
import { DndContext, closestCenter, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useForm, useFieldArray, Controller } from 'react-hook-form';

function EscalationStepCard({ id, index, control, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="relative flex gap-4 border rounded-lg p-4">
      {/* Drag handle - separate from form fields to prevent input interference */}
      <button type="button" {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing">
        <GripVertical className="h-4 w-4" />
      </button>

      <div className="flex-1 space-y-4">
        <Controller
          control={control}
          name={`steps.${index}.targetType`}
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="team">Team</SelectItem>
                <SelectItem value="schedule">Schedule</SelectItem>
                <SelectItem value="user">User</SelectItem>
              </SelectContent>
            </Select>
          )}
        />

        <Controller
          control={control}
          name={`steps.${index}.targetId`}
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              {/* Target selection based on targetType */}
            </Select>
          )}
        />

        <Controller
          control={control}
          name={`steps.${index}.timeoutMinutes`}
          render={({ field }) => (
            <Input type="number" {...field} onChange={e => field.onChange(Number(e.target.value))} />
          )}
        />
      </div>

      <button type="button" onClick={() => onRemove(index)}>
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

function EscalationBuilder() {
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(policySchema),
    mode: 'onBlur',
    defaultValues: { steps: [] }
  });

  const { fields, append, remove, move } = useFieldArray({
    control,
    name: 'steps',
    shouldUnregister: true
  });

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } })
  );

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = fields.findIndex(f => f.id === active.id);
      const newIndex = fields.findIndex(f => f.id === over.id);
      move(oldIndex, newIndex);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="relative">
        {/* Vertical timeline connector */}
        <div className="absolute left-6 top-8 bottom-8 w-0.5 bg-border" />

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={fields.map(f => f.id)} strategy={verticalListSortingStrategy}>
            {fields.map((field, index) => (
              <EscalationStepCard
                key={field.id}
                id={field.id}
                index={index}
                control={control}
                onRemove={remove}
              />
            ))}
          </SortableContext>
        </DndContext>
      </div>

      <button
        type="button"
        onClick={() => append({ targetType: 'team', targetId: '', timeoutMinutes: 15, tier: 'standard' })}
      >
        Add Escalation Step
      </button>

      <button type="submit">Save Policy</button>
    </form>
  );
}
```

### Custom Monthly Calendar with Rotation Display
```typescript
// Custom implementation based on date-fns patterns
import { startOfMonth, endOfMonth, eachDayOfInterval, format, getDay, isSameDay, startOfWeek } from 'date-fns';
import { utcToZonedTime } from 'date-fns-tz';

interface RotationSchedule {
  id: string;
  name: string;
  timezone: string;
  startDate: Date; // UTC
  teams: Array<{ id: string; name: string; color: string }>;
  rotationLengthDays: number; // Always 7 for Phase 1
}

interface Override {
  id: string;
  startTime: Date; // UTC
  endTime: Date; // UTC
  teamId: string;
}

function MonthlyRotationCalendar({
  schedule,
  overrides,
  userTimezone,
  onDayClick
}: {
  schedule: RotationSchedule;
  overrides: Override[];
  userTimezone: string;
  onDayClick: (date: Date) => void;
}) {
  const today = new Date();
  const monthStart = startOfMonth(today);
  const monthEnd = endOfMonth(today);
  const calendarStart = startOfWeek(monthStart);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const getOnCallForDay = (date: Date) => {
    // Check for override first (stored in UTC, convert for display)
    const override = overrides.find(o => {
      const overrideStart = utcToZonedTime(o.startTime, userTimezone);
      const overrideEnd = utcToZonedTime(o.endTime, userTimezone);
      return date >= overrideStart && date <= overrideEnd;
    });

    if (override) {
      const team = schedule.teams.find(t => t.id === override.teamId);
      return { team, isOverride: true };
    }

    // Calculate rotation in schedule's timezone
    const dateInScheduleTz = new Date(date.toLocaleString('en-US', { timeZone: schedule.timezone }));
    const startInScheduleTz = new Date(schedule.startDate.toLocaleString('en-US', { timeZone: schedule.timezone }));

    const daysSinceStart = Math.floor((dateInScheduleTz.getTime() - startInScheduleTz.getTime()) / (1000 * 60 * 60 * 24));
    const weeksElapsed = Math.floor(daysSinceStart / 7);
    const rotationIndex = weeksElapsed % schedule.teams.length;

    return { team: schedule.teams[rotationIndex], isOverride: false };
  };

  return (
    <div className="border rounded-lg overflow-hidden">
      {/* Month header */}
      <div className="bg-muted px-4 py-2 font-semibold">
        {format(monthStart, 'MMMM yyyy')}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7">
        {/* Day headers */}
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="border-b border-r p-2 text-center text-sm font-medium bg-muted/50">
            {day}
          </div>
        ))}

        {/* Empty cells for days before month start */}
        {Array.from({ length: getDay(monthStart) }).map((_, i) => (
          <div key={`empty-start-${i}`} className="border-b border-r p-2 bg-muted/20" />
        ))}

        {/* Calendar days */}
        {days.map(day => {
          const { team, isOverride } = getOnCallForDay(day);
          const isToday = isSameDay(day, today);

          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => onDayClick(day)}
              className={cn(
                "border-b border-r p-2 text-left hover:bg-accent transition-colors min-h-[80px]",
                isToday && "ring-2 ring-primary ring-inset"
              )}
            >
              <div className="text-sm font-medium mb-1">{format(day, 'd')}</div>
              {team && (
                <div
                  className={cn(
                    "rounded px-2 py-1 text-xs",
                    isOverride ? "border-2 border-dashed" : "border"
                  )}
                  style={{
                    backgroundColor: `${team.color}20`,
                    borderColor: team.color
                  }}
                >
                  {team.name}
                </div>
              )}
            </button>
          );
        })}

        {/* Empty cells for days after month end */}
        {Array.from({ length: 6 - getDay(monthEnd) }).map((_, i) => (
          <div key={`empty-end-${i}`} className="border-b border-r p-2 bg-muted/20" />
        ))}
      </div>
    </div>
  );
}
```

### On-Call Widget with Countdown
```typescript
// Source: date-fns documentation patterns
import { formatDistanceToNow, addDays } from 'date-fns';
import { useEffect, useState } from 'react';

function OnCallWidget({ schedule }: { schedule: RotationSchedule }) {
  const [countdown, setCountdown] = useState('');

  useEffect(() => {
    const updateCountdown = () => {
      // Calculate next rotation time in schedule's timezone
      const now = new Date();
      const scheduleNow = new Date(now.toLocaleString('en-US', { timeZone: schedule.timezone }));
      const scheduleStart = new Date(schedule.startDate.toLocaleString('en-US', { timeZone: schedule.timezone }));

      const daysSinceStart = Math.floor((scheduleNow.getTime() - scheduleStart.getTime()) / (1000 * 60 * 60 * 24));
      const daysIntoCurrentRotation = daysSinceStart % 7;
      const daysUntilNextRotation = 7 - daysIntoCurrentRotation;

      const nextRotation = addDays(scheduleNow, daysUntilNextRotation);
      setCountdown(formatDistanceToNow(nextRotation, { addSuffix: true }));
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [schedule]);

  const currentOnCall = getCurrentOnCallTeam(schedule);

  return (
    <div className="border rounded-lg p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">On-Call Now</h3>
        <span className="text-xs text-muted-foreground">{schedule.name}</span>
      </div>

      <div className="space-y-2">
        <div className="font-medium">{currentOnCall.name}</div>

        {/* Team member avatars */}
        <div className="flex -space-x-2">
          {currentOnCall.members.map(member => (
            <Avatar key={member.id} className="border-2 border-background">
              <AvatarImage src={member.avatarUrl} />
              <AvatarFallback>{member.name.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
          ))}
        </div>
      </div>

      <div className="text-sm text-muted-foreground flex items-center gap-2">
        <Clock className="h-3 w-3" />
        <span>Rotates {countdown}</span>
      </div>

      <Button variant="outline" size="sm" className="w-full" asChild>
        <Link href="/schedules">View All Schedules</Link>
      </Button>
    </div>
  );
}
```

### Tag Input with Autocomplete (Matching Rules)
```typescript
// Based on cmdk patterns and shadcn combobox
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '@/components/ui/command';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

function MatchingRulesInput({
  value = [],
  onChange,
  type
}: {
  value: string[];
  onChange: (value: string[]) => void;
  type: 'severity' | 'source';
}) {
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');

  const suggestions = type === 'severity'
    ? ['critical', 'high', 'medium', 'low', 'info']
    : ['grafana', 'prometheus', 'datadog', 'sentry', 'newrelic']; // From recent alerts

  const filteredSuggestions = suggestions.filter(s =>
    !value.includes(s) &&
    s.toLowerCase().includes(inputValue.toLowerCase())
  );

  const handleSelect = (suggestion: string) => {
    onChange([...value, suggestion]);
    setInputValue('');
  };

  const handleRemove = (tag: string) => {
    onChange(value.filter(v => v !== tag));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && inputValue && !filteredSuggestions.includes(inputValue)) {
      e.preventDefault();
      // Allow custom values
      onChange([...value, inputValue]);
      setInputValue('');
    }

    if (e.key === 'Backspace' && !inputValue && value.length > 0) {
      // Remove last tag on backspace when input empty
      onChange(value.slice(0, -1));
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div className="flex flex-wrap gap-2 p-2 border rounded-md cursor-text min-h-[42px]">
          {value.map(tag => (
            <Badge key={tag} variant="secondary" className="gap-1">
              {tag}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemove(tag);
                }}
                className="hover:bg-secondary-foreground/20 rounded-full"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          <input
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            onFocus={() => setOpen(true)}
            placeholder={value.length === 0 ? `Select ${type}...` : ''}
            className="flex-1 outline-none bg-transparent min-w-[120px]"
          />
        </div>
      </PopoverTrigger>

      <PopoverContent className="p-0 w-[300px]" align="start">
        <Command>
          <CommandEmpty>
            {inputValue ? `Press Enter to add "${inputValue}"` : 'No results found.'}
          </CommandEmpty>
          <CommandGroup>
            {filteredSuggestions.map(suggestion => (
              <CommandItem key={suggestion} onSelect={() => handleSelect(suggestion)}>
                {suggestion}
              </CommandItem>
            ))}
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| react-beautiful-dnd | @dnd-kit or @hello-pangea/dnd | 2022 | react-beautiful-dnd deprecated; dnd-kit is modern replacement with better touch support |
| moment.js | date-fns | 2020+ | Moment deprecated; date-fns is tree-shakeable, ESM-native, and actively maintained |
| Manual timezone offset math | date-fns-tz + IANA timezone database | 2018+ | Explicit conversion functions prevent "magic" bugs; IANA database handles DST automatically |
| Native HTML5 drag-and-drop | Library-based drag-and-drop | 2020+ | HTML5 API doesn't support touch devices; modern libraries provide unified approach |
| Formik | React Hook Form | 2021+ | RHF offers better performance (uncontrolled by default), smaller bundle, and better TypeScript support |
| Custom form array management | useFieldArray hook | 2020+ | Built-in hooks handle re-renders, validation timing, and cleanup automatically |
| Class-based calendar components | Function components with hooks | 2019+ | Hooks enable better composition and state reuse |

**Deprecated/outdated:**
- **react-beautiful-dnd:** Deprecated by Atlassian in 2023; use @hello-pangea/dnd (community fork) or @dnd-kit (modern alternative)
- **moment.js:** Deprecated in favor of native Intl API or date-fns; still widely used but not recommended for new projects
- **Manual position management:** Libraries like dnd-kit handle position calculation, collision detection, and animation automatically

## Open Questions

Things that couldn't be fully resolved:

1. **Calendar component choice**
   - What we know: Popular libraries (react-big-calendar, FullCalendar) are event-focused; rotation display requires custom approach
   - What's unclear: Whether simpler library (react-calendar by wojtekmaj) could be adapted or full custom build is better
   - Recommendation: Build custom monthly grid component (Pattern 3 example). Rotation visualization is unique enough that library adaptation would be more work than custom build. Reuse existing Radix UI primitives for detail panel.

2. **Multi-select component library**
   - What we know: Radix UI has no native multi-select/combobox; shadcn/ui uses cmdk for combobox pattern
   - What's unclear: Whether to use cmdk directly or adopt community multi-select solution (shadcn-multi-select-component)
   - Recommendation: Use cmdk directly with custom multi-select wrapper (Pattern 5 example). Community components add dependency but provide polish; evaluate based on time budget. cmdk is already proven in project's shadcn/ui foundation.

3. **Step creation UX (inline vs modal)**
   - What we know: Context marks this as "Claude's discretion"; both patterns are valid
   - What's unclear: Which pattern fits better with Phase 6 established patterns
   - Recommendation: Check 06-02 and 06-03 implementations. If existing forms use inline patterns (likely based on controlled forms decision), use inline step cards with "Add Step" button below timeline. If dialogs are common for create operations, use dialog for step creation. Inline is recommended for better visual flow of timeline.

## Sources

### Primary (HIGH confidence)

- [dnd-kit Official Documentation](https://docs.dndkit.com) - Sortable preset, sensors, collision detection
- [dnd-kit Sortable Preset](https://docs.dndkit.com/presets/sortable) - Complete sortable list implementation
- [React Hook Form useFieldArray](https://react-hook-form.com/docs/usefieldarray) - Dynamic field array documentation
- [date-fns Official Documentation](https://date-fns.org/) - Date manipulation and formatting functions
- [date-fns-tz npm package](https://www.npmjs.com/package/date-fns-tz) - Timezone conversion utilities
- [How to Handle Timezones with date-fns and date-fns-tz](https://jsdev.space/howto/timezones-date-fns/) - Timezone handling guide

### Secondary (MEDIUM confidence)

- [Top 5 Drag-and-Drop Libraries for React in 2026 | Puck](https://puckeditor.com/blog/top-5-drag-and-drop-libraries-for-react) - Library comparison
- [TanStack Query Optimistic Updates](https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates) - Official optimistic update patterns
- [React Query and Forms | TkDodo's blog](https://tkdodo.eu/blog/react-query-and-forms) - Integration patterns
- [Taming the dragon: Accessible drag and drop – React Spectrum Blog](https://react-spectrum.adobe.com/blog/drag-and-drop.html) - Accessibility guidance
- [4 Major Patterns for Accessible Drag and Drop | Salesforce UX](https://medium.com/salesforce-ux/4-major-patterns-for-accessible-drag-and-drop-1d43f64ebf09) - Accessibility patterns
- [Best practices for timestamps and time zones in databases](https://www.tinybird.co/blog/database-timestamps-timezones) - Storage best practices
- [3 simple rules for effectively handling dates and timezones](https://dev.to/corykeane/3-simple-rules-for-effectively-handling-dates-and-timezones-1pe0) - Timezone principles

### Secondary (MEDIUM confidence - Community Solutions)

- [shadcn-multi-select-component](https://github.com/sersavan/shadcn-multi-select-component) - Community multi-select
- [shadcn/ui combobox](https://ui.shadcn.com/docs/components/combobox) - Combobox component patterns
- [React Big Calendar](https://www.npmjs.com/package/react-big-calendar) - Popular calendar library (evaluated but not recommended for rotation display)
- [DayPilot React Calendar](https://code.daypilot.org/26289/react-monthly-calendar-tutorial) - Alternative calendar library

### Tertiary (LOW confidence - marked for validation)

- [react-calendar by wojtekmaj](https://github.com/wojtekmaj/react-calendar) - Lightweight calendar library (not fully evaluated for rotation use case)
- Community blog posts on form builder patterns (multiple sources, not individually authoritative)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - dnd-kit, React Hook Form, date-fns are well-documented with official sources; already using date-fns and RHF patterns in project
- Architecture: HIGH - Patterns verified with official documentation; timezone handling aligns with existing backend decisions (03-01, 03-04)
- Pitfalls: HIGH - Timezone pitfalls verified with multiple authoritative sources; drag-and-drop issues documented in official dnd-kit docs; form array timing from React Hook Form official docs
- Calendar component: MEDIUM - Custom build recommended based on evaluation, but not tested in production; calendar libraries exist but don't fit rotation display requirements

**Research date:** 2026-01-31
**Valid until:** 30 days (2026-03-02) - Core libraries are stable; re-check for dnd-kit or cmdk major version updates
