"use client";

import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { logger } from "@/lib/logger";
import { authClient } from "@/server/better-auth/client";

export function SubscriptionManager() {
	const { data: session } = authClient.useSession();
	const activeOrgId = session?.session?.activeOrganizationId;
	const [subscriptionStatus, setSubscriptionStatus] = useState<{
		hasAccess: boolean;
		isTrialing: boolean;
		daysLeftInTrial: number | null;
		requiresUpgrade: boolean;
		plan: string | null;
	} | null>(null);

	useEffect(() => {
		if (!activeOrgId) return;

		const fetchStatus = async () => {
			try {
				const result = await authClient.customer.subscriptions.list({
					query: {
						referenceId: activeOrgId,
					},
				});

				const activeSub = result.data?.items?.[0];
				if (activeSub) {
					setSubscriptionStatus({
						hasAccess:
							activeSub.status === "active" || activeSub.status === "trialing",
						isTrialing: activeSub.status === "trialing",
						daysLeftInTrial: activeSub.trial_end
							? Math.ceil(
									(new Date(activeSub.trial_end).getTime() - Date.now()) /
										(1000 * 60 * 60 * 24),
								)
							: null,
						requiresUpgrade: false,
						plan: activeSub.product?.name?.toLowerCase() ?? null,
					});
				} else {
					setSubscriptionStatus({
						hasAccess: false,
						isTrialing: false,
						daysLeftInTrial: null,
						requiresUpgrade: true,
						plan: null,
					});
				}
			} catch {
				setSubscriptionStatus({
					hasAccess: false,
					isTrialing: false,
					daysLeftInTrial: null,
					requiresUpgrade: true,
					plan: null,
				});
			}
		};

		fetchStatus();
	}, [activeOrgId]);

	const handleUpgrade = async (slug: "basic" | "pro") => {
		if (!activeOrgId) {
			logger.error("No active organization");
			return;
		}

		try {
			const result = await authClient.checkout({
				slug,
				referenceId: activeOrgId,
			});

			if (result.data?.url) {
				window.location.href = result.data.url;
			}
		} catch (error) {
			logger.error("Checkout error:", error);
		}
	};

	const handleBillingPortal = async () => {
		if (!activeOrgId) return;

		try {
			const result = await authClient.customer.portal({
				referenceId: activeOrgId,
			});

			if (result.data?.url) {
				window.open(result.data.url, "_blank");
			}
		} catch (error) {
			logger.error("Portal error:", error);
		}
	};

	if (!session?.session) {
		return null;
	}

	// Trial status banner
	const trialProgress =
		subscriptionStatus?.daysLeftInTrial !== null &&
		subscriptionStatus?.daysLeftInTrial !== undefined
			? ((30 - subscriptionStatus.daysLeftInTrial) / 30) * 100
			: 0;

	return (
		<div className="space-y-6">
			{/* Trial Status Banner */}
			{subscriptionStatus?.isTrialing && subscriptionStatus.daysLeftInTrial && (
				<Alert className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950">
					<Clock className="h-4 w-4" />
					<AlertDescription className="ml-2">
						<div className="space-y-2">
							<p className="font-medium">
								You have {subscriptionStatus.daysLeftInTrial} days left in your
								trial
							</p>
							<Progress className="h-2" value={trialProgress} />
							<p className="text-muted-foreground text-sm">
								Subscribe now to continue using IRM Alerts after your trial ends
							</p>
						</div>
					</AlertDescription>
				</Alert>
			)}

			{/* Trial Expired Warning */}
			{subscriptionStatus?.requiresUpgrade &&
				!subscriptionStatus.isTrialing && (
					<Alert
						className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950"
						variant="destructive"
					>
						<AlertTriangle className="h-4 w-4" />
						<AlertDescription className="ml-2">
							<p className="font-medium">Your trial has expired</p>
							<p className="text-sm">
								Choose a plan below to continue using IRM Alerts
							</p>
						</AlertDescription>
					</Alert>
				)}

			{/* No Subscription - Start Trial */}
			{!subscriptionStatus?.hasAccess &&
				!subscriptionStatus?.isTrialing &&
				subscriptionStatus?.plan === null && (
					<Card>
						<CardHeader>
							<CardTitle>Start Your Free Trial</CardTitle>
							<CardDescription>
								Get 30 days of full access to all features. No credit card
								required to start.
							</CardDescription>
						</CardHeader>
						<CardContent>
							<p className="mb-4 text-muted-foreground text-sm">
								Choose a plan to start your trial:
							</p>
						</CardContent>
					</Card>
				)}

			<Card>
				<CardHeader>
					<CardTitle>Subscription Plans</CardTitle>
					<CardDescription>
						Choose the plan that works best for your organization
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="grid gap-4 md:grid-cols-2">
						{/* Basic Plan */}
						<Card className="relative">
							<CardHeader>
								<div className="flex items-center justify-between">
									<CardTitle>Basic</CardTitle>
									{subscriptionStatus?.plan === "basic" && (
										<Badge variant="default">
											<CheckCircle2 className="mr-1 h-3 w-3" />
											Current Plan
										</Badge>
									)}
								</div>
								<CardDescription>Perfect for small teams</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="space-y-4">
									<div>
										<div className="font-bold text-3xl">$19</div>
										<p className="text-muted-foreground text-sm">per month</p>
									</div>
									<ul className="space-y-2 text-sm">
										<li className="flex items-start">
											<CheckCircle2 className="mr-2 h-4 w-4 text-green-500" />
											<span>Up to 100 alerts per month</span>
										</li>
										<li className="flex items-start">
											<CheckCircle2 className="mr-2 h-4 w-4 text-green-500" />
											<span>5 notification targets</span>
										</li>
										<li className="flex items-start">
											<CheckCircle2 className="mr-2 h-4 w-4 text-green-500" />
											<span>Email & Webhook notifications</span>
										</li>
										<li className="flex items-start">
											<CheckCircle2 className="mr-2 h-4 w-4 text-green-500" />
											<span>30-day delivery history</span>
										</li>
									</ul>
									{subscriptionStatus?.plan !== "basic" && (
										<Button
											className="w-full"
											onClick={() => handleUpgrade("basic")}
										>
											{subscriptionStatus?.plan === null
												? "Start Free Trial"
												: "Upgrade to Basic"}
										</Button>
									)}
								</div>
							</CardContent>
						</Card>

						{/* Pro Plan */}
						<Card className="relative border-primary">
							<div className="absolute -top-3 left-1/2 -translate-x-1/2">
								<Badge className="bg-primary">Most Popular</Badge>
							</div>
							<CardHeader>
								<div className="flex items-center justify-between">
									<CardTitle>Pro</CardTitle>
									{subscriptionStatus?.plan === "pro" && (
										<Badge variant="default">
											<CheckCircle2 className="mr-1 h-3 w-3" />
											Current Plan
										</Badge>
									)}
								</div>
								<CardDescription>For growing organizations</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="space-y-4">
									<div>
										<div className="font-bold text-3xl">$49</div>
										<p className="text-muted-foreground text-sm">per month</p>
									</div>
									<ul className="space-y-2 text-sm">
										<li className="flex items-start">
											<CheckCircle2 className="mr-2 h-4 w-4 text-green-500" />
											<span>Unlimited alerts</span>
										</li>
										<li className="flex items-start">
											<CheckCircle2 className="mr-2 h-4 w-4 text-green-500" />
											<span>Unlimited notification targets</span>
										</li>
										<li className="flex items-start">
											<CheckCircle2 className="mr-2 h-4 w-4 text-green-500" />
											<span>
												All notification types (Email, Slack, WebPush)
											</span>
										</li>
										<li className="flex items-start">
											<CheckCircle2 className="mr-2 h-4 w-4 text-green-500" />
											<span>Unlimited delivery history</span>
										</li>
										<li className="flex items-start">
											<CheckCircle2 className="mr-2 h-4 w-4 text-green-500" />
											<span>Priority support</span>
										</li>
									</ul>
									{subscriptionStatus?.plan !== "pro" && (
										<Button
											className="w-full"
											onClick={() => handleUpgrade("pro")}
										>
											{subscriptionStatus?.plan === null
												? "Start Free Trial"
												: "Upgrade to Pro"}
										</Button>
									)}
								</div>
							</CardContent>
						</Card>
					</div>
				</CardContent>
			</Card>

			{/* Billing Portal Access */}
			{subscriptionStatus?.hasAccess && (
				<Card>
					<CardHeader>
						<CardTitle>Manage Billing</CardTitle>
						<CardDescription>
							Update payment methods, view invoices, and manage your
							subscription
						</CardDescription>
					</CardHeader>
					<CardContent>
						<Button onClick={handleBillingPortal}>Manage Billing</Button>
					</CardContent>
				</Card>
			)}
		</div>
	);
}
