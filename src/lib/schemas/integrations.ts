import { z } from "zod";
import { INTEGRATION_TYPES } from "@/lib/schemas/enums";

export const integrationTypeSchema = z.enum(INTEGRATION_TYPES);
export const severityMappingSchema = z.record(z.string(), z.string());
export const dedupWindowHoursSchema = z.number().int().min(1).max(168);
