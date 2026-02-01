export const PRICING = {
	monthly: 29,
	annual: 290,
	get savings() {
		return Math.round((1 - this.annual / (this.monthly * 12)) * 100);
	},
} as const;
