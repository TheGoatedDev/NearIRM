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
						className="relative min-h-[120px] border-purple-500/30 border-l-2 pb-8 pl-6 last:border-l-transparent last:pb-0"
						key={step.title}
						ref={(el) => {
							stepRefs.current[index] = el;
						}}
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
