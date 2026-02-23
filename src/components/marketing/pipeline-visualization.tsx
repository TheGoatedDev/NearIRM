"use client";

import { Bell, Mail, MessageSquare } from "lucide-react";

const DAYS = [
	{ label: "M", key: "mon" },
	{ label: "T", key: "tue" },
	{ label: "W", key: "wed" },
	{ label: "T", key: "thu" },
	{ label: "F", key: "fri" },
	{ label: "S", key: "sat" },
	{ label: "S", key: "sun" },
] as const;

const ON_CALL_INDEX = 2; // Wednesday

interface PipelineVisualizationProps {
	activeStep?: number | null;
}

export function PipelineVisualization({
	activeStep = null,
}: PipelineVisualizationProps) {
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

	return (
		<div className="rounded-2xl border border-border bg-card/50 p-6">
			{/* Webhook node */}
			<div
				className={`relative rounded-xl border bg-card p-4 transition-all duration-500 ${
					webhookActive
						? "animate-card-glow border-red-400 border-l-4"
						: "border border-l-4 border-l-red-400/70"
				}`}
			>
				{webhookActive && (
					<span className="absolute top-3 right-3 h-2 w-2 animate-pulse rounded-full bg-red-400" />
				)}
				<div className="mb-2 flex items-center gap-2">
					<span className="rounded bg-red-500/10 px-1.5 py-0.5 font-mono text-red-400 text-xs">
						POST
					</span>
					<span className="truncate font-mono text-muted-foreground text-xs">
						/api/webhooks/grafana/abc…
					</span>
				</div>
				<div className="rounded-lg bg-background/50 p-3 font-mono text-muted-foreground text-xs">
					<span className="text-purple-400">{"{"}</span>
					<br />
					<span className="ml-3">
						&quot;severity&quot;:{" "}
						<span className="text-red-400">&quot;critical&quot;</span>,
					</span>
					<br />
					<span className="ml-3">
						&quot;title&quot;:{" "}
						<span className="text-green-400">&quot;CPU &gt; 90%&quot;</span>
					</span>
					<br />
					<span className="text-purple-400">{"}"}</span>
				</div>
			</div>

			{/* Connector 1 */}
			<div className="my-3 flex justify-center">
				{connector1Active ? (
					<div className="h-6 animate-connector-flow" />
				) : (
					<div className="h-6 border-purple-400/40 border-l-2 border-dashed" />
				)}
			</div>

			{/* Processing pills */}
			<div className="flex flex-wrap items-center justify-center gap-2">
				<span
					className={`rounded-full px-3 py-1 font-medium text-xs transition-all duration-300 ${
						normalizeActive
							? "scale-105 bg-purple-500/20 text-purple-300"
							: "bg-purple-500/10 text-purple-400"
					}`}
				>
					Normalize
				</span>
				<span className="text-muted-foreground text-xs">→</span>
				<span
					className={`rounded-full px-3 py-1 font-medium text-xs transition-all duration-300 ${
						deduplicateActive
							? "scale-105 bg-purple-500/20 text-purple-300"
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
							? "scale-105 bg-purple-500/20 text-purple-300"
							: "bg-purple-500/10 text-purple-400"
					}`}
				>
					Match Policy
				</span>
			</div>

			{/* Connector 2 */}
			<div className="my-3 flex justify-center">
				{connector2Active ? (
					<div className="h-6 animate-connector-flow" />
				) : (
					<div className="h-6 border-purple-400/40 border-l-2 border-dashed" />
				)}
			</div>

			{/* Schedule node */}
			<div
				className={`rounded-xl border bg-card p-4 transition-all duration-500 ${
					scheduleActive ? "border-purple-400/50" : "border-border"
				}`}
			>
				<p className="mb-3 text-muted-foreground text-xs">On-call schedule</p>
				<div className="mb-3 flex justify-between">
					{DAYS.map((day, i) => (
						<div
							className={`flex h-7 w-7 items-center justify-center rounded-full font-medium text-xs transition-all duration-300 ${
								i === ON_CALL_INDEX
									? scheduleActive
										? "scale-110 bg-purple-400 text-white"
										: "bg-purple-500 text-white"
									: "text-muted-foreground"
							}`}
							key={day.key}
						>
							{day.label}
						</div>
					))}
				</div>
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
			</div>

			{/* Connector 3 */}
			<div className="my-3 flex justify-center">
				{connector3Active ? (
					<div className="h-6 animate-connector-flow" />
				) : (
					<div className="h-6 border-purple-400/40 border-l-2 border-dashed" />
				)}
			</div>

			{/* Notification node */}
			<div className="rounded-xl border border-border bg-card p-4">
				<p className="mb-3 text-muted-foreground text-xs">Notifying via</p>
				<div className="grid grid-cols-3 gap-2">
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
					<div className="rounded-lg border border-border bg-card/50 p-2 text-center opacity-40">
						<MessageSquare className="mx-auto mb-1 h-4 w-4 text-muted-foreground" />
						<p className="text-muted-foreground text-xs">WhatsApp</p>
					</div>
					<div className="rounded-lg border border-border bg-card/50 p-2 text-center opacity-40">
						<Mail className="mx-auto mb-1 h-4 w-4 text-muted-foreground" />
						<p className="text-muted-foreground text-xs">Email</p>
					</div>
				</div>
			</div>
		</div>
	);
}
