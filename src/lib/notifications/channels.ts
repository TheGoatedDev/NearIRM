import { env } from "@/env";

const ALL_ESCALATION_CHANNELS = [
	"push",
	"whatsapp_message",
	"whatsapp_call",
] as const;
const ALL_TARGET_CHANNELS = [
	"email",
	"webpush",
	"slack",
	"webhook",
	"discord",
	"pushover",
] as const;

let _disabledChannels: Set<string> | null = null;

function getDisabledChannels(): Set<string> {
	if (!_disabledChannels) {
		const raw = env.DISABLED_NOTIFICATION_CHANNELS ?? "";
		_disabledChannels = new Set(
			raw
				.split(",")
				.map((s) => s.trim())
				.filter(Boolean),
		);
	}
	return _disabledChannels;
}

export function isChannelDisabled(channel: string): boolean {
	return getDisabledChannels().has(channel);
}

export function getEnabledEscalationChannels(): (typeof ALL_ESCALATION_CHANNELS)[number][] {
	return ALL_ESCALATION_CHANNELS.filter((ch) => !isChannelDisabled(ch));
}

export function getEnabledTargetChannels(): (typeof ALL_TARGET_CHANNELS)[number][] {
	return ALL_TARGET_CHANNELS.filter((ch) => !isChannelDisabled(ch));
}
