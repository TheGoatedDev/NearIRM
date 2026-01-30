# Phase 6: Foundation Pages - Research

**Researched:** 2026-01-30
**Domain:** Next.js 15 App Router UI pages with shadcn/ui components, tRPC integration, responsive navigation
**Confidence:** HIGH

## Summary

This phase builds UI pages for team management using the existing Next.js 15 App Router, tRPC backend, and shadcn/ui component library. Research reveals the codebase already has strong patterns established: sidebar navigation with SidebarProvider/SidebarInset layout, tRPC mutations with toast feedback, and shadcn/ui components already installed (table, sidebar, sheet, dialog, avatar, badge, dropdown-menu, alert-dialog, skeleton, select, input).

The standard approach is to leverage TanStack React Table for sortable tables, use controlled forms with Zod validation (no React Hook Form needed - codebase doesn't use it), and utilize the existing sidebar infrastructure which already supports mobile drawer overlay and icon-only collapsed mode with hover expansion.

**Primary recommendation:** Build on existing patterns in dashboard-content.tsx and app-sidebar.tsx. Add TanStack React Table for team list sorting, use breadcrumb component (not yet installed), and follow the established tRPC mutation patterns with optimistic updates via TanStack Query's onMutate/onError callbacks.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @tanstack/react-table | latest | Sortable tables | Headless, official shadcn/ui recommendation for data tables, tree-shakable |
| zod | 4.3.5 (installed) | Form validation | Already used in tRPC routers, type-safe, no React Hook Form needed |
| next/link + usePathname | Next.js 15 | Navigation | Built-in Next.js routing, already used in app-sidebar.tsx |
| sonner | 2.0.7 (installed) | Toast notifications | Already integrated, used for success/error feedback |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| lucide-react | 0.562.0 (installed) | Icons | Consistent with existing sidebar icons |
| date-fns | 4.1.0 (installed) | Date formatting | Already in package.json, for "created date" and "last activity" columns |
| class-variance-authority | 0.7.1 (installed) | Component variants | Used by shadcn/ui for badge role styling |

### shadcn/ui Components Needed
| Component | Status | Purpose |
|-----------|--------|---------|
| table | ✓ Installed | Team list table structure |
| sidebar | ✓ Installed | Already has SidebarProvider, collapsible, mobile drawer |
| sheet | ✓ Installed | Mobile drawer (Radix Dialog-based) |
| dialog | ✓ Installed | Modals for create/delete confirmations |
| dropdown-menu | ✓ Installed | Quick actions menu, role change dropdown |
| alert-dialog | ✓ Installed | Dangerous action confirmations |
| avatar | ✓ Installed | Member avatars in list/detail |
| badge | ✓ Installed | Role badges |
| skeleton | ✓ Installed | Loading states |
| select | ✓ Installed | Role dropdown |
| input | ✓ Installed | Form fields |
| breadcrumb | ✗ Need to add | Navigation breadcrumbs |
| button | ✓ Installed | Actions and submissions |
| label | ✓ Installed | Form labels |

**Installation:**
```bash
# Only need to add breadcrumb and TanStack Table
pnpm dlx shadcn@latest add breadcrumb
pnpm add @tanstack/react-table
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── app/
│   ├── (authenticated)/          # Route group for protected pages
│   │   ├── teams/
│   │   │   ├── page.tsx          # Team list (Server Component)
│   │   │   └── [teamId]/
│   │   │       └── page.tsx      # Team detail (Server Component)
│   │   └── layout.tsx            # Shared dashboard layout
│   └── _components/              # Shared client components
│       ├── dashboard-layout.tsx  # Layout wrapper with sidebar
│       └── team-*.tsx            # Team-specific components
├── components/
│   ├── ui/                       # shadcn/ui components
│   └── app-sidebar.tsx           # Main sidebar (already exists)
└── server/
    └── api/
        └── routers/
            └── teams.ts          # tRPC router (already exists)
```

### Pattern 1: Next.js 15 Nested Layouts
**What:** Route groups and nested layouts for shared UI shells
**When to use:** Dashboard pages that share sidebar navigation
**Example:**
```typescript
// Source: https://nextjs.org/docs/app/getting-started/layouts-and-pages
// app/(authenticated)/layout.tsx
export default function AuthenticatedLayout({
  children,
}: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
```

**Current codebase pattern:** dashboard-content.tsx wraps content with SidebarProvider. New pages should use (authenticated) route group with shared layout.

### Pattern 2: TanStack React Table with shadcn/ui
**What:** Column definitions with sorting, accessible headers
**When to use:** Team list table with sortable columns
**Example:**
```typescript
// Source: https://ui.shadcn.com/docs/components/data-table
import { ColumnDef } from "@tanstack/react-table";

const columns: ColumnDef<Team>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Name
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
  },
  // ...other columns
];

// In component
const table = useReactTable({
  data,
  columns,
  getCoreRowModel: getCoreRowModel(),
  getSortedRowModel: getSortedRowModel(),
  onSortingChange: setSorting,
  state: { sorting },
});
```

### Pattern 3: tRPC Mutations with Optimistic Updates
**What:** Immediate UI feedback before server response
**When to use:** Create team, add/remove members, change roles
**Example:**
```typescript
// Source: Existing codebase pattern in alerts-section.tsx
const utils = api.useUtils();

const createTeam = api.teams.create.useMutation({
  onMutate: async (newTeam) => {
    await utils.teams.list.cancel();
    const previousTeams = utils.teams.list.getData();

    // Optimistically add to list
    utils.teams.list.setData(
      { organizationId },
      (old) => [...(old ?? []), { id: "temp", ...newTeam, memberCount: 1 }]
    );

    return { previousTeams };
  },
  onError: (err, newTeam, context) => {
    // Rollback on error
    utils.teams.list.setData({ organizationId }, context?.previousTeams);
    toast.error("Failed to create team");
  },
  onSuccess: () => {
    toast.success("Team created");
  },
  onSettled: () => {
    utils.teams.list.invalidate();
  },
});
```

### Pattern 4: Controlled Forms with Zod Validation on Blur
**What:** useState for form state, validate on blur, display errors below fields
**When to use:** Create team form, add member form
**Example:**
```typescript
// Source: Existing pattern in org-switcher.tsx
const [teamName, setTeamName] = useState("");
const [nameError, setNameError] = useState("");

const validateName = (value: string) => {
  const result = z.string().min(3).max(100).safeParse(value);
  if (!result.success) {
    setNameError(result.error.errors[0].message);
    return false;
  }
  setNameError("");
  return true;
};

<Input
  value={teamName}
  onChange={(e) => setTeamName(e.target.value)}
  onBlur={() => validateName(teamName)}
/>
{nameError && <p className="text-sm text-red-500">{nameError}</p>}
```

### Pattern 5: Responsive Sidebar with Mobile Drawer
**What:** Desktop sidebar collapses to icons with hover, mobile uses sheet overlay
**When to use:** Already implemented in sidebar.tsx, just use SidebarProvider
**Example:**
```typescript
// Source: src/components/ui/sidebar.tsx (already exists)
// Mobile: Sheet overlay at <768px
// Desktop: Fixed sidebar with collapsible="icon" prop
<Sidebar collapsible="icon">
  <SidebarHeader>
    <OrgSwitcher />
  </SidebarHeader>
  <SidebarContent>
    <SidebarMenu>
      {/* nav items */}
    </SidebarMenu>
  </SidebarContent>
</Sidebar>
```

**Mobile behavior:** useIsMobile hook (already in hooks/use-mobile.ts) detects <768px, automatically renders Sheet component with drawer overlay. Tap outside closes.

### Pattern 6: Active Navigation Highlighting
**What:** usePathname to compare current route with nav item href
**When to use:** Sidebar nav items, breadcrumbs
**Example:**
```typescript
// Source: src/components/app-sidebar.tsx
const pathname = usePathname();

<SidebarMenuButton
  asChild
  isActive={pathname === item.href}
>
  <Link href={item.href}>
    <item.icon />
    <span>{item.title}</span>
  </Link>
</SidebarMenuButton>
```

**Active styling:** isActive prop applies `data-[active=true]:bg-sidebar-accent` automatically from sidebar component variants.

### Pattern 7: Loading States with Skeleton
**What:** Show skeleton UI during query loading
**When to use:** Team list, team detail, member list
**Example:**
```typescript
// Source: Existing pattern in org-switcher.tsx
if (isPending) {
  return (
    <Table>
      <TableBody>
        {Array.from({ length: 3 }).map((_, i) => (
          <TableRow key={i}>
            <TableCell><Skeleton className="h-4 w-full" /></TableCell>
            <TableCell><Skeleton className="h-8 w-8 rounded-full" /></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
```

### Anti-Patterns to Avoid
- **Don't use anchor links (/#section):** User decisions require real routes. Current sidebar uses `/#alerts` - this needs to change to proper pages.
- **Don't use React Hook Form:** Codebase doesn't use it. Keep forms simple with useState + Zod.
- **Don't create custom table components:** Use TanStack React Table with shadcn/ui Table primitives.
- **Don't build custom mobile navigation:** Sidebar component already handles responsive drawer.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Sortable tables | Custom sort logic with useState | TanStack React Table | Handles sort state, multi-column, type-aware sorting, accessibility |
| Mobile navigation drawer | Custom overlay + animation | Sidebar component (installed) | Already has Sheet-based mobile drawer, keyboard shortcuts, state persistence |
| Avatar stacking (3+ members) | Custom overlap CSS | AvatarGroup pattern with map + negative margins | Handles overflow count badge, tooltips, z-index |
| Form validation | Custom validator functions | Zod schemas | Type-safe, reusable, already used in tRPC routers |
| Role badge dropdown | Custom select + badge | Select component + Badge | Handles keyboard nav, ARIA, consistent styling |
| Date formatting | new Date().toLocaleString() | date-fns/format | Already installed, handles timezones, consistent formats |
| Breadcrumb navigation | Custom Link list with separators | Breadcrumb component | Semantic HTML, ARIA, separator management |
| Toast notifications | alert() or custom toast | sonner (installed) | Already configured in layout, rich colors, positioning |

**Key insight:** The codebase already has mature patterns for 90% of this phase's needs. Don't rebuild what exists - extend existing patterns to new pages.

## Common Pitfalls

### Pitfall 1: Not Filtering Queries by organization_id
**What goes wrong:** User sees teams from all organizations, or queries fail authorization
**Why it happens:** Forgot to pass organizationId from useActiveOrganization to tRPC query
**How to avoid:** Always get organizationId from authClient.useActiveOrganization() and pass to enabled queries
**Warning signs:** Network tab shows queries without organizationId param, or empty results despite data existing

**Prevention pattern:**
```typescript
const { data: activeOrganization } = authClient.useActiveOrganization();
const organizationId = activeOrganization?.id ?? "";

const teamsQuery = api.teams.list.useQuery(
  { organizationId },
  { enabled: Boolean(organizationId) }
);
```

### Pitfall 2: Table Not Responsive on Mobile
**What goes wrong:** Table overflows viewport, horizontal scroll is terrible UX on phone
**Why it happens:** Too many columns for narrow screens, table width is fixed
**How to avoid:** Hide non-critical columns at mobile breakpoint, or use stacked card layout
**Warning signs:** Horizontal scroll at 375px width, columns squished unreadable

**Prevention pattern:**
```typescript
// Hide columns at mobile breakpoint
const columns: ColumnDef<Team>[] = [
  { accessorKey: "name" }, // Always visible
  {
    accessorKey: "createdAt",
    header: "Created",
    // Hide on mobile via Tailwind
    cell: ({ row }) => (
      <span className="hidden md:block">{format(row.original.createdAt)}</span>
    ),
  },
];
```

### Pitfall 3: Sidebar State Not Persisting
**What goes wrong:** User collapses sidebar, refreshes page, sidebar is expanded again
**Why it happens:** Sidebar state stored in component state, not cookie
**How to avoid:** Use SidebarProvider which handles cookie persistence automatically
**Warning signs:** Sidebar forgets collapsed state on refresh

**Prevention:** Already solved - sidebar.tsx uses SIDEBAR_COOKIE_NAME cookie with 7-day expiry.

### Pitfall 4: Avatar Overlap Z-Index Wrong
**What goes wrong:** Last avatar appears behind first avatar instead of on top
**Why it happens:** No z-index or wrong direction
**How to avoid:** Map with index, apply z-index in reverse order
**Warning signs:** Avatars stack left-to-right but appear in wrong layering order

**Prevention pattern:**
```typescript
{members.slice(0, 3).map((member, i) => (
  <Avatar
    key={member.id}
    className="-ml-2 border-2 border-background"
    style={{ zIndex: 3 - i }}
  >
    <AvatarImage src={member.userImage} />
    <AvatarFallback>{member.userName?.[0]}</AvatarFallback>
  </Avatar>
))}
{members.length > 3 && (
  <div className="-ml-2 flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs">
    +{members.length - 3}
  </div>
)}
```

### Pitfall 5: Form Submits on Enter with No Validation
**What goes wrong:** User presses Enter in text field, form submits with invalid data
**Why it happens:** Default form behavior, no onSubmit preventDefault validation
**How to avoid:** Handle form onSubmit, run validation, prevent default if invalid
**Warning signs:** Toast errors appearing before user finishes typing

**Prevention pattern:**
```typescript
const handleSubmit = (e: React.FormEvent) => {
  e.preventDefault();

  // Validate all fields
  const nameValid = validateName(teamName);
  if (!nameValid) return;

  // Submit mutation
  createTeam.mutate({ organizationId, name: teamName });
};

<form onSubmit={handleSubmit}>
  {/* inputs */}
  <Button type="submit" disabled={!teamName.trim() || isCreating}>
    {isCreating ? "Creating..." : "Create"}
  </Button>
</form>
```

### Pitfall 6: Stale Data After Mutation
**What goes wrong:** User creates team, it appears in list, they navigate away and back, it's gone
**Why it happens:** Optimistic update succeeded but server mutation failed, no invalidation
**How to avoid:** Always invalidate queries in onSettled, handle onError rollback
**Warning signs:** Data appears then disappears, toast says success but data missing

**Prevention:** Use onMutate for optimistic, onError for rollback, onSettled for invalidate (pattern shown above).

### Pitfall 7: Breadcrumbs Not Updating on Navigation
**What goes wrong:** Breadcrumb says "Team A" but user is viewing "Team B"
**Why it happens:** Breadcrumb component not reading from pathname or route params
**How to avoid:** Use usePathname and params to construct breadcrumb trail dynamically
**Warning signs:** Breadcrumb text doesn't match page content

**Prevention pattern:**
```typescript
const pathname = usePathname();
const params = useParams();
const teamId = params.teamId as string;

const { data: team } = api.teams.get.useQuery(
  { organizationId, teamId },
  { enabled: Boolean(teamId) }
);

// Construct breadcrumb trail
const breadcrumbs = [
  { label: "Dashboard", href: "/" },
  { label: "Teams", href: "/teams" },
  ...(team ? [{ label: team.name, href: `/teams/${teamId}` }] : []),
];
```

## Code Examples

Verified patterns from official sources and existing codebase:

### TanStack React Table with Sorting
```typescript
// Source: https://ui.shadcn.com/docs/components/data-table
"use client";

import { useState } from "react";
import {
  ColumnDef,
  SortingState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Team = {
  id: string;
  name: string;
  memberCount: number;
  createdAt: Date;
};

const columns: ColumnDef<Team>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Name
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
  },
  {
    accessorKey: "memberCount",
    header: "Members",
  },
];

export function TeamTable({ data }: { data: Team[] }) {
  const [sorting, setSorting] = useState<SortingState>([]);

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting,
    state: { sorting },
  });

  return (
    <Table>
      <TableHeader>
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow key={headerGroup.id}>
            {headerGroup.headers.map((header) => (
              <TableHead key={header.id}>
                {flexRender(header.column.columnDef.header, header.getContext())}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.id}>
            {row.getVisibleCells().map((cell) => (
              <TableCell key={cell.id}>
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
```

### Breadcrumb Navigation
```typescript
// Source: https://ui.shadcn.com/docs/components/breadcrumb
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

export function TeamBreadcrumbs({ teamName }: { teamName?: string }) {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="/">Dashboard</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href="/teams">Teams</BreadcrumbLink>
        </BreadcrumbItem>
        {teamName && (
          <>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{teamName}</BreadcrumbPage>
            </BreadcrumbItem>
          </>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
```

### Create Team Dialog with Form
```typescript
// Source: Existing pattern from org-switcher.tsx
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { api } from "@/trpc/react";

const teamNameSchema = z.string().min(3).max(100);

export function CreateTeamDialog({
  organizationId,
  open,
  onOpenChange,
}: {
  organizationId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");

  const utils = api.useUtils();
  const createTeam = api.teams.create.useMutation({
    onSuccess: () => {
      setName("");
      onOpenChange(false);
      utils.teams.list.invalidate();
      toast.success("Team created");
    },
    onError: () => {
      toast.error("Failed to create team");
    },
  });

  const validateName = (value: string) => {
    const result = teamNameSchema.safeParse(value);
    if (!result.success) {
      setNameError(result.error.errors[0].message);
      return false;
    }
    setNameError("");
    return true;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateName(name)) return;
    createTeam.mutate({ organizationId, name });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Team</DialogTitle>
          <DialogDescription>
            Add a new team to organize members.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => validateName(name)}
                placeholder="Engineering"
              />
              {nameError && (
                <p className="text-sm text-red-500">{nameError}</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!name.trim() || createTeam.isPending}
            >
              {createTeam.isPending ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

### Responsive Layout with Breadcrumbs and Actions
```typescript
// Source: Existing pattern from dashboard-content.tsx
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { AppSidebar } from "@/components/app-sidebar";

export function TeamsLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator className="mr-2 h-4" orientation="vertical" />
          <div className="flex flex-1 items-center justify-between">
            <div>
              {/* Breadcrumbs go here */}
            </div>
            <div>
              {/* Page-level actions go here */}
            </div>
          </div>
        </header>
        <main className="flex min-h-0 flex-1 flex-col gap-6 p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| React Hook Form for all forms | Controlled components + Zod | 2024-2025 | Simpler, no library needed for basic forms |
| Custom responsive tables | TanStack React Table | 2023+ | Headless, type-safe, accessible sorting/filtering |
| Vaul drawer library | Radix Dialog-based Sheet | shadcn/ui current | Consistent with Dialog API, better mobile UX |
| useFormState (Next.js) | useState + onSubmit | App Router current | Client-side validation before server action |
| CSS media queries for mobile nav | useIsMobile hook | React current | JavaScript-based responsive with SSR hydration |

**Deprecated/outdated:**
- React Hook Form: Not used in this codebase. Keep forms simple with controlled components.
- Anchor link navigation (/#section): User decisions require real routes. Need to replace current sidebar anchor links.
- Custom table sorting: Use TanStack React Table instead of manual sort state.

## Open Questions

1. **Should team list pagination be implemented in Phase 6?**
   - What we know: User decisions say "Table should feel scannable for 20+ teams without pagination initially"
   - What's unclear: At what team count should pagination be added?
   - Recommendation: Don't implement pagination in Phase 6. Add it later if performance degrades with 100+ teams.

2. **Should "last activity" timestamp come from team updates or member activity?**
   - What we know: Column requirement says "last activity", tRPC router has updatedAt on teams table
   - What's unclear: Does "last activity" mean team metadata updated, or any member action?
   - Recommendation: Use teams.updatedAt for now (shows last team name/description change). Can enhance later with audit log if needed.

3. **Should mobile use stacked cards instead of responsive table?**
   - What we know: User decisions say "table rows layout (not cards)" for desktop
   - What's unclear: Mobile breakpoint (375px) is very narrow for table
   - Recommendation: Start with responsive table hiding non-critical columns. Switch to cards if UX testing shows table is unusable.

## Sources

### Primary (HIGH confidence)
- shadcn/ui breadcrumb component: https://ui.shadcn.com/docs/components/breadcrumb
- shadcn/ui data table guide: https://ui.shadcn.com/docs/components/data-table
- Next.js 15 layouts and pages: https://nextjs.org/docs/app/getting-started/layouts-and-pages
- Existing codebase patterns: src/components/ui/sidebar.tsx, src/app/_components/dashboard-content.tsx, src/server/api/routers/teams.ts

### Secondary (MEDIUM confidence)
- TanStack React Table best practices: https://tanstack.com/table/latest
- Responsive table design: https://ninjatables.com/responsive-tables/
- shadcn/ui sheet vs drawer: https://medium.com/@enayetflweb/exploring-drawer-and-sheet-components-in-shadcn-ui-cf2332e91c40

### Tertiary (LOW confidence)
- Next.js 15 advanced patterns (2026): https://medium.com/@beenakumawat002/next-js-app-router-advanced-patterns-for-2026-server-actions-ppr-streaming-edge-first-b76b1b3dcac7 - marked for validation
- TanStack ecosystem guide: https://www.codewithseb.com/blog/tanstack-ecosystem-complete-guide-2026 - community article, verify with official docs

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All libraries already installed or official shadcn/ui recommendations
- Architecture: HIGH - Patterns verified in existing codebase files
- Pitfalls: MEDIUM - Based on common issues in docs and codebase patterns, not production experience

**Research date:** 2026-01-30
**Valid until:** 2026-02-28 (30 days - stable ecosystem)
