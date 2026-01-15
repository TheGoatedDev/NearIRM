"use client";

import { useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";

const severityOptions = ["low", "medium", "high", "critical"] as const;
const targetTypes = ["email", "webpush", "slack", "webhook"] as const;

type TargetType = (typeof targetTypes)[number];

const toUint8Array = (base64String: string) => {
	const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
	const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
	const rawData = atob(base64);
	const outputArray = new Uint8Array(rawData.length);
	for (let i = 0; i < rawData.length; i += 1) {
		outputArray[i] = rawData.charCodeAt(i);
	}
	return outputArray;
};

export function IrmDashboard() {
	const { data: organizations, isPending: orgsPending, refetch: refetchOrgs } =
		authClient.useListOrganizations();
	const { data: activeOrganization } = authClient.useActiveOrganization();

	const [orgName, setOrgName] = useState("");
	const [orgSlug, setOrgSlug] = useState("");
	const [selectedOrgId, setSelectedOrgId] = useState("");

	const [alertTitle, setAlertTitle] = useState("");
	const [alertBody, setAlertBody] = useState("");
	const [alertSeverity, setAlertSeverity] =
		useState<(typeof severityOptions)[number]>("low");

	const [targetName, setTargetName] = useState("");
	const [targetType, setTargetType] = useState<TargetType>("email");
	const [targetValue, setTargetValue] = useState("");

	const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);

	const organizationId = activeOrganization?.id ?? "";

	useEffect(() => {
		if (activeOrganization?.id && !selectedOrgId) {
			setSelectedOrgId(activeOrganization.id);
		}
	}, [activeOrganization?.id, selectedOrgId]);

	const alertsQuery = api.alert.list.useQuery(
		{ organizationId },
		{ enabled: Boolean(organizationId) },
	);
	const targetsQuery = api.target.list.useQuery(
		{ organizationId },
		{ enabled: Boolean(organizationId) },
	);
	const deliveriesQuery = api.delivery.list.useQuery(
		{
			organizationId,
			alertId: selectedAlertId ?? undefined,
		},
		{ enabled: Boolean(organizationId) },
	);

	const createAlert = api.alert.create.useMutation({
		onSuccess: async () => {
			await alertsQuery.refetch();
			setAlertTitle("");
			setAlertBody("");
		},
	});

	const sendAlert = api.delivery.send.useMutation({
		onSuccess: async () => {
			await deliveriesQuery.refetch();
		},
	});

	const createTarget = api.target.create.useMutation({
		onSuccess: async () => {
			await targetsQuery.refetch();
			setTargetName("");
			setTargetValue("");
		},
	});

	const deleteTarget = api.target.delete.useMutation({
		onSuccess: async () => {
			await targetsQuery.refetch();
		},
	});

	const createOrg = async () => {
		if (!orgName.trim()) return;
		const name = orgName.trim();
		const slug = orgSlug.trim() || name.toLowerCase().replace(/\s+/g, "-");
		await authClient.organization.create({ name, slug });
		setOrgName("");
		setOrgSlug("");
		await refetchOrgs?.();
	};

	const setActiveOrg = async () => {
		if (!selectedOrgId) return;
		await authClient.organization.setActive({
			organizationId: selectedOrgId,
		});
	};

	const alertRows = alertsQuery.data ?? [];
	const targetRows = targetsQuery.data ?? [];
	const deliveryRows = deliveriesQuery.data ?? [];

	const targetValueLabel = useMemo(() => {
		switch (targetType) {
			case "email":
				return "Email";
			case "slack":
				return "Slack webhook URL";
			case "webhook":
				return "Webhook URL";
			default:
				return "Value";
		}
	}, [targetType]);

	const handleCreateTarget = async () => {
		if (!organizationId || !targetName.trim()) return;

		if (targetType === "email") {
			if (!targetValue.trim()) return;
			createTarget.mutate({
				organizationId,
				name: targetName.trim(),
				type: "email",
				config: { email: targetValue.trim() },
			});
			return;
		}

		if (targetType === "slack") {
			if (!targetValue.trim()) return;
			createTarget.mutate({
				organizationId,
				name: targetName.trim(),
				type: "slack",
				config: { webhookUrl: targetValue.trim() },
			});
			return;
		}

		if (targetType === "webhook") {
			if (!targetValue.trim()) return;
			createTarget.mutate({
				organizationId,
				name: targetName.trim(),
				type: "webhook",
				config: { url: targetValue.trim() },
			});
			return;
		}

		if (targetType === "webpush") {
			await subscribeToWebPush();
		}
	};

	const subscribeToWebPush = async () => {
		if (!organizationId) return;
		const publicKey = process.env.NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY;
		if (!publicKey) return;

		const permission = await Notification.requestPermission();
		if (permission !== "granted") return;

		// SW is registered by SerwistProvider in layout - just wait for it
		const registration = await navigator.serviceWorker.ready;
		const subscription = await registration.pushManager.subscribe({
			userVisibleOnly: true,
			applicationServerKey: toUint8Array(publicKey),
		});

		const json = subscription.toJSON();
		if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) return;

		createTarget.mutate({
			organizationId,
			name: targetName.trim() || "Browser push",
			type: "webpush",
			config: {
				endpoint: json.endpoint,
				keys: {
					p256dh: json.keys.p256dh,
					auth: json.keys.auth,
				},
			},
		});
	};

	return (
		<div className="space-y-6">
			<Card>
				<CardHeader>
					<CardTitle>Organizations</CardTitle>
				</CardHeader>
				<CardContent className="grid gap-4 md:grid-cols-2">
					<div className="space-y-3">
						<Label>Switch active organization</Label>
						<Select
							value={selectedOrgId}
							onValueChange={setSelectedOrgId}
						>
							<SelectTrigger className="w-full">
								<SelectValue placeholder="Select org" />
							</SelectTrigger>
							<SelectContent>
								{organizations?.map((org) => (
									<SelectItem key={org.id} value={org.id}>
										{org.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<Button onClick={setActiveOrg} disabled={!selectedOrgId}>
							Set active
						</Button>
					</div>
					<div className="space-y-3">
						<Label>Create organization</Label>
						<Input
							placeholder="Organization name"
							value={orgName}
							onChange={(event) => setOrgName(event.target.value)}
						/>
						<Input
							placeholder="Slug (optional)"
							value={orgSlug}
							onChange={(event) => setOrgSlug(event.target.value)}
						/>
						<Button onClick={createOrg} disabled={!orgName.trim()}>
							Create org
						</Button>
						{orgsPending && (
							<p className="text-muted-foreground text-sm">Loading orgs…</p>
						)}
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Alerts</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="grid gap-3 md:grid-cols-2">
						<div className="space-y-3">
							<Label>Title</Label>
							<Input
								value={alertTitle}
								onChange={(event) => setAlertTitle(event.target.value)}
								placeholder="Database latency spike"
							/>
						</div>
						<div className="space-y-3">
							<Label>Severity</Label>
							<Select
								value={alertSeverity}
								onValueChange={(value) =>
									setAlertSeverity(value as (typeof severityOptions)[number])
								}
							>
								<SelectTrigger className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{severityOptions.map((severity) => (
										<SelectItem key={severity} value={severity}>
											{severity}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>
					<div className="space-y-3">
						<Label>Body</Label>
						<Textarea
							value={alertBody}
							onChange={(event) => setAlertBody(event.target.value)}
							rows={4}
						/>
					</div>
					<Button
						onClick={() =>
							createAlert.mutate({
								organizationId,
								title: alertTitle,
								body: alertBody,
								severity: alertSeverity,
							})
						}
						disabled={!organizationId || !alertTitle || !alertBody}
					>
						Create alert
					</Button>

					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Title</TableHead>
								<TableHead>Severity</TableHead>
								<TableHead>Actions</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{alertRows.map((alert) => (
								<TableRow key={alert.id}>
									<TableCell>{alert.title}</TableCell>
									<TableCell>
										<Badge variant="secondary">{alert.severity}</Badge>
									</TableCell>
									<TableCell className="space-x-2">
										<Button
											size="sm"
											onClick={() => {
												setSelectedAlertId(alert.id);
												sendAlert.mutate({
													organizationId,
													alertId: alert.id,
												});
											}}
											disabled={!organizationId}
										>
											Send
										</Button>
										<Button
											size="sm"
											variant="outline"
											onClick={() => setSelectedAlertId(alert.id)}
										>
											View deliveries
										</Button>
									</TableCell>
								</TableRow>
							))}
							{alertRows.length === 0 && (
								<TableRow>
									<TableCell colSpan={3} className="text-muted-foreground">
										No alerts yet.
									</TableCell>
								</TableRow>
							)}
						</TableBody>
					</Table>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Targets</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="grid gap-3 md:grid-cols-3">
						<div className="space-y-3">
							<Label>Name</Label>
							<Input
								value={targetName}
								onChange={(event) => setTargetName(event.target.value)}
								placeholder="On-call email"
							/>
						</div>
						<div className="space-y-3">
							<Label>Type</Label>
							<Select
								value={targetType}
								onValueChange={(value) => setTargetType(value as TargetType)}
							>
								<SelectTrigger className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{targetTypes.map((type) => (
										<SelectItem key={type} value={type}>
											{type}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						{targetType !== "webpush" && (
							<div className="space-y-3">
								<Label>{targetValueLabel}</Label>
								<Input
									value={targetValue}
									onChange={(event) => setTargetValue(event.target.value)}
									placeholder={targetValueLabel}
								/>
							</div>
						)}
					</div>
					<Button
						onClick={handleCreateTarget}
					disabled={
						!organizationId ||
						!targetName.trim() ||
						(targetType !== "webpush" && !targetValue.trim())
					}
					>
						{targetType === "webpush" ? "Subscribe browser" : "Add target"}
					</Button>

					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Name</TableHead>
								<TableHead>Type</TableHead>
								<TableHead>Status</TableHead>
								<TableHead />
							</TableRow>
						</TableHeader>
						<TableBody>
							{targetRows.map((target) => (
								<TableRow key={target.id}>
									<TableCell>{target.name}</TableCell>
									<TableCell>{target.type}</TableCell>
									<TableCell>
										{target.enabled ? (
											<Badge>Active</Badge>
										) : (
											<Badge variant="secondary">Disabled</Badge>
										)}
									</TableCell>
									<TableCell>
										<Button
											size="sm"
											variant="outline"
											onClick={() =>
												deleteTarget.mutate({
													organizationId,
													id: target.id,
												})
											}
										>
											Delete
										</Button>
									</TableCell>
								</TableRow>
							))}
							{targetRows.length === 0 && (
								<TableRow>
									<TableCell colSpan={4} className="text-muted-foreground">
										No targets yet.
									</TableCell>
								</TableRow>
							)}
						</TableBody>
					</Table>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Deliveries</CardTitle>
				</CardHeader>
				<CardContent>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Alert</TableHead>
								<TableHead>Target</TableHead>
								<TableHead>Status</TableHead>
								<TableHead>Error</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{deliveryRows.map((delivery) => (
								<TableRow key={delivery.id}>
									<TableCell>{delivery.alertId}</TableCell>
									<TableCell>{delivery.targetId}</TableCell>
									<TableCell>
										<Badge
											variant={delivery.status === "sent" ? "default" : "secondary"}
										>
											{delivery.status}
										</Badge>
									</TableCell>
									<TableCell className="text-muted-foreground">
										{delivery.error ?? "-"}
									</TableCell>
								</TableRow>
							))}
							{deliveryRows.length === 0 && (
								<TableRow>
									<TableCell colSpan={4} className="text-muted-foreground">
										No deliveries yet.
									</TableCell>
								</TableRow>
							)}
						</TableBody>
					</Table>
				</CardContent>
			</Card>
		</div>
	);
}
