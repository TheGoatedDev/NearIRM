"use client";

import { CheckCircle2, Sparkles } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";

export default function WelcomeProPage() {
	return (
		<div className="flex min-h-[calc(100vh-12rem)] items-center justify-center">
			<Card className="w-full max-w-2xl">
				<CardHeader className="text-center">
					<div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
						<CheckCircle2 className="h-10 w-10 text-green-600 dark:text-green-400" />
					</div>
					<CardTitle className="flex items-center justify-center gap-2 text-3xl">
						<Sparkles className="h-6 w-6 text-primary" />
						Welcome to Pro!
						<Sparkles className="h-6 w-6 text-primary" />
					</CardTitle>
					<CardDescription className="text-base">
						Your subscription has been activated successfully
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-6">
					<div className="space-y-4">
						<h3 className="font-semibold text-lg">
							You now have access to:
						</h3>
						<ul className="space-y-3">
							<li className="flex items-start gap-3">
								<CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-500" />
								<div>
									<p className="font-medium">Unlimited Alerts</p>
									<p className="text-muted-foreground text-sm">
										Send as many alerts as you need without any restrictions
									</p>
								</div>
							</li>
							<li className="flex items-start gap-3">
								<CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-500" />
								<div>
									<p className="font-medium">Unlimited Notification Targets</p>
									<p className="text-muted-foreground text-sm">
										Route alerts to as many team members as needed
									</p>
								</div>
							</li>
							<li className="flex items-start gap-3">
								<CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-500" />
								<div>
									<p className="font-medium">All Notification Types</p>
									<p className="text-muted-foreground text-sm">
										Email, Slack, and WebPush notifications included
									</p>
								</div>
							</li>
							<li className="flex items-start gap-3">
								<CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-500" />
								<div>
									<p className="font-medium">Unlimited Delivery History</p>
									<p className="text-muted-foreground text-sm">
										Access your complete alert history without any time limits
									</p>
								</div>
							</li>
							<li className="flex items-start gap-3">
								<CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-500" />
								<div>
									<p className="font-medium">Priority Support</p>
									<p className="text-muted-foreground text-sm">
										Get faster response times from our support team
									</p>
								</div>
							</li>
						</ul>
					</div>

					<div className="flex flex-col gap-3 pt-4 sm:flex-row">
						<Button asChild className="flex-1" size="lg">
							<Link href="/dashboard">Go to Dashboard</Link>
						</Button>
						<Button
							asChild
							className="flex-1"
							size="lg"
							variant="outline"
						>
							<Link href="/dashboard/settings/organization">
								View Billing Details
							</Link>
						</Button>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
