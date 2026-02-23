# Pipeline Scroll Animation Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Animate the "From webhook to phone in seconds" pipeline visualization so each stage highlights in sync as the user scrolls through the five left-column steps.

**Architecture:** A new `PipelineSection` client component owns `activeStep` state and mounts one `IntersectionObserver` per step. The right panel (`PipelineVisualization`) is sticky on desktop and receives `activeStep` as a prop, rendering conditional styles for each pipeline stage. Mobile falls back to the existing static + FadeIn behaviour.

**Tech Stack:** React 19, Next.js 16 App Router, Tailwind CSS v4, custom CSS keyframes (no new dependencies)

---

## Task 1: Add CSS keyframes to globals.css

**Files:**
- Modify: `src/styles/globals.css` (after line 453, after `.animate-fade-in` block)

**Step 1: Open the file and locate the insertion point**

Find the `.animate-fade-in` block — it ends around line 453. Insert the new keyframes and utility classes directly after it.

**Step 2: Add the keyframes and utility classes**

Insert this block after `.animate-fade-in { ... }`:

```css
/* Pipeline animation */
@keyframes connector-flow {
	from {
		background-position-y: 0px;
	}
	to {
		background-position-y: 20px;
	}
}

@keyframes card-glow {
	0%,
	100% {
		box-shadow: 0 0 0 0 oklch(0.65 0.22 285 / 0.15);
	}
	50% {
		box-shadow: 0 0 18px 4px oklch(0.65 0.22 285 / 0.25);
	}
}

.animate-connector-flow {
	background: repeating-linear-gradient(
		to bottom,
		oklch(0.65 0.22 285 / 0.6) 0px,
		oklch(0.65 0.22 285 / 0.6) 4px,
		transparent 4px,
		transparent 10px
	);
	animation: connector-flow 0.8s linear infinite;
	border: none;
	width: 2px;
}

.animate-card-glow {
	animation: card-glow 2s ease-in-out infinite;
}
```

**Step 3: Run Biome to verify no formatting issues**

```bash
pnpm check src/styles/globals.css
```

Expected: no errors

**Step 4: Commit**

```bash
git add src/styles/globals.css
git commit -m "feat(pipeline): add connector-flow and card-glow CSS keyframes"
```

---

## Task 2: Update PipelineVisualization to accept activeStep prop

**Files:**
- Modify: `src/components/marketing/pipeline-visualization.tsx`

**Step 1: Add the props interface and update the function signature**

At the top of the file, after the imports, add the interface. Change the function signature:

```tsx
interface PipelineVisualizationProps {
	activeStep?: number | null;
}

export function PipelineVisualization({
	activeStep = null,
}: PipelineVisualizationProps) {
```

**Step 2: Add derived booleans after the function opens**

After `activeStep = null,`:

```tsx
	const webhookActive = activeStep === 0;
	const normalizeActive =
		activeStep !== null && activeStep >= 1 && activeStep <= 2;
	const deduplicateActive =
		activeStep !== null && activeStep >= 1 && activeStep <= 2;
	const matchPolicyActive = activeStep === 2;
	const connector1Active = activeStep !== null && activeStep >= 1;
	const scheduleActive = activeStep !== null && activeStep >= 3;
	const connector2Active = activeStep !== null && activeStep >= 3;
	const notifyActive = activeStep === 4;
	const connector3Active = activeStep !== null && activeStep >= 4;
```

**Step 3: Update the webhook card div**

Replace the outer webhook card div:

```tsx
{/* Webhook node */}
<div
	className={`relative rounded-xl border bg-card p-4 transition-all duration-500 ${
		webhookActive
			? "border-l-4 border-red-400 animate-card-glow"
			: "border border-l-4 border-l-red-400/70"
	}`}
>
	{webhookActive && (
		<span className="absolute top-3 right-3 h-2 w-2 rounded-full bg-red-400 animate-pulse" />
	)}
	{/* ... keep existing inner content unchanged ... */}
</div>
```

**Step 4: Update connector 1 (between webhook and pills)**

Replace the first connector div:

```tsx
{/* Connector 1 */}
<div className="my-3 flex justify-center">
	{connector1Active ? (
		<div className="h-6 animate-connector-flow" />
	) : (
		<div className="h-6 border-purple-400/40 border-l-2 border-dashed" />
	)}
</div>
```

**Step 5: Update the three processing pills**

Replace the pills section with conditional classes:

```tsx
{/* Processing pills */}
<div className="flex flex-wrap items-center justify-center gap-2">
	<span
		className={`rounded-full px-3 py-1 font-medium text-xs transition-all duration-300 ${
			normalizeActive
				? "bg-purple-500/20 text-purple-300 scale-105"
				: "bg-purple-500/10 text-purple-400"
		}`}
	>
		Normalize
	</span>
	<span className="text-muted-foreground text-xs">→</span>
	<span
		className={`rounded-full px-3 py-1 font-medium text-xs transition-all duration-300 ${
			deduplicateActive
				? "bg-purple-500/20 text-purple-300 scale-105"
				: "bg-purple-500/10 text-purple-400"
		}`}
		style={deduplicateActive ? { transitionDelay: "150ms" } : undefined}
	>
		Deduplicate
	</span>
	<span className="text-muted-foreground text-xs">→</span>
	<span
		className={`rounded-full px-3 py-1 font-medium text-xs transition-all duration-300 ${
			matchPolicyActive
				? "bg-purple-500/20 text-purple-300 scale-105"
				: "bg-purple-500/10 text-purple-400"
		}`}
	>
		Match Policy
	</span>
</div>
```

**Step 6: Update connector 2 (between pills and schedule)**

Replace the second connector div:

```tsx
{/* Connector 2 */}
<div className="my-3 flex justify-center">
	{connector2Active ? (
		<div className="h-6 animate-connector-flow" />
	) : (
		<div className="h-6 border-purple-400/40 border-l-2 border-dashed" />
	)}
</div>
```

**Step 7: Update the schedule node**

Replace the schedule outer div to add a conditional border:

```tsx
{/* Schedule node */}
<div
	className={`rounded-xl border bg-card p-4 transition-all duration-500 ${
		scheduleActive ? "border-purple-400/50" : "border-border"
	}`}
>
```

Update the Wednesday day circle to pulse when active:

```tsx
{DAYS.map((day, i) => (
	<div
		className={`flex h-7 w-7 items-center justify-center rounded-full font-medium text-xs transition-all duration-300 ${
			i === ON_CALL_INDEX
				? scheduleActive
					? "bg-purple-400 text-white scale-110"
					: "bg-purple-500 text-white"
				: "text-muted-foreground"
		}`}
		key={day.key}
	>
		{day.label}
	</div>
))}
```

Update the Alex Chen row to highlight when active:

```tsx
<div
	className={`flex items-center gap-2 rounded-lg px-1 py-0.5 transition-all duration-300 ${
		scheduleActive ? "bg-green-500/5" : ""
	}`}
>
	<div className="flex h-6 w-6 items-center justify-center rounded-full bg-purple-500/20 font-bold text-purple-400 text-xs">
		A
	</div>
	<span className="font-medium text-xs">Alex Chen</span>
	<span
		className={`ml-auto rounded-full px-2 py-0.5 text-xs transition-all duration-300 ${
			scheduleActive
				? "bg-green-500/20 text-green-400"
				: "bg-green-500/10 text-green-500"
		}`}
	>
		On Call
	</span>
</div>
```

**Step 8: Update connector 3 (between schedule and notification)**

Replace the third connector div:

```tsx
{/* Connector 3 */}
<div className="my-3 flex justify-center">
	{connector3Active ? (
		<div className="h-6 animate-connector-flow" />
	) : (
		<div className="h-6 border-purple-400/40 border-l-2 border-dashed" />
	)}
</div>
```

**Step 9: Update the notification node — Push card**

Replace the Push card div:

```tsx
<div
	className={`rounded-lg p-2 text-center transition-all duration-300 ${
		notifyActive
			? "border border-purple-400 bg-purple-500/20"
			: "border border-purple-400/50 bg-purple-500/10"
	}`}
>
	<Bell
		className={`mx-auto mb-1 h-4 w-4 text-purple-400 ${notifyActive ? "animate-bounce" : ""}`}
	/>
	<p className="font-medium text-purple-400 text-xs">Push</p>
</div>
```

**Step 10: Run Biome and fix any issues**

```bash
pnpm check:write src/components/marketing/pipeline-visualization.tsx
```

Expected: exits cleanly, file formatted

**Step 11: Commit**

```bash
git add src/components/marketing/pipeline-visualization.tsx
git commit -m "feat(pipeline): add activeStep prop to PipelineVisualization"
```

---

## Task 3: Create PipelineSection client component

**Files:**
- Create: `src/components/marketing/pipeline-section.tsx`

**Step 1: Create the file with this content**

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { FadeIn } from "@/components/marketing/fade-in";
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
	const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

	useEffect(() => {
		const observers: IntersectionObserver[] = [];

		steps.forEach((_, i) => {
			const el = stepRefs.current[i];
			if (!el) return;

			const observer = new IntersectionObserver(
				([entry]) => {
					if (entry?.isIntersecting) {
						setActiveStep(i);
					}
				},
				{ rootMargin: "-20% 0px -50% 0px", threshold: 0 },
			);

			observer.observe(el);
			observers.push(observer);
		});

		return () => {
			for (const o of observers) o.disconnect();
		};
	}, [steps]);

	return (
		<div className="grid gap-12 lg:grid-cols-2">
			{/* Left: Text timeline */}
			<div className="space-y-0">
				{steps.map((step, index) => (
					<div
						key={step.title}
						ref={(el) => {
							stepRefs.current[index] = el;
						}}
						className="relative min-h-[120px] border-purple-500/30 border-l-2 pb-8 pl-6 last:border-l-transparent last:pb-0"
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

			{/* Right: Sticky visualization (desktop only) */}
			<div className="hidden lg:block">
				<div className="sticky top-24">
					<PipelineVisualization activeStep={activeStep} />
				</div>
			</div>

			{/* Mobile: static visualization below steps */}
			<div className="lg:hidden">
				<FadeIn>
					<PipelineVisualization />
				</FadeIn>
			</div>
		</div>
	);
}
```

**Step 2: Run Biome**

```bash
pnpm check:write src/components/marketing/pipeline-section.tsx
```

Expected: exits cleanly

**Step 3: Commit**

```bash
git add src/components/marketing/pipeline-section.tsx
git commit -m "feat(pipeline): add PipelineSection scroll-driven client component"
```

---

## Task 4: Wire PipelineSection into page.tsx

**Files:**
- Modify: `src/app/(public)/page.tsx`

**Step 1: Update the import block**

Remove:
```tsx
import { PipelineVisualization } from "@/components/marketing/pipeline-visualization";
```

Add:
```tsx
import { PipelineSection } from "@/components/marketing/pipeline-section";
```

**Step 2: Replace the pipeline section inner grid**

Locate this block (around line 353):
```tsx
<div className="grid gap-12 lg:grid-cols-2 lg:items-center">
    {/* Left: Text timeline */}
    <div className="space-y-0">
        {pipelineSteps.map((step, index) => (
            <FadeIn delay={index * 100} key={step.title}>
                ...
            </FadeIn>
        ))}
    </div>

    {/* Right: Pipeline visualization */}
    <FadeIn delay={100}>
        <PipelineVisualization />
    </FadeIn>
</div>
```

Replace the entire `<div className="grid ...">...</div>` block with:

```tsx
<PipelineSection steps={pipelineSteps} />
```

**Step 3: Run Biome**

```bash
pnpm check:write src/app/(public)/page.tsx
```

Expected: exits cleanly

**Step 4: Run TypeScript check**

```bash
pnpm typecheck
```

Expected: same errors as before (pre-existing Prisma errors only — no new errors from our changes)

**Step 5: Commit**

```bash
git add src/app/(public)/page.tsx
git commit -m "feat(pipeline): wire PipelineSection into home page"
```

---

## Task 5: Verify in browser

**Step 1: Start the dev server**

```bash
pnpm dev
```

**Step 2: Navigate to `http://localhost:3000` and scroll to the pipeline section**

Verify each of these as you scroll slowly:

- [ ] Before scrolling to step 1: right panel renders statically (no glow, no animations)
- [ ] Step 1 ("Webhook received") enters top 30% of viewport: webhook card glows purple, incoming dot pulses red
- [ ] Step 2 ("Normalized & deduplicated"): connector 1 flows downward, Normalize then Deduplicate pills brighten and scale
- [ ] Step 3 ("Matched to policy"): Match Policy pill also lights up (all three pills active)
- [ ] Step 4 ("On-call person found"): connector 2 flows, schedule card border brightens, Wednesday circle scales, Alex Chen row has green shimmer
- [ ] Step 5 ("Notified instantly"): connector 3 flows, Push card fires (bounce icon)
- [ ] Scrolling back up: earlier steps re-activate correctly
- [ ] Left timeline: active step has larger brighter dot and white title text
- [ ] At mobile width (< 1024px): static visualization renders below steps, no sticky panel

**Step 3: Run final lint check**

```bash
pnpm check src/
```

Expected: same pre-existing errors only (no new errors)
