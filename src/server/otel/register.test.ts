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

const autoInstrumentations = [{ name: "auto-http" }];
const getNodeAutoInstrumentationsMock = vi.fn(() => autoInstrumentations);

vi.mock("@opentelemetry/sdk-node", () => ({
	NodeSDK: nodeSdkConstructorMock,
}));

vi.mock("@opentelemetry/exporter-trace-otlp-http", () => ({
	OTLPTraceExporter: otlpTraceExporterConstructorMock,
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
		expect(nodeSdkConstructorMock).toHaveBeenCalledWith(
			expect.objectContaining({
				instrumentations: autoInstrumentations,
			}),
		);
		expect(sdkStartMock).toHaveBeenCalledTimes(1);
	});
});
