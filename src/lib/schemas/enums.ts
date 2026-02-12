import type { z } from "zod";

// ============================================================================
// Alert Domain
// ============================================================================
// Note: Enums derive from Prisma schema (prisma/schema.prisma)
// Generated Zod schemas available in @/lib/schemas/generated/schemas/enums/

import { AlertSeveritySchema } from "@/lib/schemas/generated/schemas/enums/AlertSeverity.schema";
export { AlertSeveritySchema };
export const ALERT_SEVERITIES = AlertSeveritySchema.options;
export type AlertSeverity = z.infer<typeof AlertSeveritySchema>;

import { AlertStateSchema } from "@/lib/schemas/generated/schemas/enums/AlertState.schema";
export { AlertStateSchema };
export const ALERT_STATES = AlertStateSchema.options;
export type AlertState = z.infer<typeof AlertStateSchema>;

// ============================================================================
// Integration Domain
// ============================================================================

import { IntegrationTypeSchema } from "@/lib/schemas/generated/schemas/enums/IntegrationType.schema";
export { IntegrationTypeSchema };
export const INTEGRATION_TYPES = IntegrationTypeSchema.options;
export type IntegrationType = z.infer<typeof IntegrationTypeSchema>;

// ============================================================================
// Notification Target Types
// ============================================================================

import { NotificationTargetTypeSchema } from "@/lib/schemas/generated/schemas/enums/NotificationTargetType.schema";
export { NotificationTargetTypeSchema };
export const NOTIFICATION_TARGET_TYPES = NotificationTargetTypeSchema.options;
export type NotificationTargetType = z.infer<
	typeof NotificationTargetTypeSchema
>;

// ============================================================================
// Policy Domain
// ============================================================================

import { EscalationTargetTypeSchema } from "@/lib/schemas/generated/schemas/enums/EscalationTargetType.schema";
export { EscalationTargetTypeSchema };
export const ESCALATION_TARGET_TYPES = EscalationTargetTypeSchema.options;
export type EscalationTargetType = z.infer<typeof EscalationTargetTypeSchema>;

import { NotificationTierSchema } from "@/lib/schemas/generated/schemas/enums/NotificationTier.schema";
export { NotificationTierSchema };
export const NOTIFICATION_TIERS = NotificationTierSchema.options;
export type NotificationTier = z.infer<typeof NotificationTierSchema>;

import { EscalationStatusSchema } from "@/lib/schemas/generated/schemas/enums/EscalationStatus.schema";
export { EscalationStatusSchema };
export const ESCALATION_STATUSES = EscalationStatusSchema.options;
export type EscalationStatus = z.infer<typeof EscalationStatusSchema>;

import { ReAckBehaviorSchema } from "@/lib/schemas/generated/schemas/enums/ReAckBehavior.schema";
export { ReAckBehaviorSchema };
export const RE_ACK_BEHAVIORS = ReAckBehaviorSchema.options;
export type ReAckBehavior = z.infer<typeof ReAckBehaviorSchema>;

// Manual definition (not a Prisma enum)
export const LABEL_MATCHER_OPERATORS = ["equals", "exists"] as const;
export type LabelMatcherOperator = (typeof LABEL_MATCHER_OPERATORS)[number];

// ============================================================================
// Notification Channels (User Preferences)
// ============================================================================

import { NotificationChannelSchema } from "@/lib/schemas/generated/schemas/enums/NotificationChannel.schema";
export { NotificationChannelSchema };
export const NOTIFICATION_CHANNELS = NotificationChannelSchema.options;
export type NotificationChannel = z.infer<typeof NotificationChannelSchema>;

// ============================================================================
// Schedule Domain
// ============================================================================

import { RotationTypeSchema } from "@/lib/schemas/generated/schemas/enums/RotationType.schema";
export { RotationTypeSchema };
export const ROTATION_TYPES = RotationTypeSchema.options;
export type RotationType = z.infer<typeof RotationTypeSchema>;

import { OverrideStatusSchema } from "@/lib/schemas/generated/schemas/enums/OverrideStatus.schema";
export { OverrideStatusSchema };
export const OVERRIDE_STATUSES = OverrideStatusSchema.options;
export type OverrideStatus = z.infer<typeof OverrideStatusSchema>;

// ============================================================================
// Delivery Statuses
// ============================================================================

import { DeliveryStatusSchema } from "@/lib/schemas/generated/schemas/enums/DeliveryStatus.schema";
export { DeliveryStatusSchema };
export const DELIVERY_STATUSES = DeliveryStatusSchema.options;
export type DeliveryStatus = z.infer<typeof DeliveryStatusSchema>;

import { AlertDeliveryStatusSchema } from "@/lib/schemas/generated/schemas/enums/AlertDeliveryStatus.schema";
export { AlertDeliveryStatusSchema };
export const ALERT_DELIVERY_STATUSES = AlertDeliveryStatusSchema.options;
export type AlertDeliveryStatus = z.infer<typeof AlertDeliveryStatusSchema>;

// ============================================================================
// Team Roles
// ============================================================================

// Manual definition (not a Prisma enum)
export const TEAM_ROLES = ["member", "admin"] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];
