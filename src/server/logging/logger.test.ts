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
const otelGetLoggerMock = vi.fn();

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
	SeverityNumber: {},
}));

describe("logger", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.resetModules();
	});

	test("writes only to pino", async () => {
		const { logger } = await import("./logger");

		logger.info("worker started", { worker: "notification", queue: "alerts" });

		expect(pinoInfoMock).toHaveBeenCalledWith(
			{ worker: "notification", queue: "alerts" },
			"worker started",
		);
		expect(otelGetLoggerMock).not.toHaveBeenCalled();
	});
});
