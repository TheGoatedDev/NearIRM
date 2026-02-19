import { beforeEach, describe, expect, test, vi } from "vitest";

const pinoDebugMock = vi.fn();
const pinoInfoMock = vi.fn();
const pinoWarnMock = vi.fn();
const pinoErrorMock = vi.fn();
const pinoFatalMock = vi.fn();

const pinoInstance = {
	debug: pinoDebugMock,
	info: pinoInfoMock,
	warn: pinoWarnMock,
	error: pinoErrorMock,
	fatal: pinoFatalMock,
};

const pinoMock = vi.fn(() => pinoInstance);
const otelEmitMock = vi.fn();
const otelGetLoggerMock = vi.fn(() => ({
	emit: otelEmitMock,
}));

vi.mock("pino", () => ({
	default: Object.assign(pinoMock, {
		stdTimeFunctions: {
			isoTime: vi.fn(),
		},
	}),
}));

vi.mock("@opentelemetry/api-logs", () => ({
	logs: {
		getLogger: otelGetLoggerMock,
	},
	SeverityNumber: {
		DEBUG: 5,
		INFO: 9,
		WARN: 13,
		ERROR: 17,
		FATAL: 21,
	},
}));

describe("logger", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.resetModules();
	});

	test("writes with pino and emits otel log records", async () => {
		const { logger } = await import("./logger");

		logger.info("worker started", { worker: "notification", queue: "alerts" });

		expect(pinoInfoMock).toHaveBeenCalledWith(
			{ worker: "notification", queue: "alerts" },
			"worker started",
		);
		expect(otelGetLoggerMock).toHaveBeenCalledTimes(1);
		expect(otelEmitMock).toHaveBeenCalledWith(
			expect.objectContaining({
				body: "worker started",
				severityText: "INFO",
				severityNumber: 9,
				attributes: expect.objectContaining({
					worker: "notification",
					queue: "alerts",
				}),
			}),
		);
	});
});
