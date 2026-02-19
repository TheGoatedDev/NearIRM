import { DiagConsoleLogger, DiagLogLevel, diag } from "@opentelemetry/api";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { NodeSDK } from "@opentelemetry/sdk-node";
import {
	resolveOtelHeaders,
	resolveOtelServiceName,
	resolveOtelTracesEndpoint,
} from "./config";

diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.ERROR);

let sdk: NodeSDK | undefined;
let registrationPromise: Promise<void> | undefined;

export async function registerOtel(fallbackServiceName: string): Promise<void> {
	if (registrationPromise) {
		await registrationPromise;
		return;
	}

	const serviceName = resolveOtelServiceName(process.env, fallbackServiceName);

	const nodeSdk = new NodeSDK({
		serviceName,
		traceExporter: new OTLPTraceExporter({
			url: resolveOtelTracesEndpoint(process.env),
			headers: resolveOtelHeaders(process.env),
		}),
		instrumentations: getNodeAutoInstrumentations(),
	});

	sdk = nodeSdk;
	registrationPromise = Promise.resolve(nodeSdk.start())
		.then(() => undefined)
		.catch((error) => {
			sdk = undefined;
			registrationPromise = undefined;
			throw error;
		});

	await registrationPromise;
}

export async function shutdownOtel(): Promise<void> {
	if (!sdk) {
		return;
	}

	await sdk.shutdown();
	sdk = undefined;
	registrationPromise = undefined;
}
