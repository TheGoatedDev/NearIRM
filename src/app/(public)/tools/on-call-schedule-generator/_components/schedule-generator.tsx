"use client";

import { Download, Plus, Trash2 } from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { ExportButton } from "@/app/(public)/tools/_components/export-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";

type RotationType = "daily" | "weekly" | "biweekly";

interface ScheduleEntry {
	member: string;
	startDate: Date;
	endDate: Date;
	colorIndex: number;
}

const MEMBER_COLORS = [
	"bg-purple-500/20 text-purple-300 border-purple-500/30",
	"bg-blue-500/20 text-blue-300 border-blue-500/30",
	"bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
	"bg-amber-500/20 text-amber-300 border-amber-500/30",
	"bg-rose-500/20 text-rose-300 border-rose-500/30",
	"bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
	"bg-orange-500/20 text-orange-300 border-orange-500/30",
	"bg-pink-500/20 text-pink-300 border-pink-500/30",
] as const;

const ROTATION_DAYS: Record<RotationType, number> = {
	daily: 1,
	weekly: 7,
	biweekly: 14,
};

function getNextMonday(): string {
	const today = new Date();
	const dayOfWeek = today.getDay();
	const daysUntilMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
	const nextMonday = new Date(today);
	nextMonday.setDate(today.getDate() + daysUntilMonday);
	return formatDateInput(nextMonday);
}

function formatDateInput(date: Date): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

function formatDateDisplay(date: Date): string {
	return date.toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
}

function formatDateIcal(date: Date): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${year}${month}${day}`;
}

function isHoliday(date: Date, holidays: string[]): boolean {
	return holidays.includes(formatDateInput(date));
}

function addDays(date: Date, days: number): Date {
	const result = new Date(date);
	result.setDate(result.getDate() + days);
	return result;
}

function generateSchedule(
	members: string[],
	rotationType: RotationType,
	startDateStr: string,
	rotationCount: number,
	holidays: string[],
): ScheduleEntry[] {
	if (members.length === 0) return [];

	const entries: ScheduleEntry[] = [];
	const daysPerRotation = ROTATION_DAYS[rotationType];
	let currentDate = new Date(`${startDateStr}T00:00:00`);
	let memberIndex = 0;
	let completedRotations = 0;

	while (completedRotations < rotationCount) {
		// Skip start dates that fall on holidays (for daily rotations)
		if (daysPerRotation === 1 && isHoliday(currentDate, holidays)) {
			currentDate = addDays(currentDate, 1);
			continue;
		}

		const rotationStart = new Date(currentDate);
		const rotationEnd = addDays(currentDate, daysPerRotation - 1);
		const colorIndex = memberIndex % MEMBER_COLORS.length;

		entries.push({
			member: members[memberIndex % members.length] as string,
			startDate: rotationStart,
			endDate: rotationEnd,
			colorIndex,
		});

		currentDate = addDays(currentDate, daysPerRotation);

		// For multi-day rotations, skip forward if current date lands on a holiday
		while (isHoliday(currentDate, holidays)) {
			currentDate = addDays(currentDate, 1);
		}

		memberIndex++;
		completedRotations++;
	}

	return entries;
}

export function ScheduleGenerator() {
	const [members, setMembers] = useState<string[]>(["Alice", "Bob", "Charlie"]);
	const [newMember, setNewMember] = useState("");
	const [rotationType, setRotationType] = useState<RotationType>("weekly");
	const [startDate, setStartDate] = useState(getNextMonday);
	const [rotationCount, setRotationCount] = useState(8);
	const [holidays, setHolidays] = useState<{ id: number; date: string }[]>([]);
	const holidayIdRef = useRef(0);

	const addMember = useCallback(() => {
		const trimmed = newMember.trim();
		if (trimmed && !members.includes(trimmed)) {
			setMembers((prev) => [...prev, trimmed]);
			setNewMember("");
		}
	}, [newMember, members]);

	const removeMember = useCallback((index: number) => {
		setMembers((prev) => prev.filter((_, i) => i !== index));
	}, []);

	const addHoliday = useCallback(() => {
		const id = ++holidayIdRef.current;
		setHolidays((prev) => [...prev, { id, date: "" }]);
	}, []);

	const updateHoliday = useCallback((id: number, value: string) => {
		setHolidays((prev) =>
			prev.map((h) => (h.id === id ? { ...h, date: value } : h)),
		);
	}, []);

	const removeHoliday = useCallback((id: number) => {
		setHolidays((prev) => prev.filter((h) => h.id !== id));
	}, []);

	const validHolidays = useMemo(
		() => holidays.filter((h) => h.date.length > 0).map((h) => h.date),
		[holidays],
	);

	const schedule = useMemo(
		() =>
			generateSchedule(
				members,
				rotationType,
				startDate,
				rotationCount,
				validHolidays,
			),
		[members, rotationType, startDate, rotationCount, validHolidays],
	);

	const markdownExport = useMemo(() => {
		const rotationLabel =
			rotationType === "daily"
				? "Daily"
				: rotationType === "weekly"
					? "Weekly"
					: "Biweekly";

		const lines = [
			"# On-Call Schedule",
			"",
			`**Rotation Type:** ${rotationLabel}`,
			`**Team Members:** ${members.join(", ")}`,
			`**Start Date:** ${startDate}`,
			`**Rotations:** ${rotationCount}`,
		];

		if (validHolidays.length > 0) {
			lines.push(`**Holiday Exclusions:** ${validHolidays.join(", ")}`);
		}

		lines.push(
			"",
			"| # | Assigned To | Start | End |",
			"|---|-------------|-------|-----|",
		);

		for (const [i, entry] of schedule.entries()) {
			lines.push(
				`| ${i + 1} | ${entry.member} | ${formatDateDisplay(entry.startDate)} | ${formatDateDisplay(entry.endDate)} |`,
			);
		}

		lines.push("", "---", "Generated by NearIRM On-Call Schedule Generator");

		return lines.join("\n");
	}, [
		members,
		rotationType,
		startDate,
		rotationCount,
		validHolidays,
		schedule,
	]);

	const downloadIcs = useCallback(() => {
		const events = schedule
			.map(
				(entry) =>
					`BEGIN:VEVENT\r\nDTSTART;VALUE=DATE:${formatDateIcal(entry.startDate)}\r\nDTEND;VALUE=DATE:${formatDateIcal(addDays(entry.endDate, 1))}\r\nSUMMARY:On-Call: ${entry.member}\r\nEND:VEVENT`,
			)
			.join("\r\n");

		const ics = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//NearIRM//On-Call Schedule//EN\r\n${events}\r\nEND:VCALENDAR`;

		const blob = new Blob([ics], { type: "text/calendar" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = "on-call-schedule.ics";
		a.click();
		URL.revokeObjectURL(url);
	}, [schedule]);

	return (
		<div className="space-y-8">
			{/* Team Members */}
			<Card>
				<CardHeader>
					<CardTitle>Team Members</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="flex flex-wrap gap-2">
						{members.map((member, index) => (
							<div
								className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm ${MEMBER_COLORS[index % MEMBER_COLORS.length]}`}
								key={member}
							>
								<span>{member}</span>
								<button
									className="opacity-60 transition-opacity hover:opacity-100"
									onClick={() => removeMember(index)}
									type="button"
								>
									<Trash2 className="size-3.5" />
									<span className="sr-only">Remove {member}</span>
								</button>
							</div>
						))}
					</div>
					<div className="flex gap-2">
						<Input
							onChange={(e) => setNewMember(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === "Enter") {
									e.preventDefault();
									addMember();
								}
							}}
							placeholder="New member name"
							value={newMember}
						/>
						<Button
							disabled={!newMember.trim()}
							onClick={addMember}
							size="sm"
							variant="outline"
						>
							<Plus className="mr-1 size-4" />
							Add
						</Button>
					</div>
				</CardContent>
			</Card>

			{/* Configuration */}
			<Card>
				<CardHeader>
					<CardTitle>Configuration</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="grid gap-4 sm:grid-cols-3">
						<div className="space-y-2">
							<Label htmlFor="rotation-type">Rotation Type</Label>
							<Select
								onValueChange={(value: RotationType) => setRotationType(value)}
								value={rotationType}
							>
								<SelectTrigger id="rotation-type">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="daily">Daily</SelectItem>
									<SelectItem value="weekly">Weekly</SelectItem>
									<SelectItem value="biweekly">Biweekly</SelectItem>
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<Label htmlFor="start-date">Start Date</Label>
							<Input
								id="start-date"
								onChange={(e) => setStartDate(e.target.value)}
								type="date"
								value={startDate}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="rotation-count">Number of Rotations</Label>
							<Input
								id="rotation-count"
								max={52}
								min={1}
								onChange={(e) => {
									const val = Number.parseInt(e.target.value, 10);
									if (!Number.isNaN(val) && val >= 1) {
										setRotationCount(val);
									}
								}}
								type="number"
								value={rotationCount}
							/>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* Holiday Exclusions */}
			<Card>
				<CardHeader>
					<CardTitle>Holiday Exclusions</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					{holidays.length === 0 && (
						<p className="text-muted-foreground text-sm">
							No holidays added. The schedule will run continuously.
						</p>
					)}
					<div className="flex flex-wrap gap-2">
						{holidays.map((holiday) => (
							<div className="flex items-center gap-2" key={holiday.id}>
								<Input
									className="w-44"
									onChange={(e) => updateHoliday(holiday.id, e.target.value)}
									type="date"
									value={holiday.date}
								/>
								<button
									className="text-muted-foreground transition-colors hover:text-destructive"
									onClick={() => removeHoliday(holiday.id)}
									type="button"
								>
									<Trash2 className="size-4" />
									<span className="sr-only">Remove holiday</span>
								</button>
							</div>
						))}
					</div>
					<Button onClick={addHoliday} size="sm" variant="outline">
						<Plus className="mr-1 size-4" />
						Add Holiday
					</Button>
				</CardContent>
			</Card>

			{/* Generated Schedule - Visual Grid */}
			{schedule.length > 0 && (
				<Card>
					<CardHeader>
						<CardTitle>Schedule</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="-mx-1 overflow-x-auto">
							<div className="flex flex-wrap gap-2 px-1 pb-4">
								{schedule.map((entry) => (
									<div
										className={`rounded-lg border px-4 py-3 text-sm ${MEMBER_COLORS[entry.colorIndex]}`}
										key={formatDateInput(entry.startDate)}
									>
										<p className="font-semibold">{entry.member}</p>
										<p className="mt-0.5 opacity-80">
											{formatDateDisplay(entry.startDate)}
											{entry.startDate.getTime() !==
												entry.endDate.getTime() && (
												<> &ndash; {formatDateDisplay(entry.endDate)}</>
											)}
										</p>
									</div>
								))}
							</div>
						</div>

						{/* Table View */}
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead className="w-12">#</TableHead>
									<TableHead>Assigned To</TableHead>
									<TableHead>Start</TableHead>
									<TableHead>End</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{schedule.map((entry, index) => (
									<TableRow key={formatDateInput(entry.startDate)}>
										<TableCell className="font-mono text-muted-foreground">
											{index + 1}
										</TableCell>
										<TableCell>
											<span
												className={`inline-block rounded px-2 py-0.5 text-sm ${MEMBER_COLORS[entry.colorIndex]}`}
											>
												{entry.member}
											</span>
										</TableCell>
										<TableCell className="font-mono text-sm">
											{formatDateDisplay(entry.startDate)}
										</TableCell>
										<TableCell className="font-mono text-sm">
											{formatDateDisplay(entry.endDate)}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</CardContent>
				</Card>
			)}

			{/* Export */}
			{schedule.length > 0 && (
				<div className="flex flex-wrap justify-end gap-2">
					<ExportButton content={markdownExport} filename="on-call-schedule" />
					<Button onClick={downloadIcs} size="sm" variant="outline">
						<Download className="mr-2 size-4" />
						Download .ics
					</Button>
				</div>
			)}
		</div>
	);
}
