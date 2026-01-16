# UI Framework & Design Language

**Status:** 🟢 Up-to-date  
**Last Updated:** 2026-01-16  
**Related:** [MASTER_INDEX.md](./MASTER_INDEX.md) | [DECISIONS_LOG.md](./DECISIONS_LOG.md) | [QUICK_REFERENCE.md](./QUICK_REFERENCE.md)

---

## Overview

This document defines the UI framework, design system, and visual language for the NEAR IRM application. Follow these guidelines to ensure consistency, maintainability, and a cohesive user experience across the application.

---

## 1. Tech Stack

### Core Technologies

- **Framework**: Next.js 16 (App Router, React Server Components)
- **Styling**: Tailwind CSS v4 with CSS Variables
- **Component Library**: Shadcn UI (New York style)
- **Icons**: Lucide React
- **Animations**: `tw-animate-css`
- **Font**: Poppins (primary typeface)
- **Theme Management**: `next-themes` for dark mode

### Key Dependencies

```json
{
  "@radix-ui/react-*": "Headless UI primitives",
  "class-variance-authority": "Component variant management",
  "tailwind-merge": "Conditional Tailwind class merging",
  "clsx": "Utility for constructing className strings"
}
```

### Shadcn UI Configuration

Located in `components.json`:

- **Style**: New York
- **Base Color**: Neutral
- **CSS Variables**: Enabled
- **Border Radius**: 0.5rem (8px)
- **RSC**: Enabled (React Server Components)

---

## 2. Design Language & Principles

### Visual Style

- **Theme**: Neutral/Slate palette with subtle, professional tones
- **Border Radius**: Consistent 0.5rem across all components
- **Shadows**: Minimal, used sparingly for elevation
- **Typography**: Clean, readable, with clear hierarchy

### Core Principles

#### Minimize Depth & Layering

**CRITICAL RULE: Avoid excessive nesting and visual depth.**

- **No card-in-card patterns**: Do not place `Card` components inside other `Card` components
- **Prefer flat hierarchies**: Use spacing, separators, and background colors for grouping
- **Maximum nesting depth**: 1 level of visual containment
- **Alternative grouping methods**:
  - Use `<Separator />` for logical divisions
  - Apply subtle background color differences (`bg-muted`)
  - Leverage whitespace and padding for grouping
  - Use border-left or border-top accents instead of full containers

**Example - BAD (Too much nesting):**

```tsx
<Card>
  <CardHeader>Dashboard</CardHeader>
  <CardContent>
    <Card> {/* AVOID THIS */}
      <CardContent>
        <Card> {/* NEVER DO THIS */}
          ...
        </Card>
      </CardContent>
    </Card>
  </CardContent>
</Card>
```

**Example - GOOD (Flat hierarchy):**

```tsx
<Card>
  <CardHeader>Dashboard</CardHeader>
  <CardContent className="space-y-4">
    <div className="rounded-lg bg-muted p-4">
      <h3>Section 1</h3>
      <p>Content...</p>
    </div>
    <Separator />
    <div className="rounded-lg bg-muted p-4">
      <h3>Section 2</h3>
      <p>Content...</p>
    </div>
  </CardContent>
</Card>
```

#### Accessibility First

- Maintain WCAG 2.1 AA contrast ratios minimum
- Ensure all interactive elements are keyboard accessible
- Use semantic HTML elements
- Provide appropriate ARIA labels where needed
- Test with screen readers

#### Dark Mode Native

- Design for dark mode from the start, not as an afterthought
- Use CSS variables that automatically adapt to theme
- Test all components in both light and dark modes
- Avoid hardcoded color values

---

## 3. Theming & Design Tokens

### Color System

All colors are defined as HSL CSS variables in `src/styles/globals.css`, enabling seamless theme switching.

#### Semantic Color Tokens

| Token | Purpose | Light Mode | Dark Mode |
|-------|---------|------------|-----------|
| `background` | Page background | `0 0% 100%` | `240 10% 3.9%` |
| `foreground` | Primary text | `240 10% 3.9%` | `0 0% 98%` |
| `card` | Card backgrounds | `0 0% 100%` | `240 10% 3.9%` |
| `card-foreground` | Card text | `240 10% 3.9%` | `0 0% 98%` |
| `primary` | Primary actions | `240 5.9% 10%` | `0 0% 98%` |
| `primary-foreground` | Text on primary | `0 0% 98%` | `240 5.9% 10%` |
| `secondary` | Secondary actions | `240 4.8% 95.9%` | `240 3.7% 15.9%` |
| `muted` | Subtle backgrounds | `240 4.8% 95.9%` | `240 3.7% 15.9%` |
| `muted-foreground` | Muted text | `240 3.8% 46.1%` | `240 5% 64.9%` |
| `accent` | Highlights | `240 4.8% 95.9%` | `240 3.7% 15.9%` |
| `destructive` | Error/delete actions | `0 84.2% 60.2%` | `0 62.8% 30.6%` |
| `border` | Borders | `240 5.9% 90%` | `240 3.7% 15.9%` |
| `input` | Input borders | `240 5.9% 90%` | `240 3.7% 15.9%` |
| `ring` | Focus rings | `240 5.9% 10%` | `240 4.9% 83.9%` |

#### Sidebar-Specific Tokens

| Token | Purpose |
|-------|---------|
| `sidebar` | Sidebar background |
| `sidebar-foreground` | Sidebar text |
| `sidebar-primary` | Active/selected items |
| `sidebar-accent` | Hover states |
| `sidebar-border` | Sidebar borders |
| `sidebar-ring` | Focus rings |

### Using Color Tokens

Always use semantic tokens, never hardcode colors:

```tsx
// ✅ GOOD - Uses semantic tokens
<div className="bg-background text-foreground border-border">

// ❌ BAD - Hardcoded colors
<div className="bg-white text-gray-900 border-gray-200">
```

### Border Radius

The global border radius is defined as `--radius: 0.5rem` (8px).

Tailwind utility classes:
- `rounded-sm`: Small radius
- `rounded`: Default radius (uses `--radius`)
- `rounded-md`: Medium radius
- `rounded-lg`: Large radius

---

## 4. Spacing & Responsiveness

### Viewport Breakpoints

Tailwind CSS default breakpoints (do not customize without strong justification):

| Breakpoint | Min Width | Usage |
|------------|-----------|-------|
| `sm` | 640px | Small tablets, large phones (landscape) |
| `md` | 768px | Tablets |
| `lg` | 1024px | Small laptops |
| `xl` | 1280px | Desktops |
| `2xl` | 1536px | Large desktops |

### Spacing Scale

Use Tailwind's default spacing scale based on 0.25rem (4px) increments:

| Class | Value | Usage |
|-------|-------|-------|
| `space-1` | 0.25rem (4px) | Tight spacing |
| `space-2` | 0.5rem (8px) | Compact elements |
| `space-3` | 0.75rem (12px) | Small gaps |
| `space-4` | 1rem (16px) | **Default spacing** |
| `space-6` | 1.5rem (24px) | Medium spacing |
| `space-8` | 2rem (32px) | Large spacing |
| `space-12` | 3rem (48px) | Section spacing |
| `space-16` | 4rem (64px) | Page sections |

#### Spacing Guidelines by Context

**Component Internal Spacing:**
- Minimum: `p-2` or `p-3`
- Default: `p-4` or `p-6`
- Maximum: `p-8`

**Layout Spacing:**
- Between sections: `space-y-8` to `space-y-12`
- Between components: `space-y-4` to `space-y-6`
- Page margins: `px-4` (mobile), `px-6` (tablet), `px-8` (desktop)

### Responsive Behavior

#### Mobile (<640px)

**Layout:**
- Single column, stacked layouts
- Full-width components (`w-full`)
- Sidebar hidden by default (use Sheet/Drawer)
- Bottom navigation when appropriate

**Spacing:**
- Reduced padding: `p-4` (16px)
- Tighter gaps: `space-y-4`
- Page margins: `px-4`

**Typography:**
- Smaller heading sizes
- Comfortable line-height for reading

**Interactive Elements:**
- Minimum touch target: 44x44px
- Full-width buttons preferred
- Stack button groups vertically

**Example:**

```tsx
<div className="p-4 space-y-4 md:p-6 md:space-y-6">
  <Button className="w-full md:w-auto">Action</Button>
</div>
```

#### Tablet (640px - 1024px)

**Layout:**
- 2-column grids where appropriate
- Sidebar visible but collapsible or compact mode
- Adaptive navigation (can use hamburger or visible nav)

**Spacing:**
- Moderate padding: `p-6` (24px)
- Standard gaps: `space-y-6`
- Page margins: `px-6`

**Grid Patterns:**

```tsx
<div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
  {/* Content */}
</div>
```

#### Desktop (>1024px)

**Layout:**
- Multi-column grids (2-4 columns)
- Persistent visible sidebar
- Horizontal navigation
- Max-width containers for readability (`max-w-7xl`)

**Spacing:**
- Generous padding: `p-8` (32px)
- Comfortable gaps: `space-y-8`
- Page margins: `px-8`

**Content Width:**
- Use max-width containers: `max-w-screen-2xl mx-auto`
- Reading content: `max-w-prose` or `max-w-4xl`

**Example:**

```tsx
<div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-7xl">
  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
    {/* Content */}
  </div>
</div>
```

### Responsive Patterns

**Show/Hide Based on Viewport:**

```tsx
// Hide on mobile, show on desktop
<div className="hidden lg:block">Desktop only</div>

// Show on mobile, hide on desktop
<div className="block lg:hidden">Mobile only</div>
```

**Conditional Component Rendering:**

```tsx
// Use the mobile hook
import { useMobile } from "@/hooks/use-mobile";

const isMobile = useMobile();
return isMobile ? <MobileNav /> : <DesktopNav />;
```

---

## 5. Component Guidelines

### Using Shadcn UI Components

Shadcn UI components live in `src/components/ui/` and are copy-paste components (not npm packages).

#### Adding New Components

```bash
# Use the Shadcn CLI (via pnpx)
pnpx shadcn@latest add [component-name]

# Example:
pnpx shadcn@latest add dialog
pnpx shadcn@latest add dropdown-menu
```

This will:
1. Copy the component to `src/components/ui/`
2. Install required Radix UI dependencies
3. Apply your theme configuration

#### Modifying Shadcn Components

- Edit files in `src/components/ui/` directly
- Maintain the component API for consistency
- Document any breaking changes
- Consider creating a custom variant instead of modifying the base

#### When to Create Custom Components

Create custom components when:
1. Combining multiple Shadcn components into a reusable pattern
2. Adding domain-specific logic
3. Creating complex interactions

Custom components should live in `src/components/` (not in `ui/`).

### Card Component Rules

**CRITICAL: Avoid card nesting.**

#### Card Spacing

**As of 2026-01-16**, Card components use compact padding for better UI density:

- **Card wrapper**: `py-4` (vertical), `gap-4` (between sections)
- **CardHeader/Content/Footer**: `px-4` (horizontal)
- **With borders**: `pb-4` / `pt-4` when border present

This was reduced from the default `p-6` to improve information density and provide a more modern, compact appearance.

#### Allowed Card Usage

```tsx
// ✅ Single card with sections
<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
  </CardHeader>
  <CardContent className="space-y-4">
    <div className="p-4 rounded-lg bg-muted">
      <p>Section 1</p>
    </div>
    <Separator />
    <div className="p-4 rounded-lg bg-muted">
      <p>Section 2</p>
    </div>
  </CardContent>
</Card>

// ✅ Multiple cards in a grid (sibling cards)
<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
  <Card>...</Card>
  <Card>...</Card>
  <Card>...</Card>
</div>
```

#### Prohibited Card Usage

```tsx
// ❌ NEVER: Card inside another card
<Card>
  <CardContent>
    <Card> {/* DON'T DO THIS */}
      ...
    </Card>
  </CardContent>
</Card>
```

#### Alternatives to Card Nesting

**Use Background Colors:**

```tsx
<Card>
  <CardContent className="space-y-4">
    <div className="p-4 rounded-lg bg-muted/50">
      Grouped content without a card
    </div>
  </CardContent>
</Card>
```

**Use Borders:**

```tsx
<Card>
  <CardContent className="space-y-4">
    <div className="p-4 rounded border border-border">
      Grouped content with subtle border
    </div>
  </CardContent>
</Card>
```

**Use Accent Borders:**

```tsx
<Card>
  <CardContent className="space-y-4">
    <div className="pl-4 border-l-2 border-primary">
      Grouped content with accent border
    </div>
  </CardContent>
</Card>
```

### Button Variants

Use semantic button variants:

- `default`: Primary actions
- `secondary`: Secondary actions
- `destructive`: Delete/remove actions
- `outline`: Tertiary actions
- `ghost`: Minimal actions (icon buttons, menu items)
- `link`: Text links styled as buttons

```tsx
<Button variant="default">Primary</Button>
<Button variant="secondary">Secondary</Button>
<Button variant="destructive">Delete</Button>
<Button variant="outline">Cancel</Button>
<Button variant="ghost" size="icon"><Icon /></Button>
```

### Form Components

- Always use `<Label>` with form inputs
- Associate labels with inputs using `htmlFor`
- Use `Input`, `Textarea`, `Select` from Shadcn UI
- Show validation errors below inputs
- Use `disabled` state appropriately

```tsx
<div className="space-y-2">
  <Label htmlFor="email">Email</Label>
  <Input 
    id="email" 
    type="email" 
    placeholder="you@example.com"
  />
  <p className="text-sm text-muted-foreground">
    We'll never share your email.
  </p>
</div>
```

---

## 6. Layout & Structure

### Application Shell

The app uses a sidebar layout pattern:

- **Sidebar**: `src/components/app-sidebar.tsx` - Persistent navigation
- **Main Content**: Page-specific content in `src/app/`
- **Header**: Organization switcher, user menu
- **Responsive**: Sidebar converts to sheet/drawer on mobile

### Page Structure Template

```tsx
export default function Page() {
  return (
    <div className="flex min-h-screen">
      {/* Sidebar (handled by layout) */}
      
      <main className="flex-1 p-6 lg:p-8">
        <div className="mx-auto max-w-7xl space-y-6">
          {/* Page Header */}
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Page Title
            </h1>
            <p className="text-muted-foreground">
              Page description
            </p>
          </div>
          
          {/* Page Content */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {/* Cards, sections, etc. */}
          </div>
        </div>
      </main>
    </div>
  );
}
```

### Grid Layouts

Use CSS Grid for complex layouts:

```tsx
// Responsive card grid
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
  <Card>...</Card>
  <Card>...</Card>
  <Card>...</Card>
</div>

// Dashboard stats
<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
  <StatCard />
  <StatCard />
  <StatCard />
  <StatCard />
</div>

// Sidebar layout
<div className="grid lg:grid-cols-[250px_1fr] gap-6">
  <aside>Filters</aside>
  <main>Content</main>
</div>
```

### Container Widths

- **Full width**: No max-width, use for dashboards
- **Content width**: `max-w-7xl` (1280px) for most pages
- **Reading width**: `max-w-4xl` or `max-w-prose` for text-heavy content
- **Narrow width**: `max-w-2xl` for forms, settings

Always center containers:

```tsx
<div className="mx-auto max-w-7xl px-4 md:px-6 lg:px-8">
  {/* Content */}
</div>
```

---

## 7. Typography

### Font Family

**Primary Font**: Poppins

- Modern, geometric sans-serif
- Excellent readability at all sizes
- Comprehensive character set
- Imported via Next.js `next/font/google`

### Font Configuration

In `src/app/layout.tsx`:

```tsx
import { Poppins } from "next/font/google";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
});
```

In `src/styles/globals.css`:

```css
@theme {
  --font-sans: var(--font-poppins), ui-sans-serif, system-ui, sans-serif;
}
```

### Type Scale

Use Tailwind's typography utilities:

| Class | Size | Usage |
|-------|------|-------|
| `text-xs` | 0.75rem (12px) | Captions, labels |
| `text-sm` | 0.875rem (14px) | Small body text, secondary text |
| `text-base` | 1rem (16px) | **Default body text** |
| `text-lg` | 1.125rem (18px) | Large body text, subheadings |
| `text-xl` | 1.25rem (20px) | Card titles |
| `text-2xl` | 1.5rem (24px) | Section headings |
| `text-3xl` | 1.875rem (30px) | Page titles |
| `text-4xl` | 2.25rem (36px) | Hero headings |

### Font Weights

- `font-normal` (400): Body text
- `font-medium` (500): Emphasized text
- `font-semibold` (600): Subheadings, labels
- `font-bold` (700): Headings

### Text Hierarchy

```tsx
// Page Title
<h1 className="text-3xl font-bold tracking-tight">

// Section Heading
<h2 className="text-2xl font-semibold">

// Card Title
<h3 className="text-xl font-semibold">

// Body Text
<p className="text-base text-foreground">

// Muted/Secondary Text
<p className="text-sm text-muted-foreground">

// Caption/Label
<span className="text-xs text-muted-foreground">
```

### Line Height

- `leading-none`: 1 - Tight headings
- `leading-tight`: 1.25 - Headings
- `leading-normal`: 1.5 - **Default body text**
- `leading-relaxed`: 1.625 - Comfortable reading
- `leading-loose`: 2 - Spacious content

---

## 8. Icons

### Icon Library

**Lucide React**: Modern, consistent icon set

```bash
pnpm add lucide-react
```

### Usage

```tsx
import { Home, Settings, User, ChevronRight } from "lucide-react";

// Default size (24x24)
<Home />

// Custom size
<Settings className="h-4 w-4" />

// With color
<User className="h-5 w-5 text-muted-foreground" />

// In button
<Button variant="ghost" size="icon">
  <ChevronRight className="h-4 w-4" />
</Button>
```

### Icon Sizing

- **Small**: `h-4 w-4` (16px) - Inline with text, small buttons
- **Default**: `h-5 w-5` (20px) - Navigation, standard icons
- **Large**: `h-6 w-6` (24px) - Prominent icons, headers
- **XL**: `h-8 w-8` (32px) - Feature icons, empty states

### Icon Guidelines

- Use icons consistently across similar actions
- Always provide accessible labels for icon-only buttons
- Match icon color to surrounding text
- Avoid mixing icon styles (stick to Lucide)

---

## 9. Animation & Transitions

### Built-in Transitions

Tailwind provides transition utilities:

```tsx
// Smooth color transitions
<button className="transition-colors hover:bg-accent">

// All properties
<div className="transition-all duration-300">

// Transform transitions
<div className="transition-transform hover:scale-105">
```

### Animation Classes (tw-animate-css)

Pre-built animations available:

```tsx
// Fade in
<div className="animate-fade-in">

// Slide in
<div className="animate-slide-in-bottom">

// Bounce
<div className="animate-bounce">
```

### Performance Guidelines

- Prefer `transform` and `opacity` animations (GPU-accelerated)
- Avoid animating `width`, `height`, or `margin`
- Use `will-change` sparingly
- Keep animations under 300ms for perceived performance

---

## 10. Best Practices Summary

### DO ✅

- Use semantic color tokens (`bg-background`, `text-foreground`)
- Keep layouts flat - avoid nested cards
- Design mobile-first, enhance for larger screens
- Use Tailwind utility classes
- Maintain consistent spacing scales
- Test in both light and dark modes
- Use Poppins font consistently
- Leverage Shadcn UI components
- Follow accessibility guidelines

### DON'T ❌

- Hardcode colors (`bg-white`, `text-gray-900`)
- Nest cards inside cards
- Use custom CSS unless absolutely necessary
- Mix font families
- Create custom spacing values without justification
- Ignore dark mode
- Use non-Lucide icons
- Modify Shadcn components without understanding their API

---

## 11. Quick Reference

### Common Patterns

**Stat Card:**

```tsx
<Card>
  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
    <CardTitle className="text-sm font-medium">
      Total Revenue
    </CardTitle>
    <DollarSign className="h-4 w-4 text-muted-foreground" />
  </CardHeader>
  <CardContent>
    <div className="text-2xl font-bold">$45,231.89</div>
    <p className="text-xs text-muted-foreground">
      +20.1% from last month
    </p>
  </CardContent>
</Card>
```

**Data Table:**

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
        {/* Rows */}
      </TableBody>
    </Table>
  </CardContent>
</Card>
```

**Form Section:**

```tsx
<Card>
  <CardHeader>
    <CardTitle>Profile Settings</CardTitle>
    <CardDescription>
      Update your account information
    </CardDescription>
  </CardHeader>
  <CardContent className="space-y-4">
    <div className="space-y-2">
      <Label htmlFor="name">Name</Label>
      <Input id="name" />
    </div>
  </CardContent>
  <CardFooter>
    <Button>Save Changes</Button>
  </CardFooter>
</Card>
```

---

## 12. Resources

### Documentation

- [Tailwind CSS](https://tailwindcss.com/docs)
- [Shadcn UI](https://ui.shadcn.com)
- [Radix UI](https://www.radix-ui.com)
- [Lucide Icons](https://lucide.dev)
- [Next.js](https://nextjs.org/docs)

### Tools

- [Tailwind CSS IntelliSense](https://marketplace.visualstudio.com/items?itemName=bradlc.vscode-tailwindcss) - VSCode extension
- [Realtime Colors](https://realtimecolors.com) - Color palette visualization

---

## Changelog

### 2026-01-16

- Reduced Card component padding from `p-6` to `p-4` for improved UI density
- Updated spacing guidelines to reflect compact card layout
- Documented card spacing standards in Card Component Rules section

### 2026-01-15

- Initial UI framework documentation
- Defined spacing and responsiveness guidelines
- Established card nesting rules (minimal depth)
- Specified Poppins as primary font
- Documented Tailwind v4 + Shadcn UI setup
