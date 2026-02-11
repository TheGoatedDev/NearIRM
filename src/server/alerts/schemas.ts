import { z } from "zod";

// ============================================================================
// Grafana Alertmanager Webhook Schema
// Source: https://grafana.com/docs/grafana/latest/alerting/configure-notifications/manage-contact-points/integrations/webhook-notifier/
// ============================================================================

/**
 * Individual alert within Grafana webhook payload
 */
const grafanaAlertSchema = z.object({
	status: z.enum(["firing", "resolved"]),
	labels: z.record(z.string(), z.string()),
	annotations: z.record(z.string(), z.string()).optional().default({}),
	startsAt: z.string(), // ISO timestamp
	endsAt: z.string().optional(),
	generatorURL: z.string().optional(),
	fingerprint: z.string(), // Grafana's internal fingerprint
	silenceURL: z.string().optional(),
	dashboardURL: z.string().optional(),
	panelURL: z.string().optional(),
	values: z.record(z.string(), z.union([z.number(), z.string()])).optional(),
});

export type GrafanaAlert = z.infer<typeof grafanaAlertSchema>;

/**
 * Grafana Alertmanager webhook payload (outer envelope)
 * Contains array of alerts and common metadata
 */
export const grafanaWebhookSchema = z.object({
	receiver: z.string(),
	status: z.enum(["firing", "resolved"]),
	orgId: z.number().optional(),
	alerts: z.array(grafanaAlertSchema).min(1),
	groupLabels: z.record(z.string(), z.string()).optional().default({}),
	commonLabels: z.record(z.string(), z.string()).optional().default({}),
	commonAnnotations: z.record(z.string(), z.string()).optional().default({}),
	externalURL: z.string().optional(),
	version: z.string().optional(),
	groupKey: z.string().optional(),
	truncatedAlerts: z.number().optional(),
	title: z.string().optional(),
	message: z.string().optional(),
});

export type GrafanaWebhookPayload = z.infer<typeof grafanaWebhookSchema>;

// ============================================================================
// Generic Webhook Schema
// Flexible schema for custom webhook sources
// ============================================================================

/**
 * Generic webhook payload schema
 * Minimal required fields with passthrough for extra data
 */
export const genericWebhookSchema = z
	.object({
		alertname: z.string().min(1, "alertname is required"),
		status: z.enum(["firing", "resolved"]).optional().default("firing"),
		severity: z.string().optional(), // Will be normalized
		labels: z.record(z.string(), z.string()).optional().default({}),
		annotations: z.record(z.string(), z.string()).optional().default({}),
		timestamp: z.string().optional(), // ISO timestamp, defaults to now
		// Allow extra fields to be preserved in rawPayload
	})
	.passthrough();

export type GenericWebhookPayload = z.infer<typeof genericWebhookSchema>;

// ============================================================================
// SigNoz Webhook Schema
// SigNoz uses Alertmanager webhook format (Prometheus-compatible)
// ============================================================================

/**
 * Individual alert within SigNoz webhook payload
 */
const signozAlertSchema = z.object({
	status: z.enum(["firing", "resolved"]),
	labels: z.record(z.string(), z.string()),
	annotations: z.record(z.string(), z.string()).optional().default({}),
	startsAt: z.string(),
	endsAt: z.string().optional(),
	generatorURL: z.string().optional(),
	fingerprint: z.string(),
});

export type SignozAlert = z.infer<typeof signozAlertSchema>;

/**
 * SigNoz Alertmanager webhook payload (outer envelope)
 * Contains array of alerts and common metadata
 */
export const signozWebhookSchema = z.object({
	receiver: z.string(),
	status: z.enum(["firing", "resolved"]),
	alerts: z.array(signozAlertSchema).min(1),
	groupLabels: z.record(z.string(), z.string()).optional().default({}),
	commonLabels: z.record(z.string(), z.string()).optional().default({}),
	commonAnnotations: z.record(z.string(), z.string()).optional().default({}),
	externalURL: z.string().optional(),
	version: z.string().optional(),
	groupKey: z.string().optional(),
});

export type SignozWebhookPayload = z.infer<typeof signozWebhookSchema>;

// ============================================================================
// Alert Job Data Schema (for BullMQ queue)
// ============================================================================

export const alertJobDataSchema = z.discriminatedUnion("source", [
	z.object({
		integrationId: z.string(),
		source: z.literal("grafana"),
		payload: grafanaWebhookSchema,
		receivedAt: z.string(),
	}),
	z.object({
		integrationId: z.string(),
		source: z.literal("generic"),
		payload: genericWebhookSchema,
		receivedAt: z.string(),
	}),
	z.object({
		integrationId: z.string(),
		source: z.literal("signoz"),
		payload: signozWebhookSchema,
		receivedAt: z.string(),
	}),
]);

export type AlertJobData = z.infer<typeof alertJobDataSchema>;
