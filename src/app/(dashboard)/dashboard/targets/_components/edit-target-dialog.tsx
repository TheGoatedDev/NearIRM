"use client";

import { type FormEvent, useEffect, useState } from "react";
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
import { api } from "@/trpc/react";
import type { TargetListItem } from "./target-columns";

interface EditTargetDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	organizationId: string;
	target: TargetListItem;
}

interface FormState {
	name: string;
	email: string;
	webhookUrl: string;
	url: string;
	discordWebhookUrl: string;
	pushoverAppToken: string;
	pushoverUserKey: string;
}

const initialFormState: FormState = {
	name: "",
	email: "",
	webhookUrl: "",
	url: "",
	discordWebhookUrl: "",
	pushoverAppToken: "",
	pushoverUserKey: "",
};

const targetTypeLabels: Record<TargetListItem["type"], string> = {
	email: "Email",
	webpush: "Web Push",
	slack: "Slack",
	webhook: "Webhook",
	discord: "Discord",
	pushover: "Pushover",
};

function formStateFromTarget(target: TargetListItem): FormState {
	const config = target.config as Record<string, unknown>;
	return {
		...initialFormState,
		name: target.name,
		email: target.type === "email" ? String(config.email ?? "") : "",
		webhookUrl: target.type === "slack" ? String(config.webhookUrl ?? "") : "",
		url: target.type === "webhook" ? String(config.url ?? "") : "",
		discordWebhookUrl:
			target.type === "discord" ? String(config.webhookUrl ?? "") : "",
		pushoverUserKey:
			target.type === "pushover" ? String(config.userKey ?? "") : "",
	};
}

export function EditTargetDialog({
	open,
	onOpenChange,
	organizationId,
	target,
}: EditTargetDialogProps) {
	const [form, setForm] = useState<FormState>(() =>
		formStateFromTarget(target),
	);
	const utils = api.useUtils();

	useEffect(() => {
		if (open) setForm(formStateFromTarget(target));
	}, [open, target]);

	const updateMutation = api.target.update.useMutation({
		onSuccess: () => {
			toast.success("Target updated");
			void utils.target.list.invalidate();
			void utils.target.getById.invalidate();
			onOpenChange(false);
		},
		onError: (err) => {
			toast.error(err.message || "Failed to update target");
		},
	});

	const handleSubmit = (e: FormEvent) => {
		e.preventDefault();

		const name = form.name.trim();
		if (!name) {
			toast.error("Name is required");
			return;
		}

		const updates: {
			organizationId: string;
			id: string;
			name?: string;
			config?: unknown;
		} = { organizationId, id: target.id };

		if (name !== target.name) updates.name = name;

		if (target.type === "email") {
			if (!form.email.trim()) {
				toast.error("Email is required");
				return;
			}
			const config = { email: form.email.trim() };
			if (JSON.stringify(config) !== JSON.stringify(target.config)) {
				updates.config = config;
			}
		}

		if (target.type === "slack") {
			if (!form.webhookUrl.trim()) {
				toast.error("Webhook URL is required");
				return;
			}
			const config = { webhookUrl: form.webhookUrl.trim() };
			if (JSON.stringify(config) !== JSON.stringify(target.config)) {
				updates.config = config;
			}
		}

		if (target.type === "discord") {
			if (!form.discordWebhookUrl.trim()) {
				toast.error("Discord Webhook URL is required");
				return;
			}
			const config = { webhookUrl: form.discordWebhookUrl.trim() };
			if (JSON.stringify(config) !== JSON.stringify(target.config)) {
				updates.config = config;
			}
		}

		if (target.type === "webhook") {
			if (!form.url.trim()) {
				toast.error("URL is required");
				return;
			}
			const config = { url: form.url.trim() };
			if (JSON.stringify(config) !== JSON.stringify(target.config)) {
				updates.config = config;
			}
		}

		if (target.type === "pushover") {
			if (!form.pushoverUserKey.trim()) {
				toast.error("Pushover user/group key is required");
				return;
			}
			const config = {
				appToken: form.pushoverAppToken.trim(),
				userKey: form.pushoverUserKey.trim(),
			};
			const previousUserKey = String(
				(target.config as { userKey?: string }).userKey ?? "",
			);
			if (config.appToken || config.userKey !== previousUserKey) {
				updates.config = config;
			}
		}

		// Web Push subscriptions are browser-generated; edit only the label here.
		if (!updates.name && updates.config === undefined) {
			onOpenChange(false);
			return;
		}

		updateMutation.mutate(updates);
	};

	return (
		<Dialog onOpenChange={onOpenChange} open={open}>
			<DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[425px]">
				<DialogHeader>
					<DialogTitle>Edit Notification Target</DialogTitle>
					<DialogDescription>
						Update this target without changing its delivery type.
					</DialogDescription>
				</DialogHeader>

				<form className="space-y-4" onSubmit={handleSubmit}>
					<div className="space-y-2">
						<Label htmlFor="edit-target-name">Name</Label>
						<Input
							disabled={updateMutation.isPending}
							id="edit-target-name"
							onChange={(e) => setForm({ ...form, name: e.target.value })}
							placeholder="Production Slack Channel"
							value={form.name}
						/>
					</div>

					<div className="space-y-2">
						<Label htmlFor="edit-target-type">Type</Label>
						<Input
							disabled
							id="edit-target-type"
							value={targetTypeLabels[target.type]}
						/>
					</div>

					{target.type === "email" && (
						<div className="space-y-2">
							<Label htmlFor="edit-target-email">Email Address</Label>
							<Input
								disabled={updateMutation.isPending}
								id="edit-target-email"
								onChange={(e) => setForm({ ...form, email: e.target.value })}
								placeholder="alerts@example.com"
								type="email"
								value={form.email}
							/>
						</div>
					)}

					{target.type === "slack" && (
						<div className="space-y-2">
							<Label htmlFor="edit-target-slack-url">Slack Webhook URL</Label>
							<Input
								disabled={updateMutation.isPending}
								id="edit-target-slack-url"
								onChange={(e) =>
									setForm({ ...form, webhookUrl: e.target.value })
								}
								placeholder="https://hooks.slack.com/services/..."
								type="url"
								value={form.webhookUrl}
							/>
						</div>
					)}

					{target.type === "discord" && (
						<div className="space-y-2">
							<Label htmlFor="edit-target-discord-url">
								Discord Webhook URL
							</Label>
							<Input
								disabled={updateMutation.isPending}
								id="edit-target-discord-url"
								onChange={(e) =>
									setForm({ ...form, discordWebhookUrl: e.target.value })
								}
								placeholder="https://discord.com/api/webhooks/..."
								type="url"
								value={form.discordWebhookUrl}
							/>
						</div>
					)}

					{target.type === "webhook" && (
						<div className="space-y-2">
							<Label htmlFor="edit-target-url">Webhook URL</Label>
							<Input
								disabled={updateMutation.isPending}
								id="edit-target-url"
								onChange={(e) => setForm({ ...form, url: e.target.value })}
								placeholder="https://api.example.com/webhook"
								type="url"
								value={form.url}
							/>
						</div>
					)}

					{target.type === "pushover" && (
						<>
							<div className="space-y-2">
								<Label htmlFor="edit-target-pushover-token">
									Pushover App Token
								</Label>
								<Input
									disabled={updateMutation.isPending}
									id="edit-target-pushover-token"
									onChange={(e) =>
										setForm({ ...form, pushoverAppToken: e.target.value })
									}
									placeholder="Leave blank to keep existing token"
									type="password"
									value={form.pushoverAppToken}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="edit-target-pushover-user-key">
									Pushover User/Group Key
								</Label>
								<Input
									disabled={updateMutation.isPending}
									id="edit-target-pushover-user-key"
									onChange={(e) =>
										setForm({ ...form, pushoverUserKey: e.target.value })
									}
									placeholder="30-character user or group key"
									value={form.pushoverUserKey}
								/>
							</div>
						</>
					)}

					{target.type === "webpush" && (
						<p className="text-muted-foreground text-sm">
							Browser push subscription details are generated by the browser. To
							change them, delete this target and subscribe again.
						</p>
					)}

					<div className="flex justify-end gap-2">
						<Button
							disabled={updateMutation.isPending}
							onClick={() => onOpenChange(false)}
							type="button"
							variant="outline"
						>
							Cancel
						</Button>
						<Button disabled={updateMutation.isPending} type="submit">
							{updateMutation.isPending ? "Saving..." : "Save"}
						</Button>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
}
