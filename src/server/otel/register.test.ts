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
const otlpLogExporterInstance = { id: "otlp-log-exporter" };
const otlpLogExporterConstructorMock = vi.fn(function OTLPLogExporterMock() {
	return otlpLogExporterInstance;
});
const batchLogRecordProcessorInstance = { id: "batch-log-processor" };
const batchLogRecordProcessorConstructorMock = vi.fn(
	function BatchLogRecordProcessorMock() {
		return batchLogRecordProcessorInstance;
	},
);

const autoInstrumentations = [{ name: "auto-http" }];
const getNodeAutoInstrumentationsMock = vi.fn(() => autoInstrumentations);

vi.mock("@opentelemetry/sdk-node", () => ({
	NodeSDK: nodeSdkConstructorMock,
}));

vi.mock("@opentelemetry/exporter-trace-otlp-http", () => ({
	OTLPTraceExporter: otlpTraceExporterConstructorMock,
}));

vi.mock("@opentelemetry/exporter-logs-otlp-http", () => ({
	OTLPLogExporter: otlpLogExporterConstructorMock,
}));

vi.mock("@opentelemetry/sdk-logs", () => ({
	BatchLogRecordProcessor: batchLogRecordProcessorConstructorMock,
}));

vi.mock("@opentelemetry/auto-instrumentations-node", () => ({
	getNodeAutoInstrumentations: getNodeAutoInstrumentationsMock,
}));

describe("registerOtel", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.resetModules();
	});

	test("configures sdk with node auto instrumentations", async () => {
		const { registerOtel } = await import("./register");

		await registerOtel("near-irm-test");

		expect(getNodeAutoInstrumentationsMock).toHaveBeenCalledTimes(1);
		expect(getNodeAutoInstrumentationsMock).toHaveBeenCalledWith();
		expect(otlpLogExporterConstructorMock).toHaveBeenCalledTimes(1);
		expect(batchLogRecordProcessorConstructorMock).toHaveBeenCalledWith(
			otlpLogExporterInstance,
		);
		expect(nodeSdkConstructorMock).toHaveBeenCalledWith(
			expect.objectContaining({
				instrumentations: autoInstrumentations,
				logRecordProcessors: [batchLogRecordProcessorInstance],
			}),
		);
		expect(sdkStartMock).toHaveBeenCalledTimes(1);
	});
});
