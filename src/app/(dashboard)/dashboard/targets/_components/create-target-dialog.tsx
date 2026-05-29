"use client";

import { useReducer } from "react";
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

type TargetType =
	| "email"
	| "slack"
	| "webhook"
	| "webpush"
	| "discord"
	| "pushover";

interface FormState {
	name: string;
	type: TargetType | "";
	email: string;
	webhookUrl: string;
	url: string;
	endpoint: string;
	p256dh: string;
	auth: string;
	discordWebhookUrl: string;
	pushoverAppToken: string;
	pushoverUserKey: string;
}

type FormAction =
	| { type: "SET_NAME"; value: string }
	| { type: "SET_TYPE"; value: TargetType | "" }
	| { type: "SET_EMAIL"; value: string }
	| { type: "SET_WEBHOOK_URL"; value: string }
	| { type: "SET_URL"; value: string }
	| { type: "SET_ENDPOINT"; value: string }
	| { type: "SET_P256DH"; value: string }
	| { type: "SET_AUTH"; value: string }
	| { type: "SET_DISCORD_WEBHOOK_URL"; value: string }
	| { type: "SET_PUSHOVER_APP_TOKEN"; value: string }
	| { type: "SET_PUSHOVER_USER_KEY"; value: string }
	| { type: "RESET" };

const initialFormState: FormState = {
	name: "",
	type: "",
	email: "",
	webhookUrl: "",
	url: "",
	endpoint: "",
	p256dh: "",
	auth: "",
	discordWebhookUrl: "",
	pushoverAppToken: "",
	pushoverUserKey: "",
};

function formReducer(state: FormState, action: FormAction): FormState {
	switch (action.type) {
		case "SET_NAME":
			return { ...state, name: action.value };
		case "SET_TYPE":
			return { ...state, type: action.value };
		case "SET_EMAIL":
			return { ...state, email: action.value };
		case "SET_WEBHOOK_URL":
			return { ...state, webhookUrl: action.value };
		case "SET_URL":
			return { ...state, url: action.value };
		case "SET_ENDPOINT":
			return { ...state, endpoint: action.value };
		case "SET_P256DH":
			return { ...state, p256dh: action.value };
		case "SET_AUTH":
			return { ...state, auth: action.value };
		case "SET_DISCORD_WEBHOOK_URL":
			return { ...state, discordWebhookUrl: action.value };
		case "SET_PUSHOVER_APP_TOKEN":
			return { ...state, pushoverAppToken: action.value };
		case "SET_PUSHOVER_USER_KEY":
			return { ...state, pushoverUserKey: action.value };
		case "RESET":
			return initialFormState;
	}
}

export function CreateTargetDialog({
	open,
	onOpenChange,
	organizationId,
}: CreateTargetDialogProps) {
	const [form, dispatch] = useReducer(formReducer, initialFormState);

	const utils = api.useUtils();

	const createMutation = api.target.create.useMutation({
		onSuccess: () => {
			toast.success("Target created");
			void utils.target.list.invalidate();
			onOpenChange(false);
			dispatch({ type: "RESET" });
		},
		onError: (err) => {
			toast.error(err.message || "Failed to create target");
		},
	});

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		if (!form.name.trim() || !form.type) {
			toast.error("Name and type are required");
			return;
		}

		// Build the config based on type
		if (form.type === "email") {
			if (!form.email) {
				toast.error("Email is required");
				return;
			}
			createMutation.mutate({
				organizationId,
				name: form.name.trim(),
				type: "email",
				config: { email: form.email },
			});
		} else if (form.type === "slack") {
			if (!form.webhookUrl) {
				toast.error("Webhook URL is required");
				return;
			}
			createMutation.mutate({
				organizationId,
				name: form.name.trim(),
				type: "slack",
				config: { webhookUrl: form.webhookUrl },
			});
		} else if (form.type === "webhook") {
			if (!form.url) {
				toast.error("URL is required");
				return;
			}
			createMutation.mutate({
				organizationId,
				name: form.name.trim(),
				type: "webhook",
				config: { url: form.url },
			});
		} else if (form.type === "webpush") {
			if (!form.endpoint || !form.p256dh || !form.auth) {
				toast.error("All Web Push fields are required");
				return;
			}
			createMutation.mutate({
				organizationId,
				name: form.name.trim(),
				type: "webpush",
				config: {
					endpoint: form.endpoint,
					keys: { p256dh: form.p256dh, auth: form.auth },
				},
			});
		} else if (form.type === "discord") {
			if (!form.discordWebhookUrl) {
				toast.error("Discord Webhook URL is required");
				return;
			}
			createMutation.mutate({
				organizationId,
				name: form.name.trim(),
				type: "discord",
				config: { webhookUrl: form.discordWebhookUrl },
			});
		} else if (form.type === "pushover") {
			if (!form.pushoverAppToken || !form.pushoverUserKey) {
				toast.error("Pushover app token and user/group key are required");
				return;
			}
			createMutation.mutate({
				organizationId,
				name: form.name.trim(),
				type: "pushover",
				config: {
					appToken: form.pushoverAppToken.trim(),
					userKey: form.pushoverUserKey.trim(),
				},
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
							onChange={(e) =>
								dispatch({ type: "SET_NAME", value: e.target.value })
							}
							placeholder="Production Slack Channel"
							value={form.name}
						/>
					</div>

					{/* Type */}
					<div className="space-y-2">
						<Label htmlFor="type">Type</Label>
						<Select
							onValueChange={(value) =>
								dispatch({ type: "SET_TYPE", value: value as TargetType })
							}
							value={form.type}
						>
							<SelectTrigger id="type">
								<SelectValue placeholder="Select type" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="email">Email</SelectItem>
								<SelectItem value="slack">Slack</SelectItem>
								<SelectItem value="discord">Discord</SelectItem>
								<SelectItem value="pushover">Pushover</SelectItem>
								<SelectItem value="webhook">Webhook</SelectItem>
								<SelectItem value="webpush">Web Push</SelectItem>
							</SelectContent>
						</Select>
					</div>

					{/* Conditional fields based on type */}
					{form.type === "email" && (
						<div className="space-y-2">
							<Label htmlFor="email">Email Address</Label>
							<Input
								id="email"
								onChange={(e) =>
									dispatch({ type: "SET_EMAIL", value: e.target.value })
								}
								placeholder="alerts@example.com"
								type="email"
								value={form.email}
							/>
						</div>
					)}

					{form.type === "slack" && (
						<div className="space-y-2">
							<Label htmlFor="webhookUrl">Slack Webhook URL</Label>
							<Input
								id="webhookUrl"
								onChange={(e) =>
									dispatch({ type: "SET_WEBHOOK_URL", value: e.target.value })
								}
								placeholder="https://hooks.slack.com/services/..."
								type="url"
								value={form.webhookUrl}
							/>
						</div>
					)}

					{form.type === "discord" && (
						<div className="space-y-2">
							<Label htmlFor="discordWebhookUrl">Discord Webhook URL</Label>
							<Input
								id="discordWebhookUrl"
								onChange={(e) =>
									dispatch({
										type: "SET_DISCORD_WEBHOOK_URL",
										value: e.target.value,
									})
								}
								placeholder="https://discord.com/api/webhooks/..."
								type="url"
								value={form.discordWebhookUrl}
							/>
						</div>
					)}

					{form.type === "webhook" && (
						<div className="space-y-2">
							<Label htmlFor="url">Webhook URL</Label>
							<Input
								id="url"
								onChange={(e) =>
									dispatch({ type: "SET_URL", value: e.target.value })
								}
								placeholder="https://api.example.com/webhook"
								type="url"
								value={form.url}
							/>
						</div>
					)}

					{form.type === "pushover" && (
						<>
							<div className="space-y-2">
								<Label htmlFor="pushoverAppToken">Pushover App Token</Label>
								<Input
									id="pushoverAppToken"
									onChange={(e) =>
										dispatch({
											type: "SET_PUSHOVER_APP_TOKEN",
											value: e.target.value,
										})
									}
									placeholder="30-character application token"
									type="password"
									value={form.pushoverAppToken}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="pushoverUserKey">Pushover User/Group Key</Label>
								<Input
									id="pushoverUserKey"
									onChange={(e) =>
										dispatch({
											type: "SET_PUSHOVER_USER_KEY",
											value: e.target.value,
										})
									}
									placeholder="30-character user or group key"
									value={form.pushoverUserKey}
								/>
							</div>
						</>
					)}

					{form.type === "webpush" && (
						<>
							<div className="space-y-2">
								<Label htmlFor="endpoint">Endpoint</Label>
								<Input
									id="endpoint"
									onChange={(e) =>
										dispatch({ type: "SET_ENDPOINT", value: e.target.value })
									}
									placeholder="https://..."
									type="url"
									value={form.endpoint}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="p256dh">P256dh Key</Label>
								<Input
									id="p256dh"
									onChange={(e) =>
										dispatch({ type: "SET_P256DH", value: e.target.value })
									}
									placeholder="Base64 encoded key"
									value={form.p256dh}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="auth">Auth Key</Label>
								<Input
									id="auth"
									onChange={(e) =>
										dispatch({ type: "SET_AUTH", value: e.target.value })
									}
									placeholder="Base64 encoded key"
									value={form.auth}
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
								dispatch({ type: "RESET" });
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
