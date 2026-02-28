"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useReducer } from "react";
import { ExportButton } from "@/app/(public)/tools/_components/export-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SeverityLevel {
	name: string;
	criteria: string;
}

interface PlanState {
	step: number;
	companyName: string;
	teamSize: string;
	industry: string;
	severityCount: number;
	severityLevels: SeverityLevel[];
	channels: string[];
	roles: {
		incidentCommander: boolean;
		communicationsLead: boolean;
		technicalLead: boolean;
	};
}

type PlanAction =
	| { type: "SET_STEP"; step: number }
	| { type: "SET_COMPANY_NAME"; value: string }
	| { type: "SET_TEAM_SIZE"; value: string }
	| { type: "SET_INDUSTRY"; value: string }
	| { type: "SET_SEVERITY_COUNT"; count: number }
	| { type: "SET_SEVERITY_NAME"; index: number; value: string }
	| { type: "SET_SEVERITY_CRITERIA"; index: number; value: string }
	| { type: "TOGGLE_CHANNEL"; channel: string }
	| { type: "TOGGLE_ROLE"; role: keyof PlanState["roles"] };

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const TEAM_SIZES = ["1-5", "6-20", "21-50", "51-200", "200+"] as const;

const INDUSTRIES = [
	"SaaS/Technology",
	"E-commerce",
	"Finance",
	"Healthcare",
	"Media",
	"Other",
] as const;

const CHANNELS = [
	"Slack",
	"Email",
	"Phone/SMS",
	"Status Page",
	"NearIRM",
] as const;

const DEFAULT_SEVERITY_NAMES: Record<number, string[]> = {
	3: ["Critical", "Major", "Minor"],
	4: ["Critical", "Major", "Moderate", "Minor"],
	5: ["Critical", "Major", "Moderate", "Minor", "Informational"],
};

const STEP_LABELS = [
	"Organization",
	"Severity Levels",
	"Communication",
	"Roles",
	"Review & Export",
] as const;

const TOTAL_STEPS = STEP_LABELS.length;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildSeverityLevels(count: number): SeverityLevel[] {
	const names = DEFAULT_SEVERITY_NAMES[count] ?? [];
	return Array.from({ length: count }, (_, i) => ({
		name: names[i] ?? `Level ${i + 1}`,
		criteria: "",
	}));
}

// ---------------------------------------------------------------------------
// Reducer
// ---------------------------------------------------------------------------

const initialState: PlanState = {
	step: 1,
	companyName: "",
	teamSize: "",
	industry: "",
	severityCount: 4,
	severityLevels: buildSeverityLevels(4),
	channels: [],
	roles: {
		incidentCommander: true,
		communicationsLead: true,
		technicalLead: true,
	},
};

function reducer(state: PlanState, action: PlanAction): PlanState {
	switch (action.type) {
		case "SET_STEP":
			return { ...state, step: action.step };
		case "SET_COMPANY_NAME":
			return { ...state, companyName: action.value };
		case "SET_TEAM_SIZE":
			return { ...state, teamSize: action.value };
		case "SET_INDUSTRY":
			return { ...state, industry: action.value };
		case "SET_SEVERITY_COUNT": {
			return {
				...state,
				severityCount: action.count,
				severityLevels: buildSeverityLevels(action.count),
			};
		}
		case "SET_SEVERITY_NAME": {
			const levels = [...state.severityLevels];
			const existing = levels[action.index];
			if (existing) {
				levels[action.index] = { ...existing, name: action.value };
			}
			return { ...state, severityLevels: levels };
		}
		case "SET_SEVERITY_CRITERIA": {
			const levels = [...state.severityLevels];
			const existing = levels[action.index];
			if (existing) {
				levels[action.index] = { ...existing, criteria: action.value };
			}
			return { ...state, severityLevels: levels };
		}
		case "TOGGLE_CHANNEL": {
			const channels = state.channels.includes(action.channel)
				? state.channels.filter((c) => c !== action.channel)
				: [...state.channels, action.channel];
			return { ...state, channels };
		}
		case "TOGGLE_ROLE":
			return {
				...state,
				roles: { ...state.roles, [action.role]: !state.roles[action.role] },
			};
		default:
			return state;
	}
}

// ---------------------------------------------------------------------------
// Markdown generation
// ---------------------------------------------------------------------------

function generateMarkdown(state: PlanState): string {
	const date = new Date().toLocaleDateString("en-US", {
		year: "numeric",
		month: "long",
		day: "numeric",
	});
	const orgName = state.companyName || "Your Organization";

	const lines: string[] = [
		`# Incident Response Plan — ${orgName}`,
		"",
		`> Generated on ${date}`,
		`> Team size: ${state.teamSize || "N/A"} | Industry: ${state.industry || "N/A"}`,
		"",
		"---",
		"",
		"## 1. Severity Levels",
		"",
		"| Level | Name | Criteria |",
		"|-------|------|----------|",
	];

	for (let i = 0; i < state.severityLevels.length; i++) {
		const level = state.severityLevels[i];
		if (level) {
			lines.push(
				`| ${i + 1} | ${level.name} | ${level.criteria || "_Not defined_"} |`,
			);
		}
	}

	lines.push("", "---", "", "## 2. Roles & Responsibilities", "");

	if (state.roles.incidentCommander) {
		lines.push(
			"### Incident Commander",
			"",
			"- Owns the incident lifecycle from detection to resolution",
			"- Coordinates cross-functional response efforts",
			"- Makes escalation and communication decisions",
			"- Declares incident resolved and initiates post-incident review",
			"",
		);
	}

	if (state.roles.communicationsLead) {
		lines.push(
			"### Communications Lead",
			"",
			"- Manages internal and external stakeholder updates",
			"- Publishes status page updates and customer notifications",
			"- Coordinates with support and public relations teams",
			"- Documents the timeline of communications during the incident",
			"",
		);
	}

	if (state.roles.technicalLead) {
		lines.push(
			"### Technical Lead",
			"",
			"- Leads root cause investigation and debugging",
			"- Coordinates engineering response and code changes",
			"- Implements and validates the fix or mitigation",
			"- Provides technical input for the post-incident review",
			"",
		);
	}

	lines.push("---", "", "## 3. Communication Plan", "");

	if (state.channels.length > 0) {
		lines.push("### Active Channels", "");
		for (const channel of state.channels) {
			lines.push(`- **${channel}**`);
		}
		lines.push("");
	} else {
		lines.push("_No communication channels selected._", "");
	}

	lines.push(
		"### Communication Cadence",
		"",
		"| Severity | Initial Notification | Update Frequency |",
		"|----------|---------------------|-----------------|",
	);

	for (const level of state.severityLevels) {
		const isHighSev =
			level.name.toLowerCase().includes("critical") ||
			level.name.toLowerCase().includes("major");
		lines.push(
			`| ${level.name} | Immediately | ${isHighSev ? "Every 15–30 minutes" : "Every 1–2 hours"} |`,
		);
	}

	lines.push(
		"",
		"---",
		"",
		"## 4. Escalation Procedures",
		"",
		"| Step | Action | Timeframe |",
		"|------|--------|-----------|",
		"| 1 | On-call engineer acknowledges the alert | Within 5 minutes |",
		"| 2 | Initial triage and severity assessment | Within 15 minutes |",
		"| 3 | Escalate to Incident Commander if unresolved | Within 30 minutes |",
		"| 4 | Engage additional teams as needed | As determined by IC |",
		"| 5 | Executive notification for critical incidents | Within 1 hour |",
		"",
		"---",
		"",
		"## 5. Post-Incident Review Checklist",
		"",
		"- [ ] Schedule a blameless post-incident review within 48 hours",
		"- [ ] Document the incident timeline (detection, response, resolution)",
		"- [ ] Identify root cause and contributing factors",
		"- [ ] List action items with owners and due dates",
		"- [ ] Update runbooks and playbooks based on lessons learned",
		"- [ ] Review and update this incident response plan if needed",
		"- [ ] Share findings with the broader team",
	);

	return lines.join("\n");
}

// ---------------------------------------------------------------------------
// Step indicator
// ---------------------------------------------------------------------------

function StepIndicator({ currentStep }: { currentStep: number }) {
	return (
		<div className="mb-8 flex items-center justify-center gap-2">
			{STEP_LABELS.map((label, i) => {
				const stepNum = i + 1;
				const isActive = stepNum === currentStep;
				const isComplete = stepNum < currentStep;

				return (
					<div className="flex items-center gap-2" key={label}>
						{i > 0 && (
							<div
								className={`h-px w-6 sm:w-10 ${isComplete ? "bg-primary" : "bg-border"}`}
							/>
						)}
						<div className="flex flex-col items-center gap-1">
							<div
								className={`flex size-8 items-center justify-center rounded-full font-medium text-xs transition-colors ${
									isActive
										? "bg-primary text-primary-foreground"
										: isComplete
											? "bg-primary/20 text-primary"
											: "bg-muted text-muted-foreground"
								}`}
							>
								{stepNum}
							</div>
							<span className="hidden text-muted-foreground text-xs sm:block">
								{label}
							</span>
						</div>
					</div>
				);
			})}
		</div>
	);
}

// ---------------------------------------------------------------------------
// Step components
// ---------------------------------------------------------------------------

function StepOrganization({
	state,
	dispatch,
}: {
	state: PlanState;
	dispatch: React.Dispatch<PlanAction>;
}) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>Organization Details</CardTitle>
			</CardHeader>
			<CardContent className="space-y-6">
				<div className="space-y-2">
					<Label htmlFor="company-name">Company Name</Label>
					<Input
						id="company-name"
						onChange={(e) =>
							dispatch({ type: "SET_COMPANY_NAME", value: e.target.value })
						}
						placeholder="Acme Inc."
						value={state.companyName}
					/>
				</div>

				<div className="space-y-2">
					<Label htmlFor="team-size">Team Size</Label>
					<Select
						onValueChange={(value) =>
							dispatch({ type: "SET_TEAM_SIZE", value })
						}
						value={state.teamSize}
					>
						<SelectTrigger id="team-size">
							<SelectValue placeholder="Select team size" />
						</SelectTrigger>
						<SelectContent>
							{TEAM_SIZES.map((size) => (
								<SelectItem key={size} value={size}>
									{size}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>

				<div className="space-y-2">
					<Label htmlFor="industry">Industry</Label>
					<Select
						onValueChange={(value) => dispatch({ type: "SET_INDUSTRY", value })}
						value={state.industry}
					>
						<SelectTrigger id="industry">
							<SelectValue placeholder="Select industry" />
						</SelectTrigger>
						<SelectContent>
							{INDUSTRIES.map((industry) => (
								<SelectItem key={industry} value={industry}>
									{industry}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			</CardContent>
		</Card>
	);
}

function StepSeverityLevels({
	state,
	dispatch,
}: {
	state: PlanState;
	dispatch: React.Dispatch<PlanAction>;
}) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>Severity Levels</CardTitle>
			</CardHeader>
			<CardContent className="space-y-6">
				<div className="space-y-2">
					<Label htmlFor="severity-count">Number of Levels</Label>
					<Select
						onValueChange={(value) =>
							dispatch({ type: "SET_SEVERITY_COUNT", count: Number(value) })
						}
						value={String(state.severityCount)}
					>
						<SelectTrigger id="severity-count">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="3">3 Levels</SelectItem>
							<SelectItem value="4">4 Levels</SelectItem>
							<SelectItem value="5">5 Levels</SelectItem>
						</SelectContent>
					</Select>
				</div>

				<div className="space-y-4">
					{state.severityLevels.map((level, i) => (
						<div
							className="space-y-3 rounded-lg border p-4"
							key={`severity-${String(i)}`}
						>
							<div className="space-y-2">
								<Label htmlFor={`severity-name-${String(i)}`}>
									Level {i + 1} Name
								</Label>
								<Input
									id={`severity-name-${String(i)}`}
									onChange={(e) =>
										dispatch({
											type: "SET_SEVERITY_NAME",
											index: i,
											value: e.target.value,
										})
									}
									placeholder={`e.g. Severity ${i + 1}`}
									value={level.name}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor={`severity-criteria-${String(i)}`}>
									Criteria
								</Label>
								<Textarea
									id={`severity-criteria-${String(i)}`}
									onChange={(e) =>
										dispatch({
											type: "SET_SEVERITY_CRITERIA",
											index: i,
											value: e.target.value,
										})
									}
									placeholder="Describe when this severity level applies..."
									rows={2}
									value={level.criteria}
								/>
							</div>
						</div>
					))}
				</div>
			</CardContent>
		</Card>
	);
}

function StepChannels({
	state,
	dispatch,
}: {
	state: PlanState;
	dispatch: React.Dispatch<PlanAction>;
}) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>Communication Channels</CardTitle>
			</CardHeader>
			<CardContent>
				<p className="mb-4 text-muted-foreground text-sm">
					Select the channels your team uses during incidents.
				</p>
				<div className="space-y-4">
					{CHANNELS.map((channel) => (
						<div className="flex items-center gap-3" key={channel}>
							<Checkbox
								checked={state.channels.includes(channel)}
								id={`channel-${channel}`}
								onCheckedChange={() =>
									dispatch({ type: "TOGGLE_CHANNEL", channel })
								}
							/>
							<Label
								className="cursor-pointer font-normal"
								htmlFor={`channel-${channel}`}
							>
								{channel}
							</Label>
						</div>
					))}
				</div>
			</CardContent>
		</Card>
	);
}

function StepRoles({
	state,
	dispatch,
}: {
	state: PlanState;
	dispatch: React.Dispatch<PlanAction>;
}) {
	const roles: {
		key: keyof PlanState["roles"];
		label: string;
		description: string;
	}[] = [
		{
			key: "incidentCommander",
			label: "Incident Commander",
			description:
				"Owns the incident lifecycle and coordinates cross-functional response.",
		},
		{
			key: "communicationsLead",
			label: "Communications Lead",
			description:
				"Manages stakeholder updates, status page, and customer notifications.",
		},
		{
			key: "technicalLead",
			label: "Technical Lead",
			description:
				"Leads root cause investigation, debugging, and engineering response.",
		},
	];

	return (
		<Card>
			<CardHeader>
				<CardTitle>Roles & Responsibilities</CardTitle>
			</CardHeader>
			<CardContent>
				<p className="mb-4 text-muted-foreground text-sm">
					Toggle roles to include in your incident response plan.
				</p>
				<div className="space-y-6">
					{roles.map((role) => (
						<div
							className="flex items-start justify-between gap-4"
							key={role.key}
						>
							<div className="space-y-1">
								<Label className="text-base" htmlFor={`role-${role.key}`}>
									{role.label}
								</Label>
								<p className="text-muted-foreground text-sm">
									{role.description}
								</p>
							</div>
							<Switch
								checked={state.roles[role.key]}
								id={`role-${role.key}`}
								onCheckedChange={() =>
									dispatch({ type: "TOGGLE_ROLE", role: role.key })
								}
							/>
						</div>
					))}
				</div>
			</CardContent>
		</Card>
	);
}

function StepReview({ state }: { state: PlanState }) {
	const markdown = generateMarkdown(state);

	return (
		<Card>
			<CardHeader>
				<div className="flex items-center justify-between">
					<CardTitle>Review & Export</CardTitle>
					<ExportButton
						content={markdown}
						filename={`incident-response-plan-${state.companyName ? state.companyName.toLowerCase().replace(/\s+/g, "-") : "template"}`}
					/>
				</div>
			</CardHeader>
			<CardContent>
				<pre className="max-h-[600px] overflow-auto rounded-lg border bg-muted/50 p-4 font-mono text-sm leading-relaxed">
					<code>{markdown}</code>
				</pre>
			</CardContent>
		</Card>
	);
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function PlanGenerator() {
	const [state, dispatch] = useReducer(reducer, initialState);

	const goNext = () =>
		dispatch({ type: "SET_STEP", step: Math.min(state.step + 1, TOTAL_STEPS) });
	const goPrev = () =>
		dispatch({ type: "SET_STEP", step: Math.max(state.step - 1, 1) });

	return (
		<div>
			<StepIndicator currentStep={state.step} />

			{state.step === 1 && (
				<StepOrganization dispatch={dispatch} state={state} />
			)}
			{state.step === 2 && (
				<StepSeverityLevels dispatch={dispatch} state={state} />
			)}
			{state.step === 3 && <StepChannels dispatch={dispatch} state={state} />}
			{state.step === 4 && <StepRoles dispatch={dispatch} state={state} />}
			{state.step === 5 && <StepReview state={state} />}

			<div className="mt-6 flex justify-between">
				<Button disabled={state.step === 1} onClick={goPrev} variant="outline">
					<ChevronLeft className="mr-2 size-4" />
					Previous
				</Button>
				{state.step < TOTAL_STEPS && (
					<Button onClick={goNext}>
						Next
						<ChevronRight className="ml-2 size-4" />
					</Button>
				)}
			</div>
		</div>
	);
}
