"use client";

import { Plus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { ExportButton } from "@/app/(public)/tools/_components/export-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Textarea } from "@/components/ui/textarea";

const NOTIFICATION_CHANNELS = [
	"Email",
	"Slack",
	"Phone",
	"Status Page",
] as const;

type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

interface SeverityLevel {
	id: string;
	name: string;
	description: string;
	responseTime: string;
	color: string;
	channels: NotificationChannel[];
	examples: string;
}

const DEFAULT_LEVELS: SeverityLevel[] = [
	{
		id: crypto.randomUUID(),
		name: "P1 Critical",
		description: "Complete service outage or data breach",
		responseTime: "15 minutes",
		color: "#ef4444",
		channels: ["Email", "Slack", "Phone", "Status Page"],
		examples: "",
	},
	{
		id: crypto.randomUUID(),
		name: "P2 High",
		description: "Major feature degraded, significant user impact",
		responseTime: "30 minutes",
		color: "#f97316",
		channels: ["Email", "Slack", "Phone"],
		examples: "",
	},
	{
		id: crypto.randomUUID(),
		name: "P3 Medium",
		description: "Minor feature impacted, workaround available",
		responseTime: "4 hours",
		color: "#eab308",
		channels: ["Email", "Slack"],
		examples: "",
	},
	{
		id: crypto.randomUUID(),
		name: "P4 Low",
		description: "Cosmetic issue or minor bug, no user impact",
		responseTime: "24 hours",
		color: "#3b82f6",
		channels: ["Email"],
		examples: "",
	},
];

const MIN_LEVELS = 2;
const MAX_LEVELS = 6;

export function SeverityMatrixBuilder() {
	const [levels, setLevels] = useState<SeverityLevel[]>(DEFAULT_LEVELS);

	function updateLevel(id: string, updates: Partial<SeverityLevel>) {
		setLevels((prev) =>
			prev.map((level) => (level.id === id ? { ...level, ...updates } : level)),
		);
	}

	function toggleChannel(id: string, channel: NotificationChannel) {
		setLevels((prev) =>
			prev.map((level) => {
				if (level.id !== id) return level;
				const channels = level.channels.includes(channel)
					? level.channels.filter((c) => c !== channel)
					: [...level.channels, channel];
				return { ...level, channels };
			}),
		);
	}

	function addLevel() {
		if (levels.length >= MAX_LEVELS) return;
		setLevels((prev) => [
			...prev,
			{
				id: crypto.randomUUID(),
				name: `P${prev.length + 1}`,
				description: "",
				responseTime: "",
				color: "#6b7280",
				channels: ["Email"],
				examples: "",
			},
		]);
	}

	function removeLevel(id: string) {
		if (levels.length <= MIN_LEVELS) return;
		setLevels((prev) => prev.filter((level) => level.id !== id));
	}

	const markdown = useMemo(() => {
		const header =
			"| Level | Description | Response Time | Channels | Examples |";
		const separator = "| --- | --- | --- | --- | --- |";
		const rows = levels.map(
			(l) =>
				`| **${l.name}** | ${l.description} | ${l.responseTime} | ${l.channels.join(", ")} | ${l.examples || "—"} |`,
		);
		return [
			"# Incident Severity Matrix",
			"",
			header,
			separator,
			...rows,
			"",
		].join("\n");
	}, [levels]);

	return (
		<div className="space-y-8">
			{/* Level Cards */}
			<div className="space-y-6">
				{levels.map((level) => (
					<Card
						key={level.id}
						style={{ borderLeftColor: level.color, borderLeftWidth: 4 }}
					>
						<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
							<CardTitle className="text-lg">
								{level.name || "Unnamed Level"}
							</CardTitle>
							<Button
								disabled={levels.length <= MIN_LEVELS}
								onClick={() => removeLevel(level.id)}
								size="icon"
								variant="ghost"
							>
								<Trash2 className="size-4 text-muted-foreground" />
								<span className="sr-only">Remove level</span>
							</Button>
						</CardHeader>
						<CardContent className="grid gap-4 sm:grid-cols-2">
							<div className="space-y-2">
								<Label htmlFor={`name-${level.id}`}>Name</Label>
								<Input
									id={`name-${level.id}`}
									onChange={(e) =>
										updateLevel(level.id, { name: e.target.value })
									}
									placeholder="e.g., P1 Critical"
									value={level.name}
								/>
							</div>

							<div className="space-y-2">
								<Label htmlFor={`response-${level.id}`}>Response Time</Label>
								<Input
									id={`response-${level.id}`}
									onChange={(e) =>
										updateLevel(level.id, { responseTime: e.target.value })
									}
									placeholder="e.g., 15 minutes"
									value={level.responseTime}
								/>
							</div>

							<div className="space-y-2 sm:col-span-2">
								<Label htmlFor={`desc-${level.id}`}>
									Description / Criteria
								</Label>
								<Textarea
									id={`desc-${level.id}`}
									onChange={(e) =>
										updateLevel(level.id, { description: e.target.value })
									}
									placeholder="Describe the impact and criteria for this severity level"
									rows={2}
									value={level.description}
								/>
							</div>

							<div className="space-y-3 sm:col-span-2">
								<Label>Notification Channels</Label>
								<div className="flex flex-wrap gap-4">
									{NOTIFICATION_CHANNELS.map((channel) => {
										const checkboxId = `channel-${level.id}-${channel.replace(/\s/g, "-").toLowerCase()}`;
										return (
											<label
												className="flex items-center gap-2 text-sm"
												htmlFor={checkboxId}
												key={channel}
											>
												<Checkbox
													checked={level.channels.includes(channel)}
													id={checkboxId}
													onCheckedChange={() =>
														toggleChannel(level.id, channel)
													}
												/>
												{channel}
											</label>
										);
									})}
								</div>
							</div>

							<div className="space-y-2 sm:col-span-2">
								<Label htmlFor={`examples-${level.id}`}>Examples</Label>
								<Textarea
									id={`examples-${level.id}`}
									onChange={(e) =>
										updateLevel(level.id, { examples: e.target.value })
									}
									placeholder="e.g., Database completely down, Payment processing failing"
									rows={2}
									value={level.examples}
								/>
							</div>

							<div className="space-y-2">
								<Label htmlFor={`color-${level.id}`}>Color</Label>
								<div className="flex items-center gap-2">
									<input
										className="size-8 cursor-pointer rounded border border-input"
										id={`color-${level.id}`}
										onChange={(e) =>
											updateLevel(level.id, { color: e.target.value })
										}
										type="color"
										value={level.color}
									/>
									<span className="text-muted-foreground text-sm">
										{level.color}
									</span>
								</div>
							</div>
						</CardContent>
					</Card>
				))}
			</div>

			{/* Add Level */}
			<div className="flex justify-center">
				<Button
					disabled={levels.length >= MAX_LEVELS}
					onClick={addLevel}
					variant="outline"
				>
					<Plus className="mr-2 size-4" />
					Add Severity Level
				</Button>
			</div>

			{/* Summary Matrix */}
			<Card>
				<CardHeader className="flex flex-row items-center justify-between space-y-0">
					<CardTitle>Severity Matrix Summary</CardTitle>
					<ExportButton
						content={markdown}
						filename="incident-severity-matrix"
					/>
				</CardHeader>
				<CardContent>
					<div className="overflow-x-auto">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Level</TableHead>
									<TableHead>Description</TableHead>
									<TableHead>Response Time</TableHead>
									<TableHead>Channels</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{levels.map((level) => (
									<TableRow key={level.id}>
										<TableCell>
											<div className="flex items-center gap-2">
												<span
													className="inline-block size-3 rounded-full"
													style={{ backgroundColor: level.color }}
												/>
												<span className="font-medium">
													{level.name || "Unnamed"}
												</span>
											</div>
										</TableCell>
										<TableCell className="max-w-[200px] truncate text-muted-foreground">
											{level.description || "—"}
										</TableCell>
										<TableCell>{level.responseTime || "—"}</TableCell>
										<TableCell className="text-muted-foreground">
											{level.channels.length > 0
												? level.channels.join(", ")
												: "—"}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
