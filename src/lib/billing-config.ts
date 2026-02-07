export const BILLING_CONFIG = {
	trialDays: 14,
	planName: "NearIRM Pro",
	intervals: {
		monthly: { slug: "monthly", label: "Monthly" },
		yearly: { slug: "yearly", label: "Yearly" },
	},
} as const;
