"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/trpc/react";

interface PolicyFormProps {
	mode: "create" | "edit";
	organizationId: string;
	policy?: {
		id: string;
		name: string;
		description: string | null;
		matchingRules: {
			severity?: string[];
			sources?: string[];
			labels?: Array<{ key: string; operator: "equals" | "exists"; value: string }>;
		} | null;
		escalationSteps: Array<{
			id: string;
			stepNumber: number;
			targetType: "team" | "schedule" | "user";
			targetTeamId: string | null;
			targetScheduleId: string | null;
			targetUserId: string | null;
			timeoutMinutes: number;
			notificationTier: "standard" | "important" | "critical";
		}>;
	};
}

export function PolicyForm({ mode, organizationId, policy }: PolicyFormProps) {
	const router = useRouter();

	// Form state - placeholder until Task 2
	const [name, setName] = useState(policy?.name ?? "");
	const [description, setDescription] = useState(policy?.description ?? "");

	// Placeholder - will be implemented in Task 2
	return (
		<Card>
			<CardHeader>
				<CardTitle>{mode === "create" ? "Create Policy" : "Edit Policy"}</CardTitle>
			</CardHeader>
			<CardContent className="space-y-4">
				<div className="space-y-2">
					<Label htmlFor="name">Name</Label>
					<Input
						id="name"
						value={name}
						onChange={(e) => setName(e.target.value)}
						placeholder="Policy name"
					/>
				</div>
				<div className="space-y-2">
					<Label htmlFor="description">Description</Label>
					<Textarea
						id="description"
						value={description}
						onChange={(e) => setDescription(e.target.value)}
						placeholder="Optional description"
					/>
				</div>
				<p className="text-sm text-muted-foreground">
					Full form implementation coming in Task 2...
				</p>
			</CardContent>
		</Card>
	);
}
