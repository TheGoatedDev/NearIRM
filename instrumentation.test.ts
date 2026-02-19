import { beforeEach, describe, expect, test, vi } from "vitest";

const sdkStartMock = vi.fn();
const nodeSdkConstructorMock = vi.fn(function NodeSDKMock() {
	return {
		start: sdkStartMock,
		shutdown: vi.fn(),
	};
});

const otlpTraceExporterConstructorMock = vi.fn(
	function OTLPTraceExporterMock() {
		return {};
	},
);

vi.mock("@opentelemetry/sdk-node", () => ({
	NodeSDK: nodeSdkConstructorMock,
}));

vi.mock("@opentelemetry/exporter-trace-otlp-http", () => ({
	OTLPTraceExporter: otlpTraceExporterConstructorMock,
}));

describe("instrumentation register", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.resetModules();
		process.env.NEXT_RUNTIME = "nodejs";
	});

	test("initializes OTEL using NodeSDK", async () => {
		const { register } = await import("./instrumentation");

		await register();

		expect(otlpTraceExporterConstructorMock).toHaveBeenCalledTimes(1);
		expect(nodeSdkConstructorMock).toHaveBeenCalledTimes(1);
		expect(sdkStartMock).toHaveBeenCalledTimes(1);
	});

	test("does not initialize in edge runtime", async () => {
		process.env.NEXT_RUNTIME = "edge";
		const { register } = await import("./instrumentation");

		await register();

		expect(otlpTraceExporterConstructorMock).not.toHaveBeenCalled();
		expect(nodeSdkConstructorMock).not.toHaveBeenCalled();
		expect(sdkStartMock).not.toHaveBeenCalled();
	});
});
