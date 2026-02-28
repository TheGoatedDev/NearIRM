"use client";

import { Plus, Trash2 } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { ExportButton } from "@/app/(public)/tools/_components/export-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";

interface Incident {
	id: string;
	name: string;
	detected: string;
	acknowledged: string;
	resolved: string;
}

const DEFAULT_INCIDENTS: Incident[] = [
	{
		id: "1",
		name: "Database outage",
		detected: "2024-01-15T09:00",
		acknowledged: "2024-01-15T09:05",
		resolved: "2024-01-15T09:45",
	},
	{
		id: "2",
		name: "API latency spike",
		detected: "2024-01-16T14:00",
		acknowledged: "2024-01-16T14:10",
		resolved: "2024-01-16T14:30",
	},
];

const BENCHMARKS = [
	{ label: "Elite", maxMinutes: 60, color: "text-green-400" },
	{ label: "High", maxMinutes: 240, color: "text-blue-400" },
	{ label: "Medium", maxMinutes: 1440, color: "text-yellow-400" },
	{ label: "Low", maxMinutes: Number.POSITIVE_INFINITY, color: "text-red-400" },
] as const;

function formatDuration(totalMinutes: number): string {
	if (!Number.isFinite(totalMinutes) || totalMinutes < 0) {
		return "--";
	}

	const totalSeconds = Math.round(totalMinutes * 60);

	if (totalMinutes >= 60) {
		const hours = Math.floor(totalMinutes / 60);
		const minutes = Math.round(totalMinutes % 60);
		return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
	}

	if (totalMinutes >= 1) {
		const minutes = Math.floor(totalMinutes);
		const seconds = totalSeconds % 60;
		return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
	}

	return `${totalSeconds}s`;
}

function diffMinutes(start: string, end: string): number | null {
	if (!start || !end) return null;
	const startMs = new Date(start).getTime();
	const endMs = new Date(end).getTime();
	if (Number.isNaN(startMs) || Number.isNaN(endMs)) return null;
	const diff = (endMs - startMs) / 60_000;
	return diff >= 0 ? diff : null;
}

function getBenchmarkLevel(mttrMinutes: number) {
	for (const benchmark of BENCHMARKS) {
		if (mttrMinutes < benchmark.maxMinutes) {
			return benchmark;
		}
	}
	return BENCHMARKS[BENCHMARKS.length - 1];
}

let nextId = 3;

export function MttrCalculator() {
	const [incidents, setIncidents] = useState<Incident[]>(DEFAULT_INCIDENTS);

	const addRow = useCallback(() => {
		setIncidents((prev) => [
			...prev,
			{
				id: String(nextId++),
				name: "",
				detected: "",
				acknowledged: "",
				resolved: "",
			},
		]);
	}, []);

	const removeRow = useCallback((id: string) => {
		setIncidents((prev) => prev.filter((inc) => inc.id !== id));
	}, []);

	const updateIncident = useCallback(
		(id: string, field: keyof Omit<Incident, "id">, value: string) => {
			setIncidents((prev) =>
				prev.map((inc) => (inc.id === id ? { ...inc, [field]: value } : inc)),
			);
		},
		[],
	);

	const metrics = useMemo(() => {
		const mttaValues: number[] = [];
		const mttrValues: number[] = [];

		for (const inc of incidents) {
			const tta = diffMinutes(inc.detected, inc.acknowledged);
			if (tta !== null) mttaValues.push(tta);

			const ttr = diffMinutes(inc.detected, inc.resolved);
			if (ttr !== null) mttrValues.push(ttr);
		}

		const mtta =
			mttaValues.length > 0
				? mttaValues.reduce((a, b) => a + b, 0) / mttaValues.length
				: null;

		const mttr =
			mttrValues.length > 0
				? mttrValues.reduce((a, b) => a + b, 0) / mttrValues.length
				: null;

		// MTBF: average time between incidents (detected[i+1] - resolved[i])
		// Sort by detected time first
		const sortedIncidents = [...incidents]
			.filter((inc) => inc.detected && inc.resolved)
			.sort(
				(a, b) =>
					new Date(a.detected).getTime() - new Date(b.detected).getTime(),
			);

		let mtbf: number | null = null;
		if (sortedIncidents.length >= 2) {
			const gaps: number[] = [];
			for (let i = 0; i < sortedIncidents.length - 1; i++) {
				const current = sortedIncidents[i];
				const next = sortedIncidents[i + 1];
				if (current && next) {
					const gap = diffMinutes(current.resolved, next.detected);
					if (gap !== null) gaps.push(gap);
				}
			}
			if (gaps.length > 0) {
				mtbf = gaps.reduce((a, b) => a + b, 0) / gaps.length;
			}
		}

		return { mtta, mttr, mtbf };
	}, [incidents]);

	const benchmarkLevel =
		metrics.mttr !== null ? getBenchmarkLevel(metrics.mttr) : null;

	const markdownSummary = useMemo(() => {
		const lines = [
			"# MTTR Report",
			"",
			"## Metrics",
			"",
			`- **MTTA (Mean Time to Acknowledge):** ${metrics.mtta !== null ? formatDuration(metrics.mtta) : "N/A"}`,
			`- **MTTR (Mean Time to Resolve):** ${metrics.mttr !== null ? formatDuration(metrics.mttr) : "N/A"}`,
			`- **MTBF (Mean Time Between Failures):** ${metrics.mtbf !== null ? formatDuration(metrics.mtbf) : "N/A"}`,
			"",
			benchmarkLevel ? `**Performance Level:** ${benchmarkLevel.label}` : "",
			"",
			"## Incidents",
			"",
			"| Name | Detected | Acknowledged | Resolved |",
			"|------|----------|--------------|----------|",
			...incidents.map(
				(inc) =>
					`| ${inc.name || "Unnamed"} | ${inc.detected || "--"} | ${inc.acknowledged || "--"} | ${inc.resolved || "--"} |`,
			),
			"",
			"---",
			"Generated by NearIRM MTTR Calculator",
		];
		return lines.join("\n");
	}, [incidents, metrics, benchmarkLevel]);

	return (
		<div className="space-y-8">
			{/* Incident Table */}
			<Card>
				<CardHeader className="flex flex-row items-center justify-between">
					<CardTitle>Incidents</CardTitle>
					<Button onClick={addRow} size="sm" variant="outline">
						<Plus className="mr-2 size-4" />
						Add Incident
					</Button>
				</CardHeader>
				<CardContent>
					<div className="overflow-x-auto">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead className="min-w-[160px]">Incident Name</TableHead>
									<TableHead className="min-w-[200px]">Detected</TableHead>
									<TableHead className="min-w-[200px]">Acknowledged</TableHead>
									<TableHead className="min-w-[200px]">Resolved</TableHead>
									<TableHead className="w-[60px]" />
								</TableRow>
							</TableHeader>
							<TableBody>
								{incidents.map((incident) => (
									<TableRow key={incident.id}>
										<TableCell>
											<Label
												className="sr-only"
												htmlFor={`name-${incident.id}`}
											>
												Incident name
											</Label>
											<Input
												id={`name-${incident.id}`}
												onChange={(e) =>
													updateIncident(incident.id, "name", e.target.value)
												}
												placeholder="Incident name"
												value={incident.name}
											/>
										</TableCell>
										<TableCell>
											<Label
												className="sr-only"
												htmlFor={`detected-${incident.id}`}
											>
												Detected time
											</Label>
											<Input
												id={`detected-${incident.id}`}
												onChange={(e) =>
													updateIncident(
														incident.id,
														"detected",
														e.target.value,
													)
												}
												type="datetime-local"
												value={incident.detected}
											/>
										</TableCell>
										<TableCell>
											<Label className="sr-only" htmlFor={`ack-${incident.id}`}>
												Acknowledged time
											</Label>
											<Input
												id={`ack-${incident.id}`}
												onChange={(e) =>
													updateIncident(
														incident.id,
														"acknowledged",
														e.target.value,
													)
												}
												type="datetime-local"
												value={incident.acknowledged}
											/>
										</TableCell>
										<TableCell>
											<Label
												className="sr-only"
												htmlFor={`resolved-${incident.id}`}
											>
												Resolved time
											</Label>
											<Input
												id={`resolved-${incident.id}`}
												onChange={(e) =>
													updateIncident(
														incident.id,
														"resolved",
														e.target.value,
													)
												}
												type="datetime-local"
												value={incident.resolved}
											/>
										</TableCell>
										<TableCell>
											<Button
												onClick={() => removeRow(incident.id)}
												size="icon"
												variant="ghost"
											>
												<Trash2 className="size-4 text-muted-foreground" />
												<span className="sr-only">Remove incident</span>
											</Button>
										</TableCell>
									</TableRow>
								))}
								{incidents.length === 0 && (
									<TableRow>
										<TableCell
											className="text-center text-muted-foreground"
											colSpan={5}
										>
											No incidents added. Click &quot;Add Incident&quot; to get
											started.
										</TableCell>
									</TableRow>
								)}
							</TableBody>
						</Table>
					</div>
				</CardContent>
			</Card>

			{/* Metrics Grid */}
			<div className="grid gap-4 sm:grid-cols-3">
				<Card>
					<CardHeader>
						<CardTitle className="text-muted-foreground text-sm">
							MTTA
						</CardTitle>
					</CardHeader>
					<CardContent>
						<p className="font-mono font-semibold text-2xl">
							{metrics.mtta !== null ? formatDuration(metrics.mtta) : "--"}
						</p>
						<p className="mt-1 text-muted-foreground text-xs">
							Mean Time to Acknowledge
						</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle className="text-muted-foreground text-sm">
							MTTR
						</CardTitle>
					</CardHeader>
					<CardContent>
						<p className="font-mono font-semibold text-2xl">
							{metrics.mttr !== null ? formatDuration(metrics.mttr) : "--"}
						</p>
						<p className="mt-1 text-muted-foreground text-xs">
							Mean Time to Resolve
						</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle className="text-muted-foreground text-sm">
							MTBF
						</CardTitle>
					</CardHeader>
					<CardContent>
						<p className="font-mono font-semibold text-2xl">
							{metrics.mtbf !== null ? formatDuration(metrics.mtbf) : "--"}
						</p>
						<p className="mt-1 text-muted-foreground text-xs">
							Mean Time Between Failures
						</p>
					</CardContent>
				</Card>
			</div>

			{/* Industry Benchmark */}
			<Card>
				<CardHeader>
					<CardTitle>Industry Benchmark</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="grid gap-3 sm:grid-cols-4">
						{BENCHMARKS.map((benchmark) => {
							const isActive = benchmarkLevel?.label === benchmark.label;
							const rangeLabel =
								benchmark.maxMinutes === 60
									? "< 1 hour"
									: benchmark.maxMinutes === 240
										? "1 - 4 hours"
										: benchmark.maxMinutes === 1440
											? "4 - 24 hours"
											: "> 24 hours";

							return (
								<div
									className={`rounded-lg border p-4 transition-colors ${
										isActive ? "border-primary bg-primary/5" : "border-border"
									}`}
									key={benchmark.label}
								>
									<div className="flex items-center gap-2">
										<span
											className={`font-semibold text-sm ${benchmark.color}`}
										>
											{benchmark.label}
										</span>
										{isActive && <Badge variant="secondary">You</Badge>}
									</div>
									<p className="mt-1 text-muted-foreground text-xs">
										{rangeLabel}
									</p>
								</div>
							);
						})}
					</div>
					{metrics.mttr === null && (
						<p className="text-muted-foreground text-sm">
							Enter incident data with detected and resolved times to see your
							benchmark level.
						</p>
					)}
				</CardContent>
			</Card>

			{/* Export */}
			<div className="flex justify-end">
				<ExportButton content={markdownSummary} filename="mttr-report" />
			</div>
		</div>
	);
}
