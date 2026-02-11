"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { api } from "@/trpc/react";

interface CreateTargetDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	organizationId: string;
}

type TargetType = "email" | "slack" | "webhook" | "webpush" | "discord";

export function CreateTargetDialog({
	open,
	onOpenChange,
	organizationId,
}: CreateTargetDialogProps) {
	const [name, setName] = useState("");
	const [type, setType] = useState<TargetType | "">("");
	const [email, setEmail] = useState("");
	const [webhookUrl, setWebhookUrl] = useState("");
	const [url, setUrl] = useState("");
	const [endpoint, setEndpoint] = useState("");
	const [p256dh, setP256dh] = useState("");
	const [auth, setAuth] = useState("");
	const [discordWebhookUrl, setDiscordWebhookUrl] = useState("");

	const utils = api.useUtils();

	const createMutation = api.target.create.useMutation({
		onSuccess: () => {
			toast.success("Target created");
			void utils.target.list.invalidate();
			onOpenChange(false);
			resetForm();
		},
		onError: (err) => {
			toast.error(err.message || "Failed to create target");
		},
	});

	const resetForm = () => {
		setName("");
		setType("");
		setEmail("");
		setWebhookUrl("");
		setUrl("");
		setEndpoint("");
		setP256dh("");
		setAuth("");
		setDiscordWebhookUrl("");
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		if (!name.trim() || !type) {
			toast.error("Name and type are required");
			return;
		}

		// Build the config based on type
		if (type === "email") {
			if (!email) {
				toast.error("Email is required");
				return;
			}
			createMutation.mutate({
				organizationId,
				name: name.trim(),
				type: "email",
				config: { email },
			});
		} else if (type === "slack") {
			if (!webhookUrl) {
				toast.error("Webhook URL is required");
				return;
			}
			createMutation.mutate({
				organizationId,
				name: name.trim(),
				type: "slack",
				config: { webhookUrl },
			});
		} else if (type === "webhook") {
			if (!url) {
				toast.error("URL is required");
				return;
			}
			createMutation.mutate({
				organizationId,
				name: name.trim(),
				type: "webhook",
				config: { url },
			});
		} else if (type === "webpush") {
			if (!endpoint || !p256dh || !auth) {
				toast.error("All Web Push fields are required");
				return;
			}
			createMutation.mutate({
				organizationId,
				name: name.trim(),
				type: "webpush",
				config: {
					endpoint,
					keys: { p256dh, auth },
				},
			});
		} else if (type === "discord") {
			if (!discordWebhookUrl) {
				toast.error("Discord Webhook URL is required");
				return;
			}
			createMutation.mutate({
				organizationId,
				name: name.trim(),
				type: "discord",
				config: { webhookUrl: discordWebhookUrl },
			});
		}
	};

	return (
		<Dialog onOpenChange={onOpenChange} open={open}>
			<DialogContent className="sm:max-w-[425px]">
				<DialogHeader>
					<DialogTitle>Create Notification Target</DialogTitle>
					<DialogDescription>
						Create a notification target for direct channel delivery.
					</DialogDescription>
				</DialogHeader>

				<form className="space-y-4" onSubmit={handleSubmit}>
					{/* Name */}
					<div className="space-y-2">
						<Label htmlFor="name">Name</Label>
						<Input
							id="name"
							onChange={(e) => setName(e.target.value)}
							placeholder="Production Slack Channel"
							value={name}
						/>
					</div>

					{/* Type */}
					<div className="space-y-2">
						<Label htmlFor="type">Type</Label>
						<Select
							onValueChange={(value) => setType(value as TargetType)}
							value={type}
						>
							<SelectTrigger id="type">
								<SelectValue placeholder="Select type" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="email">Email</SelectItem>
								<SelectItem value="slack">Slack</SelectItem>
								<SelectItem value="discord">Discord</SelectItem>
								<SelectItem value="webhook">Webhook</SelectItem>
								<SelectItem value="webpush">Web Push</SelectItem>
							</SelectContent>
						</Select>
					</div>

					{/* Conditional fields based on type */}
					{type === "email" && (
						<div className="space-y-2">
							<Label htmlFor="email">Email Address</Label>
							<Input
								id="email"
								onChange={(e) => setEmail(e.target.value)}
								placeholder="alerts@example.com"
								type="email"
								value={email}
							/>
						</div>
					)}

					{type === "slack" && (
						<div className="space-y-2">
							<Label htmlFor="webhookUrl">Slack Webhook URL</Label>
							<Input
								id="webhookUrl"
								onChange={(e) => setWebhookUrl(e.target.value)}
								placeholder="https://hooks.slack.com/services/..."
								type="url"
								value={webhookUrl}
							/>
						</div>
					)}

					{type === "discord" && (
						<div className="space-y-2">
							<Label htmlFor="discordWebhookUrl">Discord Webhook URL</Label>
							<Input
								id="discordWebhookUrl"
								onChange={(e) => setDiscordWebhookUrl(e.target.value)}
								placeholder="https://discord.com/api/webhooks/..."
								type="url"
								value={discordWebhookUrl}
							/>
						</div>
					)}

					{type === "webhook" && (
						<div className="space-y-2">
							<Label htmlFor="url">Webhook URL</Label>
							<Input
								id="url"
								onChange={(e) => setUrl(e.target.value)}
								placeholder="https://api.example.com/webhook"
								type="url"
								value={url}
							/>
						</div>
					)}

					{type === "webpush" && (
						<>
							<div className="space-y-2">
								<Label htmlFor="endpoint">Endpoint</Label>
								<Input
									id="endpoint"
									onChange={(e) => setEndpoint(e.target.value)}
									placeholder="https://..."
									type="url"
									value={endpoint}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="p256dh">P256dh Key</Label>
								<Input
									id="p256dh"
									onChange={(e) => setP256dh(e.target.value)}
									placeholder="Base64 encoded key"
									value={p256dh}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="auth">Auth Key</Label>
								<Input
									id="auth"
									onChange={(e) => setAuth(e.target.value)}
									placeholder="Base64 encoded key"
									value={auth}
								/>
							</div>
						</>
					)}

					{/* Actions */}
					<div className="flex justify-end gap-2">
						<Button
							disabled={createMutation.isPending}
							onClick={() => {
								onOpenChange(false);
								resetForm();
							}}
							type="button"
							variant="outline"
						>
							Cancel
						</Button>
						<Button disabled={createMutation.isPending} type="submit">
							{createMutation.isPending ? "Creating..." : "Create"}
						</Button>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
}
