"use client";

import { Bell, Check, Smartphone, AlertCircle } from "lucide-react";

export function HeroAnimation() {
	return (
		<div className="relative w-64 h-[500px] mx-auto">
			{/* Phone frame */}
			<div className="absolute inset-0 rounded-[2.5rem] border-4 border-foreground/20 bg-card shadow-2xl overflow-hidden">
				{/* Phone screen */}
				<div className="relative h-full w-full bg-gradient-to-b from-muted/50 to-background p-4">
					{/* Status bar */}
					<div className="flex items-center justify-between text-xs text-muted-foreground mb-8">
						<span>9:41</span>
						<div className="flex items-center gap-1">
							<div className="w-4 h-2 border border-current rounded-sm">
								<div className="w-3/4 h-full bg-current rounded-sm" />
							</div>
						</div>
					</div>

					{/* App header */}
					<div className="flex items-center gap-2 mb-6">
						<div className="w-8 h-8 rounded-lg bg-purple-500 flex items-center justify-center">
							<Smartphone className="w-4 h-4 text-white" />
						</div>
						<span className="font-semibold text-sm">NearIRM</span>
					</div>

					{/* Alert indicator - pulses at start of cycle */}
					<div className="phone-alert-indicator absolute top-20 right-6">
						<div className="relative">
							<Bell className="w-5 h-5 text-muted-foreground" />
							<div className="alert-dot absolute -top-1 -right-1 w-3 h-3 bg-destructive rounded-full animate-alert-pulse" />
						</div>
					</div>

					{/* Notification card - slides in */}
					<div className="notification-card animate-notification-slide">
						<div className="bg-card border border-border rounded-xl p-4 shadow-lg">
							<div className="flex items-start gap-3">
								<div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center shrink-0">
									<AlertCircle className="w-5 h-5 text-destructive" />
								</div>
								<div className="flex-1 min-w-0">
									<p className="font-medium text-sm">CPU Alert - Critical</p>
									<p className="text-xs text-muted-foreground mt-1 truncate">
										Production server at 95% capacity
									</p>
									<p className="text-xs text-muted-foreground mt-2">
										Just now
									</p>
								</div>
							</div>

							{/* Acknowledge button */}
							<button
								type="button"
								className="acknowledge-button mt-4 w-full bg-primary text-primary-foreground rounded-lg py-2 text-sm font-medium relative overflow-hidden animate-tap-gesture"
							>
								<span className="relative z-10">Acknowledge</span>
								<div className="tap-ripple absolute inset-0 bg-white/20 rounded-full scale-0" />
							</button>
						</div>
					</div>

					{/* Resolved state - appears after acknowledge */}
					<div className="resolved-state animate-check-appear">
						<div className="absolute inset-0 flex items-center justify-center bg-background/80">
							<div className="text-center">
								<div className="w-16 h-16 rounded-full bg-status-success/10 flex items-center justify-center mx-auto mb-3">
									<Check className="w-8 h-8 text-status-success" />
								</div>
								<p className="font-medium text-sm">Alert Acknowledged</p>
								<p className="text-xs text-muted-foreground mt-1">
									Escalation stopped
								</p>
							</div>
						</div>
					</div>
				</div>
			</div>

			{/* Subtle glow effect */}
			<div className="absolute -inset-4 bg-purple-500/5 rounded-[3rem] blur-xl -z-10" />
		</div>
	);
}
