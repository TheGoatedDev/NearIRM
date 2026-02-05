"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authClient } from "@/server/better-auth/client";

interface PricingCTAProps {
	className?: string;
}

export function PricingCTA({ className }: PricingCTAProps) {
	const { data: session } = authClient.useSession();
	const { data: org } = authClient.useActiveOrganization();
	const [checkoutLoading, setCheckoutLoading] = useState(false);

	const handleCheckout = async () => {
		if (!org?.id) {
			toast.error("No organization selected");
			return;
		}

		setCheckoutLoading(true);

		try {
			const result = await authClient.checkout({
				referenceId: org.id,
			});

			if (result.error) {
				toast.error(result.error.message ?? "Failed to start checkout");
				setCheckoutLoading(false);
				return;
			}

			if (result.data?.url) {
				window.location.href = result.data.url;
			}
		} catch (err) {
			const message = err instanceof Error ? err.message : "An error occurred";
			toast.error(message);
			setCheckoutLoading(false);
		}
	};

	// Unauthenticated: Show signup link
	if (!session) {
		return (
			<Button asChild className={className} size="lg">
				<Link href="/signup">Start free trial</Link>
			</Button>
		);
	}

	// Authenticated: Show checkout button
	return (
		<Button
			className={className}
			disabled={checkoutLoading}
			onClick={handleCheckout}
			size="lg"
		>
			{checkoutLoading ? "Loading..." : "Subscribe"}
		</Button>
	);
}
