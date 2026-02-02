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
				<span className={!isAnnual ? "font-semibold" : "text-muted-foreground"}>
					Monthly
				</span>
				<Switch
					aria-label="Toggle billing period"
					checked={isAnnual}
					onCheckedChange={setIsAnnual}
				/>
				<span className={isAnnual ? "font-semibold" : "text-muted-foreground"}>
					Annual
				</span>
				{isAnnual && (
					<span className="rounded-full bg-green-500/10 px-2 py-1 font-medium text-green-600 text-sm">
						Save {PRICING.savings}%
					</span>
				)}
			</div>

			{/* Price display with smooth transition */}
			<div className="text-center">
				<div className="transition-all duration-300">
					<span className="font-bold text-6xl">${displayPrice}</span>
					<span className="text-2xl text-muted-foreground">
						/{billingPeriod}
					</span>
				</div>
				{isAnnual && (
					<p className="mt-2 text-muted-foreground text-sm">
						${PRICING.monthly}/month billed annually
					</p>
				)}
			</div>
		</div>
	);
}
