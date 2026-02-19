import { DiagConsoleLogger, DiagLogLevel, diag } from "@opentelemetry/api";
import { OTLPHttpJsonTraceExporter, registerOTel } from "@vercel/otel";
import {
	resolveOtelHeaders,
	resolveOtelServiceName,
	resolveOtelTracesEndpoint,
} from "@/server/otel/config";

diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.ERROR);

export function register() {
	registerOTel({
		serviceName: resolveOtelServiceName(process.env, "near-irm-app"),
		traceExporter: new OTLPHttpJsonTraceExporter({
			url: resolveOtelTracesEndpoint(process.env),
			headers: resolveOtelHeaders(process.env),
		}),
	});
}
