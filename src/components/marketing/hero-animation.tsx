"use client";

import { AlertCircle, Bell, Check, Smartphone } from "lucide-react";

export function HeroAnimation() {
	return (
		<div className="relative mx-auto h-[500px] w-64">
			{/* Phone frame */}
			<div className="absolute inset-0 overflow-hidden rounded-[2.5rem] border-4 border-foreground/20 bg-card shadow-2xl">
				{/* Phone screen */}
				<div className="relative h-full w-full bg-gradient-to-b from-muted/50 to-background p-4">
					{/* Status bar */}
					<div className="mb-8 flex items-center justify-between text-muted-foreground text-xs">
						<span>9:41</span>
						<div className="flex items-center gap-1">
							<div className="h-2 w-4 rounded-sm border border-current">
								<div className="h-full w-3/4 rounded-sm bg-current" />
							</div>
						</div>
					</div>

					{/* App header */}
					<div className="mb-6 flex items-center gap-2">
						<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500">
							<Smartphone className="h-4 w-4 text-white" />
						</div>
						<span className="font-semibold text-sm">NearIRM</span>
					</div>

					{/* Alert indicator - pulses at start of cycle */}
					<div className="phone-alert-indicator absolute top-20 right-6">
						<div className="relative">
							<Bell className="h-5 w-5 text-muted-foreground" />
							<div className="alert-dot absolute -top-1 -right-1 h-3 w-3 animate-alert-pulse rounded-full bg-destructive" />
						</div>
					</div>

					{/* Notification card - slides in */}
					<div className="notification-card animate-notification-slide">
						<div className="rounded-xl border border-border bg-card p-4 shadow-lg">
							<div className="flex items-start gap-3">
								<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/10">
									<AlertCircle className="h-5 w-5 text-destructive" />
								</div>
								<div className="min-w-0 flex-1">
									<p className="font-medium text-sm">CPU Alert - Critical</p>
									<p className="mt-1 truncate text-muted-foreground text-xs">
										Production server at 95% capacity
									</p>
									<p className="mt-2 text-muted-foreground text-xs">Just now</p>
								</div>
							</div>

							{/* Acknowledge button */}
							<button
								className="acknowledge-button relative mt-4 w-full animate-tap-gesture overflow-hidden rounded-lg bg-primary py-2 font-medium text-primary-foreground text-sm"
								type="button"
							>
								<span className="relative z-10">Acknowledge</span>
								<div className="tap-ripple absolute inset-0 scale-0 rounded-full bg-white/20" />
							</button>
						</div>
					</div>

					{/* Resolved state - appears after acknowledge */}
					<div className="resolved-state animate-check-appear">
						<div className="absolute inset-0 flex items-center justify-center bg-background/80">
							<div className="text-center">
								<div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-status-success/10">
									<Check className="h-8 w-8 text-status-success" />
								</div>
								<p className="font-medium text-sm">Alert Acknowledged</p>
								<p className="mt-1 text-muted-foreground text-xs">
									Escalation stopped
								</p>
							</div>
						</div>
					</div>
				</div>
			</div>

			{/* Subtle glow effect */}
			<div className="absolute -inset-4 -z-10 rounded-[3rem] bg-purple-500/5 blur-xl" />
		</div>
	);
}
