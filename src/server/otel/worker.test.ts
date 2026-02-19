import { beforeEach, describe, expect, test, vi } from "vitest";

const sdkStartMock = vi.fn();
const sdkShutdownMock = vi.fn();
const nodeSdkConstructorMock = vi.fn(function NodeSDKMock() {
	return {
		start: sdkStartMock,
		shutdown: sdkShutdownMock,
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

describe("registerWorkerOtel", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.resetModules();
	});

	test("initializes NodeSDK once", async () => {
		const { registerWorkerOtel } = await import("./worker");

		await Promise.all([registerWorkerOtel(), registerWorkerOtel()]);

		expect(otlpTraceExporterConstructorMock).toHaveBeenCalledTimes(1);
		expect(nodeSdkConstructorMock).toHaveBeenCalledTimes(1);
		expect(sdkStartMock).toHaveBeenCalledTimes(1);
	});
});
