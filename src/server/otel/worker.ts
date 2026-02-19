import { DiagConsoleLogger, DiagLogLevel, diag } from "@opentelemetry/api";
import { OTLPHttpJsonTraceExporter, registerOTel } from "@vercel/otel";
import {
	resolveOtelHeaders,
	resolveOtelServiceName,
	resolveOtelTracesEndpoint,
} from "./config";

diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.ERROR);

let isRegistered = false;

export function registerWorkerOtel(): void {
	if (isRegistered) {
		return;
	}

	registerOTel({
		serviceName: resolveOtelServiceName(process.env, "near-irm-worker"),
		traceExporter: new OTLPHttpJsonTraceExporter({
			url: resolveOtelTracesEndpoint(process.env),
			headers: resolveOtelHeaders(process.env),
		}),
	});

	isRegistered = true;
}
