"use client";

import {
	ChevronDown,
	ChevronRight,
	Eye,
	Radio,
	Search,
	Shield,
	Users,
	Wrench,
} from "lucide-react";
import { useState } from "react";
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

const MONITORING_TOOLS = [
	"APM",
	"Log Aggregation",
	"Synthetic Monitoring",
	"User Reports",
	"NearIRM Alerts",
] as const;

const POSTMORTEM_SECTIONS = [
	"Timeline",
	"Root Cause",
	"Impact",
	"Action Items",
	"Lessons Learned",
] as const;

interface TemplateState {
	phases: {
		detection: {
			enabled: boolean;
			monitoringTools: string[];
			alertThreshold: string;
		};
		triage: {
			enabled: boolean;
			triager: string;
			criteria: string;
			defaultSeverity: string;
		};
		response: {
			enabled: boolean;
			incidentCommander: string;
			communicationChannel: string;
			statusPageUpdate: boolean;
			customerCommunication: boolean;
		};
		resolution: {
			enabled: boolean;
			steps: string;
			verificationChecklist: string;
		};
		postmortem: {
			enabled: boolean;
			timelineRequired: boolean;
			blameless: boolean;
			sections: string[];
		};
	};
	roles: {
		incidentCommander: string;
		communicationsLead: string;
		technicalLead: string;
	};
	templates: {
		internalNotification: string;
		customerNotification: string;
		statusPageUpdate: string;
	};
}

const DEFAULT_STATE: TemplateState = {
	phases: {
		detection: {
			enabled: true,
			monitoringTools: ["APM", "NearIRM Alerts"],
			alertThreshold:
				"Alert when error rate exceeds 1% or p99 latency exceeds 2s for 5 consecutive minutes.",
		},
		triage: {
			enabled: true,
			triager: "On-call engineer",
			criteria:
				"Assess user impact, number of affected services, and whether revenue-generating flows are disrupted.",
			defaultSeverity: "P3",
		},
		response: {
			enabled: true,
			incidentCommander: "",
			communicationChannel: "Slack",
			statusPageUpdate: true,
			customerCommunication: false,
		},
		resolution: {
			enabled: true,
			steps:
				"1. Identify the failing component\n2. Apply mitigation (rollback, feature flag, scaling)\n3. Verify metrics return to normal\n4. Monitor for 15 minutes before declaring resolved",
			verificationChecklist:
				"- Error rates back to baseline\n- Latency within SLA thresholds\n- No ongoing alerts firing\n- Customer-facing functionality verified",
		},
		postmortem: {
			enabled: true,
			timelineRequired: true,
			blameless: true,
			sections: [
				"Timeline",
				"Root Cause",
				"Impact",
				"Action Items",
				"Lessons Learned",
			],
		},
	},
	roles: {
		incidentCommander: "",
		communicationsLead: "",
		technicalLead: "",
	},
	templates: {
		internalNotification:
			"[INCIDENT - {{severity}}] {{title}}\n\nImpact: {{impact}}\nStatus: Investigating\nIncident Commander: {{commander}}\nChannel: {{channel}}\n\nPlease join the incident channel for updates.",
		customerNotification:
			"We are currently investigating an issue affecting {{service}}. Some users may experience {{impact}}. Our team is actively working on a resolution and we will provide updates as they become available.",
		statusPageUpdate:
			"Identified: We have identified an issue affecting {{service}}. Our engineering team is working on a fix. We will provide an update within 30 minutes.",
	},
};

function generateMarkdown(state: TemplateState): string {
	const lines: string[] = [];
	lines.push("# Incident Management Template");
	lines.push("");
	lines.push(
		`*Generated on ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}*`,
	);
	lines.push("");

	// Roles
	lines.push("## Roles & Responsibilities");
	lines.push("");
	lines.push(`| Role | Assigned To |`);
	lines.push("| --- | --- |");
	lines.push(
		`| Incident Commander | ${state.roles.incidentCommander || "TBD"} |`,
	);
	lines.push(
		`| Communications Lead | ${state.roles.communicationsLead || "TBD"} |`,
	);
	lines.push(`| Technical Lead | ${state.roles.technicalLead || "TBD"} |`);
	lines.push("");

	// Phases
	if (state.phases.detection.enabled) {
		lines.push("## Phase 1: Detection");
		lines.push("");
		lines.push("### Monitoring Tools");
		lines.push("");
		for (const tool of state.phases.detection.monitoringTools) {
			lines.push(`- [x] ${tool}`);
		}
		for (const tool of MONITORING_TOOLS) {
			if (!state.phases.detection.monitoringTools.includes(tool)) {
				lines.push(`- [ ] ${tool}`);
			}
		}
		lines.push("");
		if (state.phases.detection.alertThreshold) {
			lines.push("### Alert Thresholds");
			lines.push("");
			lines.push(state.phases.detection.alertThreshold);
			lines.push("");
		}
	}

	if (state.phases.triage.enabled) {
		lines.push("## Phase 2: Triage");
		lines.push("");
		lines.push(`**Triaged by:** ${state.phases.triage.triager || "TBD"}`);
		lines.push(`**Default severity:** ${state.phases.triage.defaultSeverity}`);
		lines.push("");
		if (state.phases.triage.criteria) {
			lines.push("### Triage Criteria");
			lines.push("");
			lines.push(state.phases.triage.criteria);
			lines.push("");
		}
	}

	if (state.phases.response.enabled) {
		lines.push("## Phase 3: Response");
		lines.push("");
		if (state.phases.response.incidentCommander) {
			lines.push(
				`**Incident Commander:** ${state.phases.response.incidentCommander}`,
			);
		}
		lines.push(
			`**Communication Channel:** ${state.phases.response.communicationChannel}`,
		);
		lines.push(
			`**Status Page Updates:** ${state.phases.response.statusPageUpdate ? "Yes" : "No"}`,
		);
		lines.push(
			`**Customer Communication:** ${state.phases.response.customerCommunication ? "Yes" : "No"}`,
		);
		lines.push("");
	}

	if (state.phases.resolution.enabled) {
		lines.push("## Phase 4: Resolution");
		lines.push("");
		if (state.phases.resolution.steps) {
			lines.push("### Resolution Steps");
			lines.push("");
			lines.push(state.phases.resolution.steps);
			lines.push("");
		}
		if (state.phases.resolution.verificationChecklist) {
			lines.push("### Verification Checklist");
			lines.push("");
			lines.push(state.phases.resolution.verificationChecklist);
			lines.push("");
		}
	}

	if (state.phases.postmortem.enabled) {
		lines.push("## Phase 5: Postmortem");
		lines.push("");
		lines.push(
			`**Timeline Required:** ${state.phases.postmortem.timelineRequired ? "Yes" : "No"}`,
		);
		lines.push(
			`**Blameless:** ${state.phases.postmortem.blameless ? "Yes" : "No"}`,
		);
		lines.push("");
		lines.push("### Template Sections");
		lines.push("");
		for (const section of state.phases.postmortem.sections) {
			lines.push(`- ${section}`);
		}
		lines.push("");
	}

	// Communication templates
	lines.push("## Communication Templates");
	lines.push("");
	lines.push("### Internal Notification");
	lines.push("");
	lines.push("```");
	lines.push(state.templates.internalNotification);
	lines.push("```");
	lines.push("");
	lines.push("### Customer Notification");
	lines.push("");
	lines.push("```");
	lines.push(state.templates.customerNotification);
	lines.push("```");
	lines.push("");
	lines.push("### Status Page Update");
	lines.push("");
	lines.push("```");
	lines.push(state.templates.statusPageUpdate);
	lines.push("```");
	lines.push("");

	return lines.join("\n");
}

const PHASE_ICONS = {
	detection: Search,
	triage: Radio,
	response: Shield,
	resolution: Wrench,
	postmortem: Eye,
} as const;

const PHASE_LABELS = {
	detection: "Detection",
	triage: "Triage",
	response: "Response",
	resolution: "Resolution",
	postmortem: "Postmortem",
} as const;

export function ManagementTemplateGenerator() {
	const [state, setState] = useState<TemplateState>(DEFAULT_STATE);
	const [expandedTemplates, setExpandedTemplates] = useState<Set<string>>(
		new Set(),
	);

	function toggleTemplate(key: string) {
		setExpandedTemplates((prev) => {
			const next = new Set(prev);
			if (next.has(key)) {
				next.delete(key);
			} else {
				next.add(key);
			}
			return next;
		});
	}

	function togglePhase(phase: keyof TemplateState["phases"]) {
		setState((prev) => ({
			...prev,
			phases: {
				...prev.phases,
				[phase]: {
					...prev.phases[phase],
					enabled: !prev.phases[phase].enabled,
				},
			},
		}));
	}

	function toggleMonitoringTool(tool: string) {
		setState((prev) => {
			const current = prev.phases.detection.monitoringTools;
			const next = current.includes(tool)
				? current.filter((t) => t !== tool)
				: [...current, tool];
			return {
				...prev,
				phases: {
					...prev.phases,
					detection: { ...prev.phases.detection, monitoringTools: next },
				},
			};
		});
	}

	function togglePostmortemSection(section: string) {
		setState((prev) => {
			const current = prev.phases.postmortem.sections;
			const next = current.includes(section)
				? current.filter((s) => s !== section)
				: [...current, section];
			return {
				...prev,
				phases: {
					...prev.phases,
					postmortem: { ...prev.phases.postmortem, sections: next },
				},
			};
		});
	}

	const markdown = generateMarkdown(state);

	return (
		<div className="space-y-6">
			{/* Workflow Phases */}
			{(
				Object.entries(PHASE_LABELS) as [keyof typeof PHASE_LABELS, string][]
			).map(([key, label], index) => {
				const Icon = PHASE_ICONS[key];
				const phase = state.phases[key];
				return (
					<Card key={key}>
						<CardHeader>
							<div className="flex items-center justify-between">
								<div className="flex items-center gap-3">
									<div className="flex size-8 items-center justify-center rounded-lg bg-purple-500/10">
										<Icon className="size-4 text-purple-400" />
									</div>
									<CardTitle className="text-lg">
										Phase {index + 1}: {label}
									</CardTitle>
								</div>
								<div className="flex items-center gap-2">
									<Label
										className="text-muted-foreground text-sm"
										htmlFor={`phase-${key}`}
									>
										{phase.enabled ? "Enabled" : "Disabled"}
									</Label>
									<Switch
										checked={phase.enabled}
										id={`phase-${key}`}
										onCheckedChange={() => togglePhase(key)}
									/>
								</div>
							</div>
						</CardHeader>
						{phase.enabled && (
							<CardContent className="space-y-4">
								{key === "detection" && (
									<>
										<div className="space-y-3">
											<Label>Monitoring Tools</Label>
											<div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
												{MONITORING_TOOLS.map((tool) => (
													<div className="flex items-center gap-2" key={tool}>
														<Checkbox
															checked={state.phases.detection.monitoringTools.includes(
																tool,
															)}
															id={`tool-${tool}`}
															onCheckedChange={() => toggleMonitoringTool(tool)}
														/>
														<Label
															className="font-normal text-sm"
															htmlFor={`tool-${tool}`}
														>
															{tool}
														</Label>
													</div>
												))}
											</div>
										</div>
										<div className="space-y-2">
											<Label htmlFor="alert-threshold">
												Alert Threshold Description
											</Label>
											<Textarea
												id="alert-threshold"
												onChange={(e) =>
													setState((prev) => ({
														...prev,
														phases: {
															...prev.phases,
															detection: {
																...prev.phases.detection,
																alertThreshold: e.target.value,
															},
														},
													}))
												}
												placeholder="Describe when alerts should fire..."
												rows={3}
												value={state.phases.detection.alertThreshold}
											/>
										</div>
									</>
								)}

								{key === "triage" && (
									<>
										<div className="space-y-2">
											<Label htmlFor="triager">Who Triages</Label>
											<Input
												id="triager"
												onChange={(e) =>
													setState((prev) => ({
														...prev,
														phases: {
															...prev.phases,
															triage: {
																...prev.phases.triage,
																triager: e.target.value,
															},
														},
													}))
												}
												placeholder="e.g., On-call engineer"
												value={state.phases.triage.triager}
											/>
										</div>
										<div className="space-y-2">
											<Label htmlFor="triage-criteria">Triage Criteria</Label>
											<Textarea
												id="triage-criteria"
												onChange={(e) =>
													setState((prev) => ({
														...prev,
														phases: {
															...prev.phases,
															triage: {
																...prev.phases.triage,
																criteria: e.target.value,
															},
														},
													}))
												}
												placeholder="How should incidents be assessed?"
												rows={3}
												value={state.phases.triage.criteria}
											/>
										</div>
										<div className="space-y-2">
											<Label htmlFor="default-severity">
												Initial Severity Assignment
											</Label>
											<Select
												onValueChange={(value) =>
													setState((prev) => ({
														...prev,
														phases: {
															...prev.phases,
															triage: {
																...prev.phases.triage,
																defaultSeverity: value,
															},
														},
													}))
												}
												value={state.phases.triage.defaultSeverity}
											>
												<SelectTrigger id="default-severity">
													<SelectValue placeholder="Select severity" />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="P1">P1 - Critical</SelectItem>
													<SelectItem value="P2">P2 - High</SelectItem>
													<SelectItem value="P3">P3 - Medium</SelectItem>
													<SelectItem value="P4">P4 - Low</SelectItem>
												</SelectContent>
											</Select>
										</div>
									</>
								)}

								{key === "response" && (
									<>
										<div className="space-y-2">
											<Label htmlFor="response-commander">
												Incident Commander
											</Label>
											<Input
												id="response-commander"
												onChange={(e) =>
													setState((prev) => ({
														...prev,
														phases: {
															...prev.phases,
															response: {
																...prev.phases.response,
																incidentCommander: e.target.value,
															},
														},
													}))
												}
												placeholder="Name of incident commander"
												value={state.phases.response.incidentCommander}
											/>
										</div>
										<div className="space-y-2">
											<Label htmlFor="comm-channel">
												Communication Channel
											</Label>
											<Select
												onValueChange={(value) =>
													setState((prev) => ({
														...prev,
														phases: {
															...prev.phases,
															response: {
																...prev.phases.response,
																communicationChannel: value,
															},
														},
													}))
												}
												value={state.phases.response.communicationChannel}
											>
												<SelectTrigger id="comm-channel">
													<SelectValue placeholder="Select channel" />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="Slack">Slack</SelectItem>
													<SelectItem value="Teams">Microsoft Teams</SelectItem>
													<SelectItem value="Email">Email</SelectItem>
													<SelectItem value="Phone Bridge">
														Phone Bridge
													</SelectItem>
												</SelectContent>
											</Select>
										</div>
										<div className="flex items-center justify-between">
											<Label htmlFor="status-page-toggle">
												Status Page Updates
											</Label>
											<Switch
												checked={state.phases.response.statusPageUpdate}
												id="status-page-toggle"
												onCheckedChange={(checked) =>
													setState((prev) => ({
														...prev,
														phases: {
															...prev.phases,
															response: {
																...prev.phases.response,
																statusPageUpdate: checked === true,
															},
														},
													}))
												}
											/>
										</div>
										<div className="flex items-center justify-between">
											<Label htmlFor="customer-comm-toggle">
												Customer Communication
											</Label>
											<Switch
												checked={state.phases.response.customerCommunication}
												id="customer-comm-toggle"
												onCheckedChange={(checked) =>
													setState((prev) => ({
														...prev,
														phases: {
															...prev.phases,
															response: {
																...prev.phases.response,
																customerCommunication: checked === true,
															},
														},
													}))
												}
											/>
										</div>
									</>
								)}

								{key === "resolution" && (
									<>
										<div className="space-y-2">
											<Label htmlFor="resolution-steps">Resolution Steps</Label>
											<Textarea
												id="resolution-steps"
												onChange={(e) =>
													setState((prev) => ({
														...prev,
														phases: {
															...prev.phases,
															resolution: {
																...prev.phases.resolution,
																steps: e.target.value,
															},
														},
													}))
												}
												placeholder="Step-by-step resolution process..."
												rows={5}
												value={state.phases.resolution.steps}
											/>
										</div>
										<div className="space-y-2">
											<Label htmlFor="verification-checklist">
												Verification Checklist
											</Label>
											<Textarea
												id="verification-checklist"
												onChange={(e) =>
													setState((prev) => ({
														...prev,
														phases: {
															...prev.phases,
															resolution: {
																...prev.phases.resolution,
																verificationChecklist: e.target.value,
															},
														},
													}))
												}
												placeholder="What to verify before closing..."
												rows={4}
												value={state.phases.resolution.verificationChecklist}
											/>
										</div>
									</>
								)}

								{key === "postmortem" && (
									<>
										<div className="flex items-center justify-between">
											<Label htmlFor="timeline-required">
												Timeline Required
											</Label>
											<Switch
												checked={state.phases.postmortem.timelineRequired}
												id="timeline-required"
												onCheckedChange={(checked) =>
													setState((prev) => ({
														...prev,
														phases: {
															...prev.phases,
															postmortem: {
																...prev.phases.postmortem,
																timelineRequired: checked === true,
															},
														},
													}))
												}
											/>
										</div>
										<div className="flex items-center justify-between">
											<Label htmlFor="blameless-toggle">
												Blameless Postmortem
											</Label>
											<Switch
												checked={state.phases.postmortem.blameless}
												id="blameless-toggle"
												onCheckedChange={(checked) =>
													setState((prev) => ({
														...prev,
														phases: {
															...prev.phases,
															postmortem: {
																...prev.phases.postmortem,
																blameless: checked === true,
															},
														},
													}))
												}
											/>
										</div>
										<div className="space-y-3">
											<Label>Template Sections</Label>
											<div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
												{POSTMORTEM_SECTIONS.map((section) => (
													<div
														className="flex items-center gap-2"
														key={section}
													>
														<Checkbox
															checked={state.phases.postmortem.sections.includes(
																section,
															)}
															id={`section-${section}`}
															onCheckedChange={() =>
																togglePostmortemSection(section)
															}
														/>
														<Label
															className="font-normal text-sm"
															htmlFor={`section-${section}`}
														>
															{section}
														</Label>
													</div>
												))}
											</div>
										</div>
									</>
								)}
							</CardContent>
						)}
					</Card>
				);
			})}

			{/* Role Assignment */}
			<Card>
				<CardHeader>
					<div className="flex items-center gap-3">
						<div className="flex size-8 items-center justify-center rounded-lg bg-purple-500/10">
							<Users className="size-4 text-purple-400" />
						</div>
						<CardTitle className="text-lg">Role Assignment</CardTitle>
					</div>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="role-commander">Incident Commander</Label>
						<Input
							id="role-commander"
							onChange={(e) =>
								setState((prev) => ({
									...prev,
									roles: {
										...prev.roles,
										incidentCommander: e.target.value,
									},
								}))
							}
							placeholder="Name (optional)"
							value={state.roles.incidentCommander}
						/>
					</div>
					<div className="space-y-2">
						<Label htmlFor="role-comms">Communications Lead</Label>
						<Input
							id="role-comms"
							onChange={(e) =>
								setState((prev) => ({
									...prev,
									roles: {
										...prev.roles,
										communicationsLead: e.target.value,
									},
								}))
							}
							placeholder="Name (optional)"
							value={state.roles.communicationsLead}
						/>
					</div>
					<div className="space-y-2">
						<Label htmlFor="role-tech">Technical Lead</Label>
						<Input
							id="role-tech"
							onChange={(e) =>
								setState((prev) => ({
									...prev,
									roles: {
										...prev.roles,
										technicalLead: e.target.value,
									},
								}))
							}
							placeholder="Name (optional)"
							value={state.roles.technicalLead}
						/>
					</div>
				</CardContent>
			</Card>

			{/* Communication Templates */}
			<Card>
				<CardHeader>
					<CardTitle className="text-lg">Communication Templates</CardTitle>
				</CardHeader>
				<CardContent className="space-y-2">
					{[
						{
							key: "internalNotification",
							label: "Internal Notification Template",
						},
						{
							key: "customerNotification",
							label: "Customer Notification Template",
						},
						{
							key: "statusPageUpdate",
							label: "Status Page Update Template",
						},
					].map(({ key, label }) => (
						<div className="rounded-lg border" key={key}>
							<Button
								className="w-full justify-between px-4 py-3"
								onClick={() => toggleTemplate(key)}
								variant="ghost"
							>
								<span className="font-medium text-sm">{label}</span>
								{expandedTemplates.has(key) ? (
									<ChevronDown className="size-4 text-muted-foreground" />
								) : (
									<ChevronRight className="size-4 text-muted-foreground" />
								)}
							</Button>
							{expandedTemplates.has(key) && (
								<div className="px-4 pb-4">
									<Textarea
										onChange={(e) =>
											setState((prev) => ({
												...prev,
												templates: {
													...prev.templates,
													[key]: e.target.value,
												},
											}))
										}
										rows={5}
										value={
											state.templates[key as keyof TemplateState["templates"]]
										}
									/>
								</div>
							)}
						</div>
					))}
				</CardContent>
			</Card>

			{/* Export */}
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<CardTitle className="text-lg">Export Template</CardTitle>
						<ExportButton
							content={markdown}
							filename="incident-management-template"
						/>
					</div>
				</CardHeader>
				<CardContent>
					<pre className="max-h-96 overflow-auto rounded-lg bg-muted p-4 font-mono text-sm">
						{markdown}
					</pre>
				</CardContent>
			</Card>
		</div>
	);
}
