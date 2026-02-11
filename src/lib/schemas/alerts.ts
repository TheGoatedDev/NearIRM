import { z } from "zod";
import { ALERT_SEVERITIES, ALERT_STATES } from "@/lib/schemas/enums";

export const alertSeveritySchema = z.enum(ALERT_SEVERITIES);
export const alertStateSchema = z.enum(ALERT_STATES);
