import { describe, expect, test } from "vitest";
import {
	resolveOtelHeaders,
	resolveOtelLogsEndpoint,
	resolveOtelTracesEndpoint,
} from "@/server/otel/config";

describe("resolveOtelTracesEndpoint", () => {
	test("ignores deprecated traces endpoint override", () => {
		expect(
			resolveOtelTracesEndpoint({
				OTEL_EXPORTER_OTLP_ENDPOINT: "https://collector.example:4318",
				OTEL_EXPORTER_OTLP_TRACES_ENDPOINT:
					"https://legacy.example:4318/v1/traces",
			}),
		).toBe("https://collector.example:4318/v1/traces");
	});

	test("builds traces endpoint from host-only base endpoint", () => {
		expect(
			resolveOtelTracesEndpoint({
				OTEL_EXPORTER_OTLP_ENDPOINT: "otelhttp.thegoated.dev",
			}),
		).toBe("https://otelhttp.thegoated.dev/v1/traces");
	});

	test("appends traces path to base OTLP endpoint", () => {
		expect(
			resolveOtelTracesEndpoint({
				OTEL_EXPORTER_OTLP_ENDPOINT: "https://otelhttp.thegoated.dev:4318",
			}),
		).toBe("https://otelhttp.thegoated.dev:4318/v1/traces");
	});

	test("keeps traces path if base endpoint already contains it", () => {
		expect(
			resolveOtelTracesEndpoint({
				OTEL_EXPORTER_OTLP_ENDPOINT: "https://otelhttp.thegoated.dev/v1/traces",
			}),
		).toBe("https://otelhttp.thegoated.dev/v1/traces");
	});
});

describe("resolveOtelHeaders", () => {
	test("creates Authorization bearer header from token", () => {
		expect(
			resolveOtelHeaders({
				OTEL_EXPORTER_OTLP_BEARER_TOKEN: "secret-token",
			}),
		).toEqual({ Authorization: "Bearer secret-token" });
	});

	test("ignores deprecated signoz ingestion key header", () => {
		expect(
			resolveOtelHeaders({
				SIGNOZ_INGESTION_KEY: "abc123",
			}),
		).toBeUndefined();
	});
});

describe("resolveOtelLogsEndpoint", () => {
	test("builds logs endpoint from host-only base endpoint", () => {
		expect(
			resolveOtelLogsEndpoint({
				OTEL_EXPORTER_OTLP_ENDPOINT: "otelhttp.thegoated.dev",
			}),
		).toBe("https://otelhttp.thegoated.dev/v1/logs");
	});

	test("appends logs path to base OTLP endpoint", () => {
		expect(
			resolveOtelLogsEndpoint({
				OTEL_EXPORTER_OTLP_ENDPOINT: "https://otelhttp.thegoated.dev:4318",
			}),
		).toBe("https://otelhttp.thegoated.dev:4318/v1/logs");
	});

	test("keeps logs path if base endpoint already contains it", () => {
		expect(
			resolveOtelLogsEndpoint({
				OTEL_EXPORTER_OTLP_ENDPOINT: "https://otelhttp.thegoated.dev/v1/logs",
			}),
		).toBe("https://otelhttp.thegoated.dev/v1/logs");
	});
});
