# Lenis Scroll-Pinned Pipeline Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the IntersectionObserver pipeline animation with a Lenis scroll-pinned section where the visualization stays centred in the viewport while scroll progress drives the active pipeline stage.

**Architecture:** Install `lenis`, add a `"use client"` `LenisProvider` to the public layout, rewrite `PipelineSection` to use a tall scroll container + `position: sticky` inner + `useLenis` progress callback. `PipelineVisualization` and CSS keyframes are unchanged.

**Tech Stack:** React 19, Next.js 16 App Router, Lenis 1.x (`lenis/react`), Tailwind CSS v4, pnpm

---

## Task 1: Install lenis

**Files:**
- Modify: `package.json` (via pnpm)

**Step 1: Install the package**

```bash
cd /Users/thomasburridge/Projects/Personal/near-irm && pnpm add lenis
```

Expected: `lenis` appears in `dependencies` in `package.json`.

**Step 2: Verify the React subpackage resolves**

```bash
node -e "require('lenis/react')" 2>&1 || echo "CJS check - may be ESM only, that's fine"
```

Expected: either exits cleanly or prints "CJS check" message (ESM-only packages are fine in Next.js).

**Step 3: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore: add lenis for smooth scroll"
```

---

## Task 2: Create LenisProvider client component

**Files:**
- Create: `src/components/marketing/lenis-provider.tsx`

**Step 1: Create the file**

```tsx
"use client";

import { ReactLenis } from "lenis/react";

export function LenisProvider({
	children,
}: {
	children: React.ReactNode;
}) {
	return <ReactLenis root>{children}</ReactLenis>;
}
```

**Step 2: Run Biome**

```bash
pnpm biome check src/components/marketing/lenis-provider.tsx
```

Expected: `Checked 1 file in Xms. No fixes applied.`

**Step 3: Commit**

```bash
git add src/components/marketing/lenis-provider.tsx
git commit -m "feat(lenis): add LenisProvider client wrapper"
```

---

## Task 3: Add LenisProvider to public layout

**Files:**
- Modify: `src/app/(public)/layout.tsx`

**Step 1: Read the current file**

Current content:
```tsx
import type { Metadata } from "next";
import { MarketingFooter } from "@/components/marketing/footer";
import { MarketingHeader } from "@/components/marketing/header";

export const metadata: Metadata = { ... };

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="font-sans" data-marketing="">
      <MarketingHeader />
      <main className="min-h-screen pt-20">{children}</main>
      <MarketingFooter />
    </div>
  );
}
```

**Step 2: Add the import and wrap children**

Add import after the existing imports:
```tsx
import { LenisProvider } from "@/components/marketing/lenis-provider";
```

Wrap the return div's contents — the entire `<div className="font-sans" ...>` becomes the child of `LenisProvider`:

```tsx
export default function PublicLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<LenisProvider>
			<div className="font-sans" data-marketing="">
				<MarketingHeader />
				<main className="min-h-screen pt-20">{children}</main>
				<MarketingFooter />
			</div>
		</LenisProvider>
	);
}
```

**Step 3: Run Biome**

```bash
pnpm biome check src/app/(public)/layout.tsx
```

Expected: no errors

**Step 4: Commit**

```bash
git add src/app/(public)/layout.tsx
git commit -m "feat(lenis): add LenisProvider to public layout"
```

---

## Task 4: Rewrite PipelineSection with scroll-pinned approach

**Files:**
- Modify: `src/components/marketing/pipeline-section.tsx`

**Step 1: Replace the entire file content**

```tsx
"use client";

import { useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { PipelineVisualization } from "@/components/marketing/pipeline-visualization";

interface PipelineStep {
	readonly title: string;
	readonly description: string;
}

interface PipelineSectionProps {
	steps: readonly PipelineStep[];
}

export function PipelineSection({ steps }: PipelineSectionProps) {
	const [activeStep, setActiveStep] = useState<number | null>(null);
	const sectionRef = useRef<HTMLDivElement>(null);

	useLenis(({ scroll }) => {
		const section = sectionRef.current;
		if (!section) return;

		const sectionTop = section.offsetTop;
		const scrollRange = section.offsetHeight - window.innerHeight;

		if (scrollRange <= 0) return;

		const progress = (scroll - sectionTop) / scrollRange;

		if (progress < 0 || progress > 1) {
			setActiveStep(null);
			return;
		}

		setActiveStep(Math.min(steps.length - 1, Math.floor(progress * steps.length)));
	});

	return (
		// Outer div provides scroll room: 300vh mobile, 500vh desktop (60/100vh per step)
		<div className="h-[300vh] lg:h-[500vh]" ref={sectionRef}>
			{/* Sticky inner: stays centred in viewport while outer scrolls */}
			<div className="sticky top-0 flex h-screen items-center">
				<div className="container px-4 sm:px-6 lg:px-8">
					<div className="grid gap-12 lg:grid-cols-2 lg:items-center">
						{/* Left: Text timeline */}
						<div className="space-y-0">
							{steps.map((step, index) => (
								<div
									className="relative min-h-[80px] border-purple-500/30 border-l-2 pb-6 pl-6 last:border-l-transparent last:pb-0"
									key={step.title}
								>
									<div
										className={`absolute top-1.5 -left-[7px] rounded-full transition-all duration-300 ${
											activeStep === index
												? "h-3.5 w-3.5 bg-purple-400"
												: "h-3 w-3 bg-purple-500/40"
										}`}
									/>
									<h3
										className={`font-semibold text-lg transition-colors duration-300 ${
											activeStep === index
												? "text-foreground"
												: "text-muted-foreground"
										}`}
									>
										{step.title}
									</h3>
									<p className="mt-1 text-muted-foreground text-sm">
										{step.description}
									</p>
								</div>
							))}
						</div>

						{/* Right: Visualization */}
						<PipelineVisualization activeStep={activeStep} />
					</div>
				</div>
			</div>
		</div>
	);
}
```

**Step 2: Run Biome**

```bash
pnpm biome check:write src/components/marketing/pipeline-section.tsx
```

Expected: exits cleanly (Biome may reorder JSX props alphabetically)

**Step 3: Run TypeScript check**

```bash
pnpm typecheck 2>&1 | grep -v "prisma\|generated" | head -20
```

Expected: no new errors related to our files

**Step 4: Commit**

```bash
git add src/components/marketing/pipeline-section.tsx
git commit -m "feat(pipeline): rewrite PipelineSection as Lenis scroll-pinned section"
```

---

## Task 5: Manual verification

**Step 1: Start the dev server**

```bash
pnpm dev
```

**Step 2: Open `http://localhost:3000` and verify**

- [ ] Smooth scrolling works site-wide (Lenis active)
- [ ] Scrolling to the pipeline section: section stays locked in viewport
- [ ] Slow-scroll through the section: activeStep advances 0→1→2→3→4
- [ ] Each step lights up the correct element in the right panel:
  - Step 0: webhook card glows
  - Step 1: Normalize + Deduplicate pills brighten
  - Step 2: Match Policy pill brightens
  - Step 3: Schedule card + Alex Chen highlight
  - Step 4: Push fires (bounce)
- [ ] Scrolling back up: steps de-activate (activeStep goes to null when above section)
- [ ] Left timeline: active step has large bright dot, white title
- [ ] Mobile (< 1024px): section is 300vh, single-column layout, same progression
- [ ] No console errors

**Step 3: Run final lint check**

```bash
pnpm biome check src/
```

Expected: same pre-existing errors only
