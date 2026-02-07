"use client";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type Tier = "standard" | "important" | "critical";
type Channel = "push" | "whatsapp_message" | "whatsapp_call" | null;

interface PreferenceTierCardProps {
	tier: Tier;
	currentChannel: Channel;
	whatsappVerified: boolean;
	onChannelChange: (channel: string) => void;
	onSetupWhatsApp: () => void;
	disabled?: boolean;
	enabledChannels?: string[];
}

const tierDisplayData: Record<
	Tier,
	{ title: string; description: string; color: string }
> = {
	standard: {
		title: "Standard Alerts",
		description: "Regular notifications",
		color: "border-l-blue-500",
	},
	important: {
		title: "Important Alerts",
		description: "Elevated priority notifications",
		color: "border-l-amber-500",
	},
	critical: {
		title: "Critical Escalations",
		description: "Highest priority alerts",
		color: "border-l-red-500",
	},
};

const channelOptions = [
	{ value: "push", label: "Push Notification", requiresWhatsApp: false },
	{
		value: "whatsapp_message",
		label: "WhatsApp Message",
		requiresWhatsApp: true,
	},
];

export function PreferenceTierCard({
	tier,
	currentChannel,
	whatsappVerified,
	onChannelChange,
	onSetupWhatsApp,
	disabled,
	enabledChannels,
}: PreferenceTierCardProps) {
	const tierData = tierDisplayData[tier];

	const filteredChannelOptions = enabledChannels
		? channelOptions.filter((opt) => enabledChannels.includes(opt.value))
		: channelOptions;

	const isWhatsAppChannel =
		currentChannel === "whatsapp_message" || currentChannel === "whatsapp_call";

	const handleTestClick = () => {
		toast("Test notifications coming soon");
	};

	return (
		<Card className={cn("border-l-4", tierData.color)}>
			<CardHeader>
				<CardTitle>{tierData.title}</CardTitle>
				<CardDescription>{tierData.description}</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				<div className="space-y-2">
					<label className="font-medium text-sm" htmlFor={`channel-${tier}`}>
						Notification Channel
					</label>
					<Select
						disabled={disabled}
						onValueChange={onChannelChange}
						value={currentChannel ?? undefined}
					>
						<SelectTrigger className="w-full" id={`channel-${tier}`}>
							<SelectValue placeholder="Select channel" />
						</SelectTrigger>
						<SelectContent>
							{filteredChannelOptions.map((option) => (
								<SelectItem
									disabled={option.requiresWhatsApp && !whatsappVerified}
									key={option.value}
									value={option.value}
								>
									{option.label}
									{option.requiresWhatsApp &&
										!whatsappVerified &&
										" (requires verification)"}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>

				{isWhatsAppChannel && !whatsappVerified && (
					<Button
						className="w-full"
						onClick={onSetupWhatsApp}
						variant="outline"
					>
						Set up WhatsApp
					</Button>
				)}

				<Button
					className="w-full"
					disabled={disabled}
					onClick={handleTestClick}
					size="sm"
					variant="ghost"
				>
					Test
				</Button>
			</CardContent>
		</Card>
	);
}
