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
	heading: string;
	subheading: string;
}

export function PipelineSection({
	steps,
	heading,
	subheading,
}: PipelineSectionProps) {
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
		<div className="h-[150vh] lg:h-[250vh]" ref={sectionRef}>
			{/* Sticky inner: column layout, pipeline content pushed to bottom */}
			<div className="sticky top-0 flex h-dvh flex-col justify-center">
				{/* Header: visible at top when space allows */}
				<div className="container shrink-0 px-4 pt-4 pb-6 text-center sm:px-6 lg:px-8 lg:pt-6">
					<h2 className="font-bold text-3xl tracking-tight sm:text-4xl">
						{heading}
					</h2>
					<p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
						{subheading}
					</p>
				</div>

				{/* Pipeline content: primary focus, takes remaining space */}
				<div className="container px-4 sm:px-6 lg:px-8">
					<div className="grid gap-12 lg:grid-cols-2 lg:items-center">
						{/* Left: Text timeline — hidden on mobile, too tall to fit sticky viewport */}
						<ol className="hidden space-y-0 lg:block">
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
