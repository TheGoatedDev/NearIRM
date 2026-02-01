"use client";

import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { PRICING } from "@/lib/pricing";

export function PricingToggle() {
	const [isAnnual, setIsAnnual] = useState(true);

	const displayPrice = isAnnual ? PRICING.annual : PRICING.monthly;
	const billingPeriod = isAnnual ? "year" : "month";

	return (
		<div className="space-y-8">
			{/* Toggle */}
			<div className="flex items-center justify-center gap-4">
				<span
					className={!isAnnual ? "font-semibold" : "text-muted-foreground"}
				>
					Monthly
				</span>
				<Switch
					checked={isAnnual}
					onCheckedChange={setIsAnnual}
					aria-label="Toggle billing period"
				/>
				<span
					className={isAnnual ? "font-semibold" : "text-muted-foreground"}
				>
					Annual
				</span>
				{isAnnual && (
					<span className="text-sm bg-green-500/10 text-green-600 px-2 py-1 rounded-full font-medium">
						Save {PRICING.savings}%
					</span>
				)}
			</div>

			{/* Price display with smooth transition */}
			<div className="text-center">
				<div className="transition-all duration-300">
					<span className="text-6xl font-bold">${displayPrice}</span>
					<span className="text-2xl text-muted-foreground">/{billingPeriod}</span>
				</div>
				{isAnnual && (
					<p className="text-sm text-muted-foreground mt-2">
						${PRICING.monthly}/month billed annually
					</p>
				)}
			</div>
		</div>
	);
}
