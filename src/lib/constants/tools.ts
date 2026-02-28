import type { LucideIcon } from "lucide-react";
import {
	AlertTriangle,
	BookOpen,
	Calculator,
	Calendar,
	ClipboardList,
	FileText,
	Gauge,
	Shield,
} from "lucide-react";

export interface Tool {
	slug: string;
	title: string;
	shortDescription: string;
	keywords: string[];
	icon: LucideIcon;
	href: string;
}

export const tools: Tool[] = [
	{
		slug: "sla-uptime-calculator",
		title: "SLA & Uptime Calculator",
		shortDescription:
			"Calculate allowed downtime for any SLA target. See uptime percentages, error budgets, and nines comparisons.",
		keywords: ["SLA calculator", "uptime calculator", "downtime calculator"],
		icon: Calculator,
		href: "/tools/sla-uptime-calculator",
	},
	{
		slug: "incident-response-plan-generator",
		title: "Incident Response Plan Generator",
		shortDescription:
			"Generate a complete incident response plan tailored to your organization with severity levels, roles, and communication channels.",
		keywords: ["incident response plan", "IRP template"],
		icon: Shield,
		href: "/tools/incident-response-plan-generator",
	},
	{
		slug: "incident-severity-matrix",
		title: "Incident Severity Matrix Builder",
		shortDescription:
			"Build a color-coded severity matrix with custom levels, response times, and escalation criteria.",
		keywords: ["incident severity levels", "severity matrix"],
		icon: AlertTriangle,
		href: "/tools/incident-severity-matrix",
	},
	{
		slug: "runbook-template-generator",
		title: "Runbook Template Generator",
		shortDescription:
			"Create step-by-step runbooks for your services with rollback procedures and troubleshooting guides.",
		keywords: ["runbook template", "operations runbook"],
		icon: BookOpen,
		href: "/tools/runbook-template-generator",
	},
	{
		slug: "incident-management-template",
		title: "Incident Management Template",
		shortDescription:
			"Generate a full incident management workflow covering detection, triage, response, resolution, and postmortem.",
		keywords: ["incident management template", "incident workflow"],
		icon: ClipboardList,
		href: "/tools/incident-management-template",
	},
	{
		slug: "mttr-calculator",
		title: "MTTR Calculator",
		shortDescription:
			"Calculate Mean Time to Resolve, Acknowledge, and Between Failures from your incident data.",
		keywords: ["MTTR calculator", "MTTA calculator"],
		icon: Gauge,
		href: "/tools/mttr-calculator",
	},
	{
		slug: "on-call-schedule-generator",
		title: "On-Call Schedule Generator",
		shortDescription:
			"Build fair on-call rotations for your team with weekly or daily shifts and holiday exclusions.",
		keywords: ["on-call schedule", "on-call rotation generator"],
		icon: Calendar,
		href: "/tools/on-call-schedule-generator",
	},
	{
		slug: "error-budget-calculator",
		title: "Error Budget Calculator",
		shortDescription:
			"Calculate your SLO error budget, burn rate, and exhaustion forecast to manage reliability targets.",
		keywords: ["error budget calculator", "SLO calculator"],
		icon: FileText,
		href: "/tools/error-budget-calculator",
	},
];
