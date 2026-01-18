# Quick Reference

Fast lookup guide for frequently needed information.

---

## Commands

### Package Management

| Task | Command | Notes |
|------|---------|-------|
| Install dependencies | `pnpm install` | Always use pnpm, never npm/yarn |
| Add package | `pnpm add [package]` | |
| Add dev dependency | `pnpm add -D [package]` | |
| Update packages | `pnpm update` | |
| Run dev server | `pnpm dev` | Next.js dev on port 3000 |
| Build production | `pnpm build` | |
| Start production | `pnpm start` | After build |

### Shadcn UI Components

| Task | Command | Notes |
|------|---------|-------|
| Add component | `pnpx shadcn@latest add [name]` | Copies to src/components/ui/ |
| Add button | `pnpx shadcn@latest add button` | |
| Add dialog | `pnpx shadcn@latest add dialog` | |
| Add table | `pnpx shadcn@latest add table` | |
| List available | `pnpx shadcn@latest add` | Shows all components |

### Database (Drizzle)

| Task | Command | Notes |
|------|---------|-------|
| Generate migration | `pnpm db:generate` | Creates SQL from schema |
| Push to database | `pnpm db:push` | Apply changes to DB |
| Run Drizzle Studio | `pnpm db:studio` | Visual DB explorer |

### Testing (Playwright)

| Task | Command | Notes |
|------|---------|-------|
| Run all E2E tests | `pnpm test:e2e` | Requires Docker + dev server |
| Run with UI | `pnpm test:e2e:ui` | Interactive test UI |
| Run headed | `pnpm test:e2e:headed` | See browser during tests |
| Debug tests | `pnpm test:e2e:debug` | Step-through debugging |
| View report | `pnpm test:e2e:report` | HTML test report |
| Run Chromium only | `pnpm test:e2e:chromium` | Single browser |
| Run specific test file | `pnpm test:e2e alert-workflows` | Run only alert tests |

**New Test Files (2026-01-17):**
- `e2e/tests/alert-workflows.spec.ts` - Alert creation and management (6 tests)
- `e2e/tests/target-workflows.spec.ts` - Target CRUD operations (13 tests)  
- `e2e/tests/dashboard-integration.spec.ts` - Full dashboard workflows (9 tests)
- `e2e/tests/alert-sending.spec.ts` - Alert delivery workflows (7 tests)
- `e2e/tests/error-handling.spec.ts` - Edge cases and error states (12 tests)

**Deprecated Test Files:**
- `e2e/tests/auth.spec.ts` - Smoke tests only
- `e2e/tests/dashboard.spec.ts` - Smoke tests only  
- `e2e/tests/billing.spec.ts` - Smoke tests only

---

## File Locations

| What | Path |
|------|------|
| UI Components | `src/components/ui/` |
| App Components | `src/app/_components/` |
| Shared Components | `src/components/` |
| API Routes | `src/app/api/` |
| tRPC Routers | `src/server/api/routers/` |
| Database Schema | `src/server/db/schema/` |
| Auth Config | `src/server/better-auth/config.ts` |
| Global Styles | `src/styles/globals.css` |
| Tailwind Config | Uses globals.css CSS variables |
| Shadcn Config | `components.json` |
| Environment Types | `src/env.js` |
| Hooks | `src/hooks/` |
| E2E Tests | `e2e/tests/` |
| Test Setup | `e2e/setup/` |
| Test Utils | `e2e/utils/` |

---

## URLs & Resources

| Resource | URL | Purpose |
|----------|-----|---------|
| Tailwind CSS | https://tailwindcss.com/docs | Styling utilities |
| Shadcn UI | https://ui.shadcn.com | Component documentation |
| Radix UI | https://www.radix-ui.com | Component primitives |
| Lucide Icons | https://lucide.dev | Icon search |
| Next.js Docs | https://nextjs.org/docs | Framework reference |
| tRPC Docs | https://trpc.io/docs | API type safety |
| Drizzle ORM | https://orm.drizzle.team | Database ORM |
| Better Auth | https://better-auth.com | Authentication |
| Playwright Docs | https://playwright.dev | E2E testing |
| Testcontainers | https://testcontainers.com | Database testing |

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `pnpm install` fails | Delete `node_modules` and `pnpm-lock.yaml`, run again |
| Type errors after Shadcn add | Restart TypeScript server in IDE |
| Dark mode not working | Check theme provider in layout.tsx |
| CSS not updating | Clear `.next` folder, restart dev server |
| Database out of sync | Run `pnpm db:push` |
| Port 3000 already in use | Kill process: `lsof -ti:3000 \| xargs kill -9` |
| Tests fail: Docker not running | Start Docker Desktop app |
| Tests fail: Dev server not running | Run `pnpm dev` in separate terminal |
| Tests timeout | Check dev server logs, verify database connection |

---

## Common UI Patterns

### Card Component Spacing

**Default Padding:**
- Card wrapper: `py-4` (vertical), `gap-4` (between sections)
- CardHeader/Content/Footer: `px-4` (horizontal)
- Borders: `pb-4` / `pt-4` when present

**Note:** Reduced from default `p-6` to `p-4` for better UI density. See LEARNINGS.md for rationale.

---

### Stat Card

```tsx
<Card>
  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
    <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
    <DollarSign className="h-4 w-4 text-muted-foreground" />
  </CardHeader>
  <CardContent>
    <div className="text-2xl font-bold">$45,231.89</div>
    <p className="text-xs text-muted-foreground">+20.1% from last month</p>
  </CardContent>
</Card>
```

### Data Table with Card

```tsx
<Card>
  <CardHeader>
    <CardTitle>Recent Alerts</CardTitle>
  </CardHeader>
  <CardContent>
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((item) => (
          <TableRow key={item.id}>
            <TableCell>{item.name}</TableCell>
            <TableCell>{item.status}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </CardContent>
</Card>
```

### Form Section

```tsx
<Card>
  <CardHeader>
    <CardTitle>Settings</CardTitle>
    <CardDescription>Update your preferences</CardDescription>
  </CardHeader>
  <CardContent className="space-y-4">
    <div className="space-y-2">
      <Label htmlFor="name">Name</Label>
      <Input id="name" placeholder="Enter name" />
    </div>
  </CardContent>
  <CardFooter>
    <Button>Save Changes</Button>
  </CardFooter>
</Card>
```

### Responsive Grid

```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
  <Card>...</Card>
  <Card>...</Card>
  <Card>...</Card>
</div>
```

### Mobile Check Hook

```tsx
import { useMobile } from "@/hooks/use-mobile";

const isMobile = useMobile();

return isMobile ? <MobileNav /> : <DesktopNav />;
```

---

## Semantic Color Tokens

Always use these instead of hardcoded colors:

| Token | Usage |
|-------|-------|
| `bg-background` | Page background |
| `bg-foreground` | Primary text |
| `bg-card` | Card backgrounds |
| `bg-primary` | Primary actions |
| `bg-secondary` | Secondary actions |
| `bg-muted` | Subtle backgrounds |
| `bg-accent` | Highlights |
| `bg-destructive` | Error/delete |
| `border-border` | Borders |
| `text-foreground` | Primary text |
| `text-muted-foreground` | Secondary text |

---

## Icon Sizing

| Size | Class | Pixels | Usage |
|------|-------|--------|-------|
| Small | `h-4 w-4` | 16px | Inline with text |
| Default | `h-5 w-5` | 20px | Navigation, standard icons |
| Large | `h-6 w-6` | 24px | Headers |
| XL | `h-8 w-8` | 32px | Feature icons |

---

## Responsive Breakpoints

| Name | Min Width | Prefix | Usage |
|------|-----------|--------|-------|
| Mobile | < 640px | (none) | Default |
| Small | 640px | `sm:` | Large phones |
| Medium | 768px | `md:` | Tablets |
| Large | 1024px | `lg:` | Laptops |
| XL | 1280px | `xl:` | Desktops |
| 2XL | 1536px | `2xl:` | Large desktops |

---

## Environment Variables

Key env vars (defined in `.env`):

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | MySQL connection string |
| `BETTER_AUTH_SECRET` | Auth secret key |
| `BETTER_AUTH_URL` | Auth callback URL |
| `NEXT_PUBLIC_APP_URL` | Public app URL |

---

## Git Workflow

| Task | Command |
|------|---------|
| Check status | `git status` |
| Create branch | `git checkout -b feature/name` |
| Stage all | `git add .` |
| Commit | `git commit -m "message"` |
| Push | `git push origin branch-name` |

---

## Notes

**Last Updated:** 2026-01-17

**Maintenance Rule:** If you look something up twice, add it here. If an entry hasn't been used in 3 months, remove it.
