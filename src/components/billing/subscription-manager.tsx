"use client";

import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { authClient } from "@/server/better-auth/client";

export function SubscriptionManager() {
	const { data: session } = authClient.useSession();
	const activeOrgId = session?.session?.activeOrganizationId;

	const handleUpgrade = async (plan: string) => {
		if (!activeOrgId) {
			console.error("No active organization");
			return;
		}

		try {
			const result = await authClient.subscription.upgrade({
				plan,
				customerType: "organization",
				referenceId: activeOrgId,
				successUrl: `${window.location.origin}/dashboard?success=true`,
				cancelUrl: `${window.location.origin}/pricing`,
			});

			// Redirect to Stripe Checkout
			if (result.data?.url) {
				window.location.href = result.data.url;
			}
		} catch (error) {
			console.error("Upgrade error:", error);
		}
	};

	const handleBillingPortal = async () => {
		if (!activeOrgId) {
			console.error("No active organization");
			return;
		}

		try {
			const result = await authClient.subscription.billingPortal({
				customerType: "organization",
				referenceId: activeOrgId,
				returnUrl: `${window.location.origin}/settings/billing`,
			});

			if (result.data?.url) {
				window.location.href = result.data.url;
			}
		} catch (error) {
			console.error("Billing portal error:", error);
		}
	};

	if (!session?.session) {
		return null;
	}

	return (
		<div className="space-y-6">
			<Card>
				<CardHeader>
					<CardTitle>Subscription Plans</CardTitle>
					<CardDescription>
						Choose the plan that works best for your organization
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="grid gap-4 md:grid-cols-3">
						{/* Free Plan */}
						<Card>
							<CardHeader>
								<CardTitle>Free</CardTitle>
								<CardDescription>Perfect for getting started</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="font-bold text-3xl">$0</div>
								<p className="text-muted-foreground text-sm">per month</p>
								<Button className="mt-4 w-full" disabled variant="outline">
									Current Plan
								</Button>
							</CardContent>
						</Card>

						{/* Pro Plan */}
						<Card>
							<CardHeader>
								<CardTitle>Pro</CardTitle>
								<CardDescription>For growing teams</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="font-bold text-3xl">$29</div>
								<p className="text-muted-foreground text-sm">per month</p>
								<Button
									className="mt-4 w-full"
									onClick={() => handleUpgrade("pro")}
								>
									Upgrade to Pro
								</Button>
							</CardContent>
						</Card>

						{/* Enterprise Plan */}
						<Card>
							<CardHeader>
								<CardTitle>Enterprise</CardTitle>
								<CardDescription>For large organizations</CardDescription>
							</CardHeader>
							<CardContent>
								<div className="font-bold text-3xl">$99</div>
								<p className="text-muted-foreground text-sm">per month</p>
								<Button
									className="mt-4 w-full"
									onClick={() => handleUpgrade("enterprise")}
								>
									Upgrade to Enterprise
								</Button>
							</CardContent>
						</Card>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Manage Billing</CardTitle>
					<CardDescription>
						Update payment methods, view invoices, and manage your subscription
					</CardDescription>
				</CardHeader>
				<CardContent>
					<Button onClick={handleBillingPortal}>Open Billing Portal</Button>
				</CardContent>
			</Card>
		</div>
	);
}
