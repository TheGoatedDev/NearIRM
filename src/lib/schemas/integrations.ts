import { z } from "zod";

// Re-export from generated Prisma schema
export { IntegrationTypeSchema as integrationTypeSchema } from "@/lib/schemas/generated/schemas/enums/IntegrationType.schema";

// Custom validation schemas for JSON column structures
export const severityMappingSchema = z.record(z.string(), z.string());
export const dedupWindowHoursSchema = z.number().int().min(1).max(168);
