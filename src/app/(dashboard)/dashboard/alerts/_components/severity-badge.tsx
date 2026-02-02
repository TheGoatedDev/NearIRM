"use client";

import { AlertCircle, AlertTriangle, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";

type AlertSeverity = "critical" | "high" | "medium" | "low" | "info";

const severityConfig = {
	critical: {
		variant: "destructive" as const,
		icon: AlertTriangle,
		label: "Critical",
	},
	high: {
		variant: "destructive" as const,
		icon: AlertCircle,
		label: "High",
	},
	medium: {
		variant: "outline" as const,
		icon: AlertCircle,
		label: "Medium",
	},
	low: {
		variant: "secondary" as const,
		icon: Info,
		label: "Low",
	},
	info: {
		variant: "secondary" as const,
		icon: Info,
		label: "Info",
	},
};

interface SeverityBadgeProps {
	severity: AlertSeverity;
}

export function SeverityBadge({ severity }: SeverityBadgeProps) {
	const config = severityConfig[severity];
	const Icon = config.icon;

	return (
		<Badge className="gap-1" variant={config.variant}>
			<Icon className="size-3" />
			{config.label}
		</Badge>
	);
}
