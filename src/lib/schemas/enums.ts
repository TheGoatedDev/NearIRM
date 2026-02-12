// ============================================================================
// Alert Domain
// ============================================================================
// Note: Enums derive from Prisma schema (prisma/schema.prisma)
// Generated Zod schemas available in @/lib/schemas/generated/schemas/enums/

export const ALERT_SEVERITIES = [
	"critical",
	"high",
	"medium",
	"low",
	"info",
] as const;
export type AlertSeverity = (typeof ALERT_SEVERITIES)[number];

export const ALERT_STATES = ["firing", "acknowledged", "resolved"] as const;
export type AlertState = (typeof ALERT_STATES)[number];

// ============================================================================
// Integration Domain
// ============================================================================

export const INTEGRATION_TYPES = ["grafana", "generic", "signoz"] as const;
export type IntegrationType = (typeof INTEGRATION_TYPES)[number];

// ============================================================================
// Notification Target Types
// ============================================================================

export const NOTIFICATION_TARGET_TYPES = [
	"email",
	"webpush",
	"slack",
	"webhook",
	"discord",
] as const;
export type NotificationTargetType = (typeof NOTIFICATION_TARGET_TYPES)[number];

// ============================================================================
// Policy Domain
// ============================================================================

export const ESCALATION_TARGET_TYPES = [
	"team",
	"schedule",
	"user",
	"target",
] as const;
export type EscalationTargetType = (typeof ESCALATION_TARGET_TYPES)[number];

export const NOTIFICATION_TIERS = [
	"standard",
	"important",
	"critical",
] as const;
export type NotificationTier = (typeof NOTIFICATION_TIERS)[number];

export const ESCALATION_STATUSES = [
	"active",
	"acknowledged",
	"exhausted",
	"suppressed",
] as const;
export type EscalationStatus = (typeof ESCALATION_STATUSES)[number];

export const RE_ACK_BEHAVIORS = ["clear_on_fire", "keep_acknowledged"] as const;
export type ReAckBehavior = (typeof RE_ACK_BEHAVIORS)[number];

export const LABEL_MATCHER_OPERATORS = ["equals", "exists"] as const;
export type LabelMatcherOperator = (typeof LABEL_MATCHER_OPERATORS)[number];

// ============================================================================
// Notification Channels (User Preferences)
// ============================================================================

export const NOTIFICATION_CHANNELS = [
	"push",
	"whatsapp_message",
	"whatsapp_call",
] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

// ============================================================================
// Schedule Domain
// ============================================================================

export const ROTATION_TYPES = ["weekly"] as const;
export type RotationType = (typeof ROTATION_TYPES)[number];

export const OVERRIDE_STATUSES = ["pending", "approved", "rejected"] as const;
export type OverrideStatus = (typeof OVERRIDE_STATUSES)[number];

// ============================================================================
// Delivery Statuses
// ============================================================================

export const DELIVERY_STATUSES = [
	"pending",
	"sending",
	"sent",
	"delivered",
	"read",
	"failed",
] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const ALERT_DELIVERY_STATUSES = ["pending", "sent", "failed"] as const;
export type AlertDeliveryStatus = (typeof ALERT_DELIVERY_STATUSES)[number];

// ============================================================================
// Team Roles
// ============================================================================

export const TEAM_ROLES = ["member", "admin"] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];
