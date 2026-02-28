"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";

interface Step {
	id: string;
	title: string;
	description: string;
}

const SERVICE_TYPES = [
	"API",
	"Database",
	"Cache",
	"Queue",
	"Web Application",
	"Microservice",
] as const;

function createStep(): Step {
	return { id: crypto.randomUUID(), title: "", description: "" };
}

function createInitialSteps(count: number): Step[] {
	return Array.from({ length: count }, () => createStep());
}

export function RunbookGenerator() {
	const [serviceName, setServiceName] = useState("");
	const [serviceType, setServiceType] = useState<string>("");
	const [steps, setSteps] = useState<Step[]>(() => createInitialSteps(3));
	const [rollbackSteps, setRollbackSteps] = useState<Step[]>(() =>
		createInitialSteps(2),
	);

	const updateStep = useCallback(
		(
			setter: React.Dispatch<React.SetStateAction<Step[]>>,
			id: string,
			field: "title" | "description",
			value: string,
		) => {
			setter((prev) =>
				prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)),
			);
		},
		[],
	);

	const addStep = useCallback(
		(setter: React.Dispatch<React.SetStateAction<Step[]>>) => {
			setter((prev) => [...prev, createStep()]);
		},
		[],
	);

	const removeStep = useCallback(
		(setter: React.Dispatch<React.SetStateAction<Step[]>>, id: string) => {
			setter((prev) => prev.filter((s) => s.id !== id));
		},
		[],
	);

	const moveStep = useCallback(
		(
			setter: React.Dispatch<React.SetStateAction<Step[]>>,
			index: number,
			direction: "up" | "down",
		) => {
			setter((prev) => {
				const newSteps = [...prev];
				const targetIndex = direction === "up" ? index - 1 : index + 1;
				if (targetIndex < 0 || targetIndex >= newSteps.length) return prev;
				const temp = newSteps[targetIndex];
				const current = newSteps[index];
				if (temp === undefined || current === undefined) return prev;
				newSteps[targetIndex] = current;
				newSteps[index] = temp;
				return newSteps;
			});
		},
		[],
	);

	const markdown = useMemo(() => {
		const date = new Date().toLocaleDateString("en-US", {
			year: "numeric",
			month: "long",
			day: "numeric",
		});

		const responseSection = steps
			.map((step, i) => {
				const desc = step.description
					? `\n   ${step.description}`
					: "\n   _No description provided._";
				return `${i + 1}. **${step.title || "Untitled Step"}**${desc}`;
			})
			.join("\n\n");

		const rollbackSection = rollbackSteps
			.map((step, i) => {
				const desc = step.description
					? `\n   ${step.description}`
					: "\n   _No description provided._";
				return `${i + 1}. **${step.title || "Untitled Step"}**${desc}`;
			})
			.join("\n\n");

		return `# Runbook: ${serviceName || "Unnamed Service"}

**Service Type:** ${serviceType || "Not specified"}
**Last Updated:** ${date}

## Prerequisites

- Access to monitoring dashboard
- Required permissions for ${serviceType || "the service"}

## Response Steps

${responseSection}

## Rollback Procedure

${rollbackSection}

## Contacts

| Role | Name | Contact |
|------|------|---------|
| On-Call Engineer | | |
| Service Owner | | |
`;
	}, [serviceName, serviceType, steps, rollbackSteps]);

	return (
		<div className="grid gap-8 lg:grid-cols-2">
			{/* Configuration */}
			<div className="space-y-6">
				<Card>
					<CardHeader>
						<CardTitle>Service Details</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="space-y-2">
							<Label htmlFor="service-name">Service Name</Label>
							<Input
								id="service-name"
								onChange={(e) => setServiceName(e.target.value)}
								placeholder="e.g. Payment Gateway"
								value={serviceName}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="service-type">Service Type</Label>
							<Select onValueChange={setServiceType} value={serviceType}>
								<SelectTrigger id="service-type">
									<SelectValue placeholder="Select a service type" />
								</SelectTrigger>
								<SelectContent>
									{SERVICE_TYPES.map((type) => (
										<SelectItem key={type} value={type}>
											{type}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</CardContent>
				</Card>

				{/* Response Steps */}
				<Card>
					<CardHeader>
						<CardTitle>Response Steps</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						{steps.map((step, index) => (
							<StepEditor
								index={index}
								key={step.id}
								onDescriptionChange={(value) =>
									updateStep(setSteps, step.id, "description", value)
								}
								onMoveDown={() => moveStep(setSteps, index, "down")}
								onMoveUp={() => moveStep(setSteps, index, "up")}
								onRemove={() => removeStep(setSteps, step.id)}
								onTitleChange={(value) =>
									updateStep(setSteps, step.id, "title", value)
								}
								showMoveDown={index < steps.length - 1}
								showMoveUp={index > 0}
								step={step}
								totalSteps={steps.length}
							/>
						))}
						<Button
							className="w-full"
							onClick={() => addStep(setSteps)}
							size="sm"
							variant="outline"
						>
							<Plus className="mr-2 size-4" />
							Add Step
						</Button>
					</CardContent>
				</Card>

				{/* Rollback Steps */}
				<Card>
					<CardHeader>
						<CardTitle>Rollback Procedure</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						{rollbackSteps.map((step, index) => (
							<StepEditor
								index={index}
								key={step.id}
								onDescriptionChange={(value) =>
									updateStep(setRollbackSteps, step.id, "description", value)
								}
								onMoveDown={() => moveStep(setRollbackSteps, index, "down")}
								onMoveUp={() => moveStep(setRollbackSteps, index, "up")}
								onRemove={() => removeStep(setRollbackSteps, step.id)}
								onTitleChange={(value) =>
									updateStep(setRollbackSteps, step.id, "title", value)
								}
								showMoveDown={index < rollbackSteps.length - 1}
								showMoveUp={index > 0}
								step={step}
								totalSteps={rollbackSteps.length}
							/>
						))}
						<Button
							className="w-full"
							onClick={() => addStep(setRollbackSteps)}
							size="sm"
							variant="outline"
						>
							<Plus className="mr-2 size-4" />
							Add Rollback Step
						</Button>
					</CardContent>
				</Card>
			</div>

			{/* Preview */}
			<div className="space-y-4 lg:sticky lg:top-8 lg:self-start">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between">
						<CardTitle>Preview</CardTitle>
						<ExportButton
							content={markdown}
							filename={`runbook-${serviceName ? serviceName.toLowerCase().replace(/\s+/g, "-") : "template"}`}
						/>
					</CardHeader>
					<CardContent>
						<pre className="max-h-[70vh] overflow-auto rounded-lg border bg-muted/50 p-4 font-mono text-sm leading-relaxed">
							{markdown}
						</pre>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}

interface StepEditorProps {
	step: Step;
	index: number;
	totalSteps: number;
	showMoveUp: boolean;
	showMoveDown: boolean;
	onTitleChange: (value: string) => void;
	onDescriptionChange: (value: string) => void;
	onRemove: () => void;
	onMoveUp: () => void;
	onMoveDown: () => void;
}

function StepEditor({
	step,
	index,
	totalSteps,
	showMoveUp,
	showMoveDown,
	onTitleChange,
	onDescriptionChange,
	onRemove,
	onMoveUp,
	onMoveDown,
}: StepEditorProps) {
	return (
		<div className="space-y-3 rounded-lg border p-4">
			<div className="flex items-center gap-2">
				<span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-primary text-xs">
					{index + 1}
				</span>
				<Input
					className="flex-1"
					onChange={(e) => onTitleChange(e.target.value)}
					placeholder="Step title"
					value={step.title}
				/>
				<div className="flex shrink-0 gap-1">
					{showMoveUp && (
						<Button onClick={onMoveUp} size="icon" variant="ghost">
							<ArrowUp className="size-4" />
							<span className="sr-only">Move up</span>
						</Button>
					)}
					{showMoveDown && (
						<Button onClick={onMoveDown} size="icon" variant="ghost">
							<ArrowDown className="size-4" />
							<span className="sr-only">Move down</span>
						</Button>
					)}
					{totalSteps > 1 && (
						<Button onClick={onRemove} size="icon" variant="ghost">
							<Trash2 className="size-4 text-destructive" />
							<span className="sr-only">Remove step</span>
						</Button>
					)}
				</div>
			</div>
			<Textarea
				onChange={(e) => onDescriptionChange(e.target.value)}
				placeholder="Describe what to do in this step..."
				rows={2}
				value={step.description}
			/>
		</div>
	);
}
