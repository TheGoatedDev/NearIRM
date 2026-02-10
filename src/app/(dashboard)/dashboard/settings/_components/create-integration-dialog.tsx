"use client";

import { CheckCircle, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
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

interface CreateIntegrationDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	organizationId: string;
	onCreated: () => void;
}

type ResultStep = "form" | "result";

interface CreateResult {
	webhookUrl: string;
	apiKey: string;
}

export function CreateIntegrationDialog({
	open,
	onOpenChange,
	organizationId,
	onCreated,
}: CreateIntegrationDialogProps) {
	const [step, setStep] = useState<ResultStep>("form");
	const [name, setName] = useState("");
	const [type, setType] = useState<"grafana" | "generic" | "signoz">("generic");
	const [result, setResult] = useState<CreateResult | null>(null);

	const createMutation = api.integrations.create.useMutation({
		onSuccess: (data) => {
			const fullUrl =
				typeof window !== "undefined"
					? `${window.location.origin}${data.webhookUrl}`
					: data.webhookUrl;
			setResult({
				webhookUrl: fullUrl,
				apiKey: data.apiKey,
			});
			setStep("result");
		},
		onError: (err) => {
			toast.error(err.message);
		},
	});

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		if (!name.trim()) {
			toast.error("Please enter a name for the integration");
			return;
		}
		createMutation.mutate({
			organizationId,
			name: name.trim(),
			type,
		});
	};

	const handleClose = (newOpen: boolean) => {
		if (!newOpen) {
			if (step === "result") {
				onCreated();
			}
			// Reset state
			setStep("form");
			setName("");
			setType("generic");
			setResult(null);
		}
		onOpenChange(newOpen);
	};

	const handleCopyUrl = async () => {
		if (!result) return;
		try {
			await navigator.clipboard.writeText(result.webhookUrl);
			toast.success("Webhook URL copied");
		} catch {
			toast.error("Failed to copy URL");
		}
	};

	const handleCopyApiKey = async () => {
		if (!result) return;
		try {
			await navigator.clipboard.writeText(result.apiKey);
			toast.success("API key copied");
		} catch {
			toast.error("Failed to copy API key");
		}
	};

	return (
		<Dialog onOpenChange={handleClose} open={open}>
			<DialogContent>
				{step === "form" ? (
					<form onSubmit={handleSubmit}>
						<DialogHeader>
							<DialogTitle>Create Integration</DialogTitle>
							<DialogDescription>
								Set up a new webhook integration to receive alerts
							</DialogDescription>
						</DialogHeader>

						<div className="mt-4 space-y-4">
							<div className="space-y-2">
								<Label htmlFor="name">Name</Label>
								<Input
									autoFocus
									id="name"
									onChange={(e) => setName(e.target.value)}
									placeholder="e.g., Production Grafana"
									value={name}
								/>
							</div>

							<div className="space-y-2">
								<Label htmlFor="type">Type</Label>
								<Select
									onValueChange={(v) =>
										setType(v as "grafana" | "generic" | "signoz")
									}
									value={type}
								>
									<SelectTrigger className="w-full" id="type">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="grafana">Grafana</SelectItem>
										<SelectItem value="signoz">SigNoz</SelectItem>
										<SelectItem value="generic">Generic</SelectItem>
									</SelectContent>
								</Select>
							</div>
						</div>

						<DialogFooter className="mt-6">
							<Button
								onClick={() => handleClose(false)}
								type="button"
								variant="outline"
							>
								Cancel
							</Button>
							<Button disabled={createMutation.isPending} type="submit">
								{createMutation.isPending ? "Creating..." : "Create"}
							</Button>
						</DialogFooter>
					</form>
				) : (
					<>
						<DialogHeader>
							<DialogTitle className="flex items-center gap-2">
								<CheckCircle className="size-5 text-green-500" />
								Integration Created
							</DialogTitle>
							<DialogDescription>
								Your integration has been created successfully
							</DialogDescription>
						</DialogHeader>

						<div className="mt-4 space-y-4">
							<div className="space-y-2">
								<Label>Webhook URL</Label>
								<div className="flex items-center gap-2">
									<code className="flex-1 truncate rounded bg-muted px-2 py-1.5 font-mono text-xs">
										{result?.webhookUrl}
									</code>
									<Button
										onClick={handleCopyUrl}
										size="icon-sm"
										type="button"
										variant="ghost"
									>
										<Copy className="size-4" />
									</Button>
								</div>
							</div>

							<div className="space-y-2">
								<Label>API Key</Label>
								<div className="flex items-center gap-2">
									<code className="flex-1 truncate rounded bg-muted px-2 py-1.5 font-mono text-xs">
										{result?.apiKey}
									</code>
									<Button
										onClick={handleCopyApiKey}
										size="icon-sm"
										type="button"
										variant="ghost"
									>
										<Copy className="size-4" />
									</Button>
								</div>
								<p className="text-amber-600 text-sm dark:text-amber-400">
									Save this API key now - it cannot be retrieved again.
								</p>
							</div>
						</div>

						<DialogFooter className="mt-6">
							<Button onClick={() => handleClose(false)}>Done</Button>
						</DialogFooter>
					</>
				)}
			</DialogContent>
		</Dialog>
	);
}
