export async function register() {
	if (process.env.NEXT_RUNTIME !== "nodejs") {
		return;
	}

	const { registerOtel } = await import("@/server/otel/register");
	await registerOtel("near-irm-app");
}
