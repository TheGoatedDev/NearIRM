import { logs, SeverityNumber } from "@opentelemetry/api-logs";
import pino from "pino";
import { resolveOtelServiceName } from "@/server/otel/config";

type LogAttributes = Record<string, unknown>;
type LogLevel = "debug" | "info" | "warn" | "error" | "fatal";

const pinoLogger = pino({
	level: process.env.LOG_LEVEL ?? "info",
	base: {
		service: resolveOtelServiceName(process.env, "near-irm"),
	},
	timestamp: pino.stdTimeFunctions.isoTime,
});

const otelLogger = logs.getLogger("near-irm");

function toSeverityNumber(level: LogLevel): SeverityNumber {
	switch (level) {
		case "debug":
			return SeverityNumber.DEBUG;
		case "info":
			return SeverityNumber.INFO;
		case "warn":
			return SeverityNumber.WARN;
		case "error":
			return SeverityNumber.ERROR;
		case "fatal":
			return SeverityNumber.FATAL;
	}
}

function toOtelAttributes(
	attributes: LogAttributes | undefined,
): Record<string, string | number | boolean> | undefined {
	if (!attributes) {
		return undefined;
	}

	return Object.fromEntries(
		Object.entries(attributes).map(([key, value]) => {
			if (
				typeof value === "string" ||
				typeof value === "number" ||
				typeof value === "boolean"
			) {
				return [key, value];
			}

			return [key, JSON.stringify(value)];
		}),
	);
}

function writeLog(
	level: LogLevel,
	message: string,
	attributes?: LogAttributes,
): void {
	if (attributes) {
		pinoLogger[level](attributes, message);
	} else {
		pinoLogger[level](message);
	}
	otelLogger.emit({
		body: message,
		severityText: level.toUpperCase(),
		severityNumber: toSeverityNumber(level),
		attributes: toOtelAttributes(attributes),
	});
}

export const logger = {
	debug(message: string, attributes?: LogAttributes): void {
		writeLog("debug", message, attributes);
	},
	info(message: string, attributes?: LogAttributes): void {
		writeLog("info", message, attributes);
	},
	warn(message: string, attributes?: LogAttributes): void {
		writeLog("warn", message, attributes);
	},
	error(message: string, attributes?: LogAttributes): void {
		writeLog("error", message, attributes);
	},
	fatal(message: string, attributes?: LogAttributes): void {
		writeLog("fatal", message, attributes);
	},
};
