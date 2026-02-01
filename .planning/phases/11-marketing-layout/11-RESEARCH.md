# Phase 11: Marketing Layout - Research

**Researched:** 2026-02-01
**Domain:** Next.js App Router layouts, responsive web design, scroll-triggered animations, mobile navigation
**Confidence:** HIGH

## Summary

Phase 11 requires building a consistent header, footer, and responsive layout shell for marketing pages using Next.js App Router's route groups. The project already has a `(public)` route group established in Phase 10, making this phase focused on adding layout-specific UI components.

The standard approach is to create a nested `layout.tsx` inside the `(public)` route group that includes:
- A fixed header with scroll-triggered transformation (full-width → floating pill)
- A mobile-responsive navigation drawer using existing Radix UI Sheet component
- A multi-column footer with organized link sections
- Dark mode styling with purple accents following Linear-inspired design patterns

The project already uses Tailwind CSS 4, shadcn/ui components (including Sheet for mobile navigation), Poppins font via next/font, and has dark mode as the default theme. This reduces the implementation surface to creating the layout components themselves.

**Primary recommendation:** Use Next.js nested layouts with client components for scroll-triggered header behavior, leverage the existing Sheet component for mobile navigation, and implement responsive design with Tailwind's mobile-first breakpoint system.

## Standard Stack

The established libraries/tools for this domain:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js App Router | 16.1.3 | Layout system with route groups | Official Next.js routing solution, supports nested layouts natively |
| Tailwind CSS | 4.1.18 | Responsive styling and dark mode | Mobile-first utility framework, built-in dark mode support |
| Radix UI Dialog/Sheet | ^1.1.15 | Accessible mobile navigation drawer | Battle-tested focus management, keyboard accessibility built-in |
| next/font | Built-in | Font optimization | Zero layout shift, automatic self-hosting, build-time optimization |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Lucide React | ^0.562.0 | Icons (hamburger menu, close, social) | Already in project, consistent icon system |
| clsx/tailwind-merge | ^2.1.1/^3.4.0 | Conditional className merging | Already in project via shadcn/ui |
| class-variance-authority | ^0.7.1 | Component variants | Already in project for Button component |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Client-side scroll listener | CSS scroll-timeline | CSS scroll-triggered animations are experimental (Chrome 145+), React solution more cross-browser compatible |
| Radix Sheet | Framer Motion drawer | Motion adds 45kb bundle size, Radix already in project and provides accessibility |
| Tailwind CSS | Inline CSS modules | Tailwind already configured, provides design consistency and mobile-first patterns |

**Installation:**
```bash
# No new packages required - all dependencies already in project
# Verify existing dependencies:
pnpm list @radix-ui/react-dialog lucide-react next tailwindcss
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── app/
│   ├── (public)/               # Route group for marketing pages
│   │   ├── layout.tsx          # PUBLIC LAYOUT (marketing shell)
│   │   └── page.tsx            # Home page
│   └── layout.tsx              # Root layout (global providers)
├── components/
│   ├── marketing/              # NEW: Marketing-specific components
│   │   ├── header.tsx          # Marketing header (client component)
│   │   ├── footer.tsx          # Marketing footer (can be server)
│   │   └── mobile-nav.tsx      # Mobile navigation drawer
│   └── ui/                     # Existing shadcn/ui components
└── styles/
    └── globals.css             # Theme variables (already configured)
```

### Pattern 1: Nested Layout Composition
**What:** Next.js App Router automatically nests layouts based on folder hierarchy
**When to use:** Always for route group layouts
**Example:**
```typescript
// src/app/(public)/layout.tsx
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <MarketingHeader />
      <main className="min-h-screen">{children}</main>
      <MarketingFooter />
    </>
  );
}
```

**Composition flow:** Root layout (html/body, providers) → Public layout (header/footer) → Page content

**Why this works:**
- Root layout already exists with dark mode class on `<html>`
- Public layout adds marketing-specific chrome
- Layout components don't re-render on route changes within the group
- Preserves React state in header/footer during navigation

### Pattern 2: Client Component Scroll Listener
**What:** Use `useEffect` to attach scroll listeners without SSR hydration mismatches
**When to use:** For scroll-triggered header animations
**Example:**
```typescript
// src/components/marketing/header.tsx
"use client";

import { useEffect, useState } from "react";

export function MarketingHeader() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed top-0 z-50 w-full transition-all duration-300",
        isScrolled
          ? "mx-4 mt-4 max-w-[calc(100%-2rem)] rounded-full bg-background/80 backdrop-blur-lg"
          : "bg-background"
      )}
    >
      {/* Header content */}
    </header>
  );
}
```

**Key points:**
- `"use client"` directive required for hooks
- `useEffect` runs only on client, preventing hydration mismatch
- `{ passive: true }` improves scroll performance
- Cleanup function prevents memory leaks
- Initial `useState(false)` matches SSR state (no scroll on first render)

### Pattern 3: Mobile Navigation with Sheet
**What:** Use existing Radix Sheet component for accessible mobile drawer
**When to use:** Mobile navigation (< 768px breakpoint)
**Example:**
```typescript
// src/components/marketing/mobile-nav.tsx
"use client";

import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export function MobileNav() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden">
          <Menu className="size-6" />
          <span className="sr-only">Toggle menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[300px]">
        <SheetHeader>
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        {/* Navigation links */}
      </SheetContent>
    </Sheet>
  );
}
```

**Why this works:**
- Radix Sheet handles focus trapping automatically
- Escape key closes drawer (WCAG 2.1.2 compliant)
- `side="left"` matches design requirement
- Sheet animation built-in (300ms slide-in from left)
- `md:hidden` on trigger hides hamburger on desktop

### Pattern 4: Responsive Footer Grid
**What:** Multi-column footer that stacks on mobile using Tailwind grid
**When to use:** Footer with multiple link sections
**Example:**
```typescript
// src/components/marketing/footer.tsx
export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="container px-4 py-12">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div>
            <h3 className="mb-4 font-semibold">Product</h3>
            {/* Links */}
          </div>
          <div>
            <h3 className="mb-4 font-semibold">Company</h3>
            {/* Links */}
          </div>
          <div>
            <h3 className="mb-4 font-semibold">Resources</h3>
            {/* Links */}
          </div>
          <div>
            <h3 className="mb-4 font-semibold">Legal</h3>
            {/* Links */}
          </div>
        </div>
        <div className="mt-8 border-t border-border pt-8">
          {/* Logo + copyright + legal links */}
        </div>
      </div>
    </footer>
  );
}
```

**Responsive behavior:**
- Mobile (< 768px): 2 columns
- Desktop (≥ 768px): 4 columns
- `gap-8` provides consistent spacing
- Bottom row full-width with `border-t` separator

### Anti-Patterns to Avoid

- **Don't use JavaScript media queries for layout:** Causes CLS (Cumulative Layout Shift) when JS loads after HTML. Use CSS classes like `md:hidden` instead.
- **Don't forget cleanup on scroll listeners:** Missing `removeEventListener` in useEffect cleanup causes memory leaks.
- **Don't use `suppressHydrationWarning` to hide scroll state mismatches:** Fix root cause by initializing state to match SSR (no scroll state).
- **Don't animate height on fixed headers without reserving space:** Causes layout shift. Use `position: fixed` from start and transform appearance instead.

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Accessible modal/drawer | Custom overlay with focus logic | Radix UI Dialog/Sheet | Focus trap, escape key, aria attributes, screen reader announcements all built-in and tested |
| Scroll position tracking | Custom scroll listener with throttling/debouncing | Direct `addEventListener` with `passive: true` flag | Browser-optimized passive listeners perform better than userland throttle/debounce for simple position checks |
| Responsive breakpoints | JavaScript window.matchMedia listeners | Tailwind responsive classes (`md:`, `lg:`) | Prevents hydration mismatches, no CLS, works without JavaScript |
| Font loading optimization | Custom font-face with preload | next/font | Automatic subsetting, zero layout shift, build-time optimization, self-hosting |
| Glassmorphism effect | Custom backdrop blur with vendor prefixes | Tailwind `backdrop-blur-lg` class | Handles browser prefixes, consistent with design system |

**Key insight:** Accessibility is the primary reason to avoid custom implementations. Focus management, keyboard navigation, and screen reader support are complex and error-prone. Radix UI primitives solve these problems with battle-tested solutions used by Linear, Vercel, and other production apps.

## Common Pitfalls

### Pitfall 1: Cumulative Layout Shift (CLS) from Fixed Headers
**What goes wrong:** Fixed header changes height after initial render, causing content to jump
**Why it happens:** Header starts at one height, then JavaScript measures content or changes state, triggering height change
**How to avoid:**
- Use `position: fixed` from initial render
- Keep header height constant (don't animate height, animate transform/opacity instead)
- For floating pill effect, use `margin` and `max-width` transforms instead of changing position
- Reserve space with padding-top on main content if header affects layout

**Warning signs:**
- Content "jumps" when scrolling for first time
- Google Lighthouse reports CLS > 0.1
- Header flickers or resizes on page load

### Pitfall 2: Hydration Mismatch from Scroll State
**What goes wrong:** `Error: Text content did not match. Server: "X" Client: "Y"`
**Why it happens:** Initial `useState` value doesn't match server render
**How to avoid:**
```typescript
// WRONG - assumes no scroll, but client might have scroll position
const [isScrolled, setIsScrolled] = useState(true);

// CORRECT - matches server state (always false on initial render)
const [isScrolled, setIsScrolled] = useState(false);
```
- Server can't know scroll position, so initial state must be "no scroll"
- `useEffect` runs after hydration, so state updates happen safely on client

**Warning signs:**
- Console errors about hydration mismatch
- Header appearance flickers on page load
- Different content shows briefly then changes

### Pitfall 3: Mobile Navigation Focus Trap Not Working
**What goes wrong:** Keyboard users can tab outside the mobile drawer to content behind it
**Why it happens:** Custom drawer implementation missing focus trap logic
**How to avoid:**
- Use Radix Sheet component (focus trap built-in)
- If custom implementation needed, use `focus-trap-react` library
- Test with keyboard: open drawer, press Tab repeatedly - focus should cycle within drawer only
- Verify Escape key closes drawer

**Warning signs:**
- Can tab to elements behind drawer when open
- Screen reader announces content behind drawer
- Escape key doesn't close drawer
- Focus doesn't return to trigger button after closing

### Pitfall 4: Over-Animating on Scroll
**What goes wrong:** Janky, stuttering scroll performance
**Why it happens:** Too many DOM reads/writes or complex calculations on every scroll event
**How to avoid:**
- Use `passive: true` on scroll listeners
- Minimize DOM reads in scroll handler (read once, cache if needed)
- Use simple boolean state (`isScrolled`) instead of tracking exact pixel values
- Use CSS transitions for animations (hardware accelerated)
- Avoid `requestAnimationFrame` unless needed (simple state updates are fine)

**Warning signs:**
- Scroll feels laggy or choppy
- Frame rate drops below 60fps during scroll
- Console warnings about passive event listeners

### Pitfall 5: Backdrop Blur Performance Issues
**What goes wrong:** Scrolling with backdrop-blur header causes performance degradation
**Why it happens:** `backdrop-filter: blur()` is expensive, especially on large areas
**How to avoid:**
- Only apply backdrop-blur to small, fixed-size elements (header bar, not full-page overlays)
- Use moderate blur values (8px-12px, not 20px+)
- Test on mid-range devices, not just high-end laptops
- Consider removing blur on mobile if performance suffers

**Warning signs:**
- Scroll performance drops specifically when header is blurred
- Older devices struggle with smooth scrolling
- Mobile Safari shows performance issues

## Code Examples

Verified patterns from official sources:

### Scroll-Triggered Header Transformation
```typescript
// Source: Next.js best practices + WebSearch findings on scroll listeners
"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MobileNav } from "./mobile-nav";

export function MarketingHeader() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    // Passive listener for better scroll performance
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed top-0 z-50 w-full transition-all duration-300",
        isScrolled
          ? "mx-4 mt-4 max-w-[calc(100%-2rem)] rounded-full border border-border bg-background/80 backdrop-blur-lg shadow-lg"
          : "border-b border-border bg-background"
      )}
    >
      <div className="container flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-8">
          <Link href="/" className="font-bold text-xl">
            Logo
          </Link>
          <nav className="hidden md:flex gap-6">
            <Link href="/features" className="text-muted-foreground hover:text-foreground">
              Features
            </Link>
            <Link href="/pricing" className="text-muted-foreground hover:text-foreground">
              Pricing
            </Link>
            <Link href="/docs" className="text-muted-foreground hover:text-foreground">
              Docs
            </Link>
            <Link href="/blog" className="text-muted-foreground hover:text-foreground">
              Blog
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <Button variant="ghost" asChild className="hidden md:inline-flex">
            <Link href="/login">Login</Link>
          </Button>
          <Button asChild className="hidden md:inline-flex">
            <Link href="/signup">Sign Up</Link>
          </Button>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
```

### Mobile Navigation with Sheet
```typescript
// Source: Radix UI documentation + shadcn/ui Sheet component
"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
} from "@/components/ui/sheet";

export function MobileNav() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden">
          <Menu className="size-6" />
          <span className="sr-only">Toggle menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="flex flex-col">
        <SheetHeader>
          <SheetTitle>Navigation</SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col gap-4">
          <Link
            href="/features"
            className="text-foreground hover:text-primary text-lg"
          >
            Features
          </Link>
          <Link
            href="/pricing"
            className="text-foreground hover:text-primary text-lg"
          >
            Pricing
          </Link>
          <Link
            href="/docs"
            className="text-foreground hover:text-primary text-lg"
          >
            Docs
          </Link>
          <Link
            href="/blog"
            className="text-foreground hover:text-primary text-lg"
          >
            Blog
          </Link>
        </nav>
        <SheetFooter className="flex-col gap-2">
          <Button variant="outline" asChild className="w-full">
            <Link href="/login">Login</Link>
          </Button>
          <Button asChild className="w-full">
            <Link href="/signup">Sign Up</Link>
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
```

### Responsive Footer Layout
```typescript
// Source: Tailwind CSS responsive grid patterns
import Link from "next/link";

export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="container px-4 py-12">
        {/* Multi-column grid - 2 cols mobile, 4 cols desktop */}
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div>
            <h3 className="mb-4 font-semibold text-foreground">Product</h3>
            <ul className="space-y-3">
              <li>
                <Link href="/features" className="text-muted-foreground hover:text-foreground text-sm">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="text-muted-foreground hover:text-foreground text-sm">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/roadmap" className="text-muted-foreground hover:text-foreground text-sm">
                  Roadmap
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="mb-4 font-semibold text-foreground">Company</h3>
            <ul className="space-y-3">
              <li>
                <Link href="/about" className="text-muted-foreground hover:text-foreground text-sm">
                  About
                </Link>
              </li>
              <li>
                <Link href="/blog" className="text-muted-foreground hover:text-foreground text-sm">
                  Blog
                </Link>
              </li>
              <li>
                <Link href="/careers" className="text-muted-foreground hover:text-foreground text-sm">
                  Careers
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="mb-4 font-semibold text-foreground">Resources</h3>
            <ul className="space-y-3">
              <li>
                <Link href="/docs" className="text-muted-foreground hover:text-foreground text-sm">
                  Documentation
                </Link>
              </li>
              <li>
                <Link href="/support" className="text-muted-foreground hover:text-foreground text-sm">
                  Support
                </Link>
              </li>
              <li>
                <Link href="/api" className="text-muted-foreground hover:text-foreground text-sm">
                  API Reference
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="mb-4 font-semibold text-foreground">Legal</h3>
            <ul className="space-y-3">
              <li>
                <Link href="/privacy" className="text-muted-foreground hover:text-foreground text-sm">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-muted-foreground hover:text-foreground text-sm">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/security" className="text-muted-foreground hover:text-foreground text-sm">
                  Security
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom row - full width */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-8 md:flex-row">
          <div className="flex items-center gap-2">
            <span className="font-bold text-lg">Logo</span>
          </div>
          <p className="text-muted-foreground text-sm">
            © 2026 NearIRM. All rights reserved.
          </p>
          <div className="flex gap-6">
            <Link href="/privacy" className="text-muted-foreground hover:text-foreground text-sm">
              Privacy
            </Link>
            <Link href="/terms" className="text-muted-foreground hover:text-foreground text-sm">
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Manual media queries with JS | Tailwind responsive classes | Stable since 2020 | Eliminates hydration mismatches and CLS issues |
| Custom focus trap logic | Radix UI primitives | Radix matured 2022-2023 | Built-in accessibility, used by Linear/Vercel/shadcn |
| next/head for fonts | next/font (built-in) | Next.js 13 (Oct 2022) | Zero layout shift, automatic optimization |
| CSS Modules for component styles | Tailwind utility classes | Community shift 2020-2023 | Faster development, smaller CSS bundles |
| Framer Motion for all animations | CSS transitions + selective Motion | 2024-2025 trend | Better performance, smaller bundles for simple animations |
| Pages Router layouts | App Router nested layouts | Next.js 13+ (stable in 14) | Better composition, automatic nesting, route groups |

**Deprecated/outdated:**
- `_app.tsx` and `_document.tsx` for layouts: Use App Router `layout.tsx` instead (Pages Router is legacy)
- Manual CSS media queries for responsive layout: Use Tailwind responsive prefixes (avoid CLS)
- `react-focus-lock` library: Use Radix UI primitives with built-in focus management
- Google Fonts CDN links: Use next/font for self-hosted optimization

## Open Questions

Things that couldn't be fully resolved:

1. **Purple color palette specifics**
   - What we know: Linear uses purple accents, project has dark mode configured, WCAG requires 4.5:1 contrast minimum
   - What's unclear: Exact purple shades (primary, accent, hover states) for brand identity
   - Recommendation: Use existing CSS variables system (--primary, --accent) and define purple values in globals.css. Tools like InclusiveColors or Radix Colors can generate WCAG-compliant purple palettes. Start with a purple hue around 270° and adjust saturation/lightness for dark mode (typically 60-70% saturation, 50-60% lightness for main purple).

2. **Logo design and placement**
   - What we know: Logo should link to home page, appears in both header and footer
   - What's unclear: Actual logo asset (SVG, image, text-based)
   - Recommendation: Use text placeholder "NearIRM" initially, design can provide actual logo later. Logo component should accept logo as prop for easy swapping.

3. **Exact scroll threshold for header transformation**
   - What we know: Header transforms from full-width to floating pill on scroll
   - What's unclear: Optimal pixel threshold (currently using 20px as example)
   - Recommendation: Test values between 10-50px. Too low (< 10px) feels twitchy, too high (> 50px) feels delayed. 20-30px is typically the sweet spot.

4. **Footer link destinations**
   - What we know: Footer has Product, Company, Resources, Legal sections
   - What's unclear: Specific link destinations and labels within each section
   - Recommendation: Use placeholder links initially (as shown in code examples). Phase 13 (Marketing Pages) will define actual page routes. For now, focus on structure and responsive layout.

## Sources

### Primary (HIGH confidence)
- [Next.js Official Docs: Route Groups](https://nextjs.org/docs/app/api-reference/file-conventions/route-groups) - How route groups work and use cases
- [Next.js Official Docs: Layouts and Pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages) - Layout composition and nesting patterns
- [Radix UI: Dialog Primitive](https://www.radix-ui.com/primitives/docs/components/dialog) - Sheet component foundation
- [Next.js Official Docs: Font Optimization](https://nextjs.org/docs/app/getting-started/fonts) - next/font usage with variable fonts
- [Tailwind CSS Official Docs: Dark Mode](https://tailwindcss.com/docs/dark-mode) - Dark mode implementation in Tailwind CSS
- [Tailwind CSS Official Docs: Responsive Design](https://tailwindcss.com/docs/responsive-design) - Mobile-first breakpoint system

### Secondary (MEDIUM confidence)
- [LogRocket: Create responsive navbar with React and CSS (Jan 2025)](https://blog.logrocket.com/create-responsive-navbar-react-css/) - Responsive navigation patterns
- [DEV Community: Responsive Navigation Bar in React (Mar 2025)](https://dev.to/nnnirajn/crafting-the-perfect-navigation-bar-in-react-a-comprehensive-guide-42o1) - Hamburger menu implementation
- [LogRocket: Fix layout shifts in Next.js (2025)](https://blog.logrocket.com/fix-layout-shifts-improve-seo-next-js/) - CLS prevention strategies
- [Linear: How we redesigned the Linear UI](https://linear.app/now/how-we-redesigned-the-linear-ui) - Design system insights
- [Motion.dev: React Scroll Animations](https://motion.dev/docs/react-scroll-animations) - Scroll-triggered animation patterns
- [shadcn/ui: Sheet Component](https://www.shadcn.io/ui/sheet) - Mobile navigation drawer examples
- [W3C/WCAG: Keyboard Accessibility](https://www.w3.org/WAI/WCAG22/quickref/?showtechniques=211#keyboard-accessible) - Focus trap requirements

### Tertiary (LOW confidence)
- [Medium: Linear Style Design Trends (2025)](https://medium.com/design-bootcamp/the-rise-of-linear-style-design-origins-trends-and-techniques-4fd96aab7646) - Design aesthetic overview
- [Flowbite: Tailwind CSS Footers](https://flowbite.com/docs/components/footer/) - Footer component examples
- [WebSearch: Purple color palettes for dark mode](https://stephaniewalter.design/blog/yellow-purple-and-the-myth-of-accessibility-limits-color-palettes/) - Accessible purple color guidance

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All libraries already in project, versions verified in package.json
- Architecture: HIGH - Official Next.js patterns from current documentation, route group already exists from Phase 10
- Pitfalls: HIGH - CLS and hydration issues well-documented in Next.js and React communities, verified with official sources
- Code examples: MEDIUM-HIGH - Patterns verified from official docs, adapted for project-specific context
- Purple color specifics: LOW - No specific purple values defined in project yet, requires design decision

**Research date:** 2026-02-01
**Valid until:** 2026-03-01 (30 days - stable domain, Next.js/React patterns evolve slowly)

**Notes:**
- Project already has (public) route group from Phase 10
- Dark mode already configured as default (html className includes "dark")
- All required UI components (Sheet, Button) already installed
- Font optimization already in place (Poppins via next/font)
- No new dependencies needed for this phase
