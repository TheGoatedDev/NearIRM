import { z } from "zod";

export const timezoneSchema = z.string().refine(
	(tz) => {
		try {
			const supportedTimezones = Intl.supportedValuesOf("timeZone");
			return supportedTimezones.includes(tz);
		} catch {
			// Fallback for environments without supportedValuesOf
			try {
				Intl.DateTimeFormat(undefined, { timeZone: tz });
				return true;
			} catch {
				return false;
			}
		}
	},
	{ message: "Invalid IANA timezone" },
);

export const handoffTimeSchema = z
	.string()
	.regex(
		/^([01]?\d|2[0-3]):([0-5]\d):([0-5]\d)$/,
		"Handoff time must be in HH:MM:SS format",
	);

export const teamIdsSchema = z
	.array(z.string().min(1))
	.min(1, "At least one team is required")
	.max(10, "Maximum 10 teams allowed in rotation");
