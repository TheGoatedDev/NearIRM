type OtelEnv = Record<string, string | undefined>;

const DEFAULT_OTEL_TRACES_ENDPOINT =
	"https://ingest.us.signoz.cloud:443/v1/traces";
const DEFAULT_OTEL_LOGS_ENDPOINT = "https://ingest.us.signoz.cloud:443/v1/logs";

function ensureProtocol(endpoint: string): string {
	if (/^[a-z][a-z0-9+.-]*:\/\//i.test(endpoint)) {
		return endpoint;
	}

	return `https://${endpoint}`;
}

function trimTrailingSlashes(pathname: string): string {
	return pathname.replace(/\/+$/, "");
}

function toSignalEndpoint(endpoint: string, signalPath: string): string {
	const parsed = new URL(ensureProtocol(endpoint.trim()));

	const cleanedPath = trimTrailingSlashes(parsed.pathname);
	parsed.pathname = cleanedPath.endsWith(signalPath)
		? cleanedPath || signalPath
		: `${cleanedPath}${signalPath}`.replace(/^\/\//, "/");

	if (parsed.pathname === "") {
		parsed.pathname = signalPath;
	}

	parsed.search = "";
	parsed.hash = "";

	return parsed.toString();
}

function normalizeBearerToken(token: string): string {
	const cleaned = token.trim();
	return /^bearer\s+/i.test(cleaned) ? cleaned : `Bearer ${cleaned}`;
}

export function resolveOtelServiceName(
	env: OtelEnv,
	fallbackServiceName: string,
): string {
	return env.OTEL_SERVICE_NAME?.trim() || fallbackServiceName;
}

export function resolveOtelTracesEndpoint(env: OtelEnv): string {
	if (env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim()) {
		return toSignalEndpoint(env.OTEL_EXPORTER_OTLP_ENDPOINT, "/v1/traces");
	}

	return DEFAULT_OTEL_TRACES_ENDPOINT;
}

export function resolveOtelLogsEndpoint(env: OtelEnv): string {
	if (env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim()) {
		return toSignalEndpoint(env.OTEL_EXPORTER_OTLP_ENDPOINT, "/v1/logs");
	}

	return DEFAULT_OTEL_LOGS_ENDPOINT;
}

export function resolveOtelHeaders(
	env: OtelEnv,
): Record<string, string> | undefined {
	const headers: Record<string, string> = {};

	if (env.OTEL_EXPORTER_OTLP_BEARER_TOKEN?.trim()) {
		headers.Authorization = normalizeBearerToken(
			env.OTEL_EXPORTER_OTLP_BEARER_TOKEN,
		);
	}

	return Object.keys(headers).length > 0 ? headers : undefined;
}
