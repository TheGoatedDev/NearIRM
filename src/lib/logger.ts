import { logs, SeverityNumber } from "@opentelemetry/api-logs";
import pino from "pino";

type LogLevel = "debug" | "info" | "warn" | "error" | "fatal";
type OtelAttributeValue = string | number | boolean;

const pinoLogger = pino({
	level: process.env.LOG_LEVEL ?? "info",
	base: {
		service: process.env.OTEL_SERVICE_NAME?.trim() || "near-irm",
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

function isRecord(value: unknown): value is Record<string, unknown> {
	return (
		typeof value === "object" &&
		value !== null &&
		!Array.isArray(value) &&
		!(value instanceof Error)
	);
}

function toMessage(args: unknown[]): string {
	for (const arg of args) {
		if (typeof arg === "string" && arg.length > 0) {
			return arg;
		}

		if (arg instanceof Error) {
			return arg.message;
		}
	}

	if (args.length === 0) {
		return "";
	}

	return args
		.map((arg) =>
			typeof arg === "string"
				? arg
				: arg instanceof Error
					? arg.message
					: JSON.stringify(arg),
		)
		.join(" ");
}

function toOtelAttributes(args: unknown[]): Record<string, OtelAttributeValue> {
	const attributes: Record<string, OtelAttributeValue> = {};

	for (const arg of args) {
		if (arg instanceof Error) {
			attributes.error_message = arg.message;
			if (arg.name) {
				attributes.error_name = arg.name;
			}
			continue;
		}

		if (!isRecord(arg)) {
			continue;
		}

		for (const [key, value] of Object.entries(arg)) {
			if (
				typeof value === "string" ||
				typeof value === "number" ||
				typeof value === "boolean"
			) {
				attributes[key] = value;
			} else if (value instanceof Error) {
				attributes[`${key}_message`] = value.message;
			} else {
				attributes[key] = JSON.stringify(value);
			}
		}
	}

	return attributes;
}

function emitToPino(level: LogLevel, args: unknown[]): void {
	if (args.length === 0) {
		pinoLogger[level]("");
		return;
	}

	if (args[0] instanceof Error) {
		const error = args[0];
		const remainder = args.slice(1);
		if (remainder.length > 0) {
			pinoLogger[level]({ err: error }, toMessage(remainder));
		} else {
			pinoLogger[level]({ err: error }, error.message);
		}
		return;
	}

	if (typeof args[0] === "string" && args[1] instanceof Error) {
		const [message, error, ...rest] = args;
		pinoLogger[level]({ err: error }, String(message), ...rest);
		return;
	}

	if (typeof args[0] === "string" && isRecord(args[1])) {
		const [message, attributes, ...rest] = args;
		pinoLogger[level](attributes, String(message), ...rest);
		return;
	}

	pinoLogger[level](...(args as Parameters<(typeof pinoLogger)[LogLevel]>));
}

function writeLog(level: LogLevel, ...args: unknown[]): void {
	emitToPino(level, args);

	const message = toMessage(args);
	const attributes = toOtelAttributes(args);

	otelLogger.emit({
		body: message,
		severityText: level.toUpperCase(),
		severityNumber: toSeverityNumber(level),
		attributes: Object.keys(attributes).length > 0 ? attributes : undefined,
	});
}

export const logger = {
	debug(...args: unknown[]): void {
		writeLog("debug", ...args);
	},
	info(...args: unknown[]): void {
		writeLog("info", ...args);
	},
	warn(...args: unknown[]): void {
		writeLog("warn", ...args);
	},
	error(...args: unknown[]): void {
		writeLog("error", ...args);
	},
	fatal(...args: unknown[]): void {
		writeLog("fatal", ...args);
	},
};
