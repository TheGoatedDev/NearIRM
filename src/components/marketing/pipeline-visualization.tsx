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

export function PipelineVisualization() {
	return (
		<div className="rounded-2xl border border-border bg-card/50 p-6">
			{/* Webhook node */}
			<div className="rounded-xl border border-border border-l-4 border-l-red-400/70 bg-card p-4">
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

			{/* Connector */}
			<div className="my-3 flex justify-center">
				<div className="h-6 border-purple-400/40 border-l-2 border-dashed" />
			</div>

			{/* Processing pills */}
			<div className="flex flex-wrap items-center justify-center gap-2">
				<span className="rounded-full bg-purple-500/10 px-3 py-1 font-medium text-purple-400 text-xs">
					Normalize
				</span>
				<span className="text-muted-foreground text-xs">→</span>
				<span className="rounded-full bg-purple-500/10 px-3 py-1 font-medium text-purple-400 text-xs">
					Deduplicate
				</span>
				<span className="text-muted-foreground text-xs">→</span>
				<span className="rounded-full bg-purple-500/10 px-3 py-1 font-medium text-purple-400 text-xs">
					Match Policy
				</span>
			</div>

			{/* Connector */}
			<div className="my-3 flex justify-center">
				<div className="h-6 border-purple-400/40 border-l-2 border-dashed" />
			</div>

			{/* Schedule node */}
			<div className="rounded-xl border border-border bg-card p-4">
				<p className="mb-3 text-muted-foreground text-xs">On-call schedule</p>
				<div className="mb-3 flex justify-between">
					{DAYS.map((day, i) => (
						<div
							className={`flex h-7 w-7 items-center justify-center rounded-full font-medium text-xs ${
								i === ON_CALL_INDEX
									? "bg-purple-500 text-white"
									: "text-muted-foreground"
							}`}
							key={day.key}
						>
							{day.label}
						</div>
					))}
				</div>
				<div className="flex items-center gap-2">
					<div className="flex h-6 w-6 items-center justify-center rounded-full bg-purple-500/20 font-bold text-purple-400 text-xs">
						A
					</div>
					<span className="font-medium text-xs">Alex Chen</span>
					<span className="ml-auto rounded-full bg-green-500/10 px-2 py-0.5 text-green-500 text-xs">
						On Call
					</span>
				</div>
			</div>

			{/* Connector */}
			<div className="my-3 flex justify-center">
				<div className="h-6 border-purple-400/40 border-l-2 border-dashed" />
			</div>

			{/* Notification node */}
			<div className="rounded-xl border border-border bg-card p-4">
				<p className="mb-3 text-muted-foreground text-xs">Notifying via</p>
				<div className="grid grid-cols-3 gap-2">
					<div className="rounded-lg border border-purple-400/50 bg-purple-500/10 p-2 text-center">
						<Bell className="mx-auto mb-1 h-4 w-4 text-purple-400" />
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
