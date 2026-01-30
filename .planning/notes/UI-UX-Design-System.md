# UI-UX Design System

<overview>
## Overview

The UI/UX Design System provides a comprehensive set of reusable UI components and design tokens to ensure visual consistency, accelerate developer velocity, and maintain accessibility across the application.

**Key concepts:**
- **Component library**: shadcn/ui based components built on Radix UI primitives
- **Styling**: Tailwind CSS v4 with CSS variables for design tokens
- **Theming**: Multiple theme support (light, dark, and custom brand themes)
- **Token management**: CSS custom properties defined in globals.css, consumed by Tailwind utility classes

**Problems solved:**
- Visual consistency across all pages and features
- Faster development with ready-to-use, accessible components
- Built-in accessibility via Radix UI primitives

</overview>

<current_state>
## Current State

- **Component categories**: Full component library implemented
  - Form controls: Button, Input, Select, Textarea, Label, Checkbox
  - Layout: Card, Dialog, Sheet, Tabs, Sidebar, Separator
  - Data display: Table, Badge, Avatar, Progress, Skeleton
  - Feedback: Alert, Alert Dialog, Tooltip, Sonner (toasts)
  - Navigation: Dropdown Menu
- **Component count**: 21 UI primitives in `src/components/ui/`
- **Styling framework**: Tailwind CSS v4 with CSS variables
- **Status**: Stable, no known issues

</current_state>

<rules>
## Rules/Conventions

1. **Always use UI primitives** — Never create custom styled elements when a component exists in `src/components/ui/`
2. **Follow shadcn conventions** — Use `cn()` utility for class merging, follow established component patterns
3. **PascalCase exports** — Component exports use PascalCase (e.g., `Button`, `AlertDialog`)
4. **Kebab-case files** — File names use kebab-case (e.g., `alert-dialog.tsx`)
5. **Variant props pattern** — Use `variants` prop with `cva()` for styling options
6. **Never use inline styles** — Use Tailwind classes instead of `style={{}}`
7. **Never modify UI primitives directly** — Create wrapper components instead of editing files in `ui/`
8. **Never hardcode colors** — Always use CSS variables or theme tokens (e.g., `bg-primary` not `bg-blue-500`)
9. **Never nest Cards inside Cards** — Use Separators to divide content within a single Card instead of nesting Cards; avoids visual hierarchy confusion and maintains clean layouts

</rules>

<related_files>
## Related Files

### Patterns
- `src/components/ui/*.tsx` — All UI primitive components
- `src/components/**/*.tsx` — All application components

### Core Files
- `src/lib/utils.ts` — Utility functions including `cn()` class merger
- `src/styles/globals.css` — Global styles and CSS custom properties (design tokens)

</related_files>
