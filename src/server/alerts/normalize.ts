/**
 * Internal severity levels (must match alertSeverity enum in schema)
 */
export const INTERNAL_SEVERITIES = [
	"critical",
	"high",
	"medium",
	"low",
	"info",
] as const;
export type InternalSeverity = (typeof INTERNAL_SEVERITIES)[number];

/**
 * Default severity mapping for Grafana Alertmanager
 * Maps common Grafana severity labels to internal scale
 */
export const DEFAULT_GRAFANA_MAPPING: Record<string, InternalSeverity> = {
	critical: "critical",
	error: "high",
	warning: "medium",
	info: "info",
	// Also handle P1-P5 notation
	p1: "critical",
	p2: "high",
	p3: "medium",
	p4: "low",
	p5: "info",
};

/**
 * Default severity mapping for generic webhooks
 * More permissive to handle various source formats
 */
export const DEFAULT_GENERIC_MAPPING: Record<string, InternalSeverity> = {
	...DEFAULT_GRAFANA_MAPPING,
	high: "high",
	medium: "medium",
	low: "low",
	// Common variations
	alert: "high",
	warn: "medium",
	notice: "low",
	debug: "info",
};

/**
 * Default severity mapping for SigNoz
 * Supports Prometheus-compatible severity labels
 */
export const DEFAULT_SIGNOZ_MAPPING: Record<string, InternalSeverity> = {
	critical: "critical",
	error: "high",
	warning: "medium",
	info: "info",
	p1: "critical",
	p2: "high",
	p3: "medium",
	p4: "low",
	p5: "info",
};

/**
 * Normalize source severity to internal scale.
 *
 * @param sourceSeverity - Severity string from webhook payload (may be undefined)
 * @param customMapping - Optional per-integration mapping override
 * @param defaultSeverity - Fallback when severity is missing or unmapped (default: 'medium')
 * @returns Internal severity value
 */
export function normalizeSeverity(
	sourceSeverity: string | undefined,
	customMapping?: Record<string, string> | null,
	defaultSeverity: InternalSeverity = "medium",
): InternalSeverity {
	if (!sourceSeverity) return defaultSeverity;

	const normalized = sourceSeverity.toLowerCase().trim();

	// Check custom mapping first (per-integration override)
	if (customMapping && normalized in customMapping) {
		const mapped = customMapping[normalized] as InternalSeverity;
		if (INTERNAL_SEVERITIES.includes(mapped)) {
			return mapped;
		}
	}

	// Fall back to default mapping
	if (normalized in DEFAULT_GENERIC_MAPPING) {
		const mapped = DEFAULT_GENERIC_MAPPING[normalized];
		if (mapped !== undefined) {
			return mapped;
		}
	}

	// Unknown severity - use default
	return defaultSeverity;
}

/**
 * Extract severity from Grafana alert labels.
 * Grafana typically puts severity in labels.severity
 *
 * @param labels - Labels from Grafana alert
 * @param customMapping - Optional per-integration mapping
 * @returns Internal severity value
 */
export function extractGrafanaSeverity(
	labels: Record<string, string>,
	customMapping?: Record<string, string> | null,
): InternalSeverity {
	// Check common severity label keys
	const severityValue: string | undefined =
		labels.severity || labels.priority || labels.level;
	return normalizeSeverity(severityValue, customMapping);
}

/**
 * Extract severity from SigNoz alert labels.
 * SigNoz uses similar severity labels to Grafana
 *
 * @param labels - Labels from SigNoz alert
 * @param customMapping - Optional per-integration mapping
 * @returns Internal severity value
 */
export function extractSignozSeverity(
	labels: Record<string, string>,
	customMapping?: Record<string, string> | null,
): InternalSeverity {
	const severityValue: string | undefined =
		labels.severity || labels.priority || labels.level;
	return normalizeSeverity(severityValue, customMapping);
}
