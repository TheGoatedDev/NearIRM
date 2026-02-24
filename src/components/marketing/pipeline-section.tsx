"use client";

import { useLenis } from "lenis/react";
import { useRef, useState } from "react";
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

		if (scrollRange <= 0 || steps.length === 0) return;

		const progress = (scroll - sectionTop) / scrollRange;

		if (progress < 0 || progress > 1) {
			setActiveStep(null);
			return;
		}

		setActiveStep(
			Math.min(steps.length - 1, Math.floor(progress * steps.length)),
		);
	});

	return (
		// Outer div provides scroll room: 300vh mobile, 500vh desktop (60/100vh per step)
		<div className="h-[300vh] lg:h-[500vh]" ref={sectionRef}>
			{/* Sticky inner: stays centred in viewport while outer scrolls */}
			<div className="sticky top-0 flex h-screen items-center">
				<div className="container px-4 sm:px-6 lg:px-8">
					<div className="grid gap-12 lg:grid-cols-2 lg:items-center">
						{/* Left: Text timeline */}
						<ol className="space-y-0">
							{steps.map((step, index) => (
								<li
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
								</li>
							))}
						</ol>

						{/* Right: Visualization */}
						<PipelineVisualization activeStep={activeStep} />
					</div>
				</div>
			</div>
		</div>
	);
}
