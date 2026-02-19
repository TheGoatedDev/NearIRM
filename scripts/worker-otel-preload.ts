import "dotenv/config";
import { registerWorkerOtel } from "../src/server/otel/worker";

try {
	await registerWorkerOtel();
} catch (error) {
	console.error("Failed to initialize worker OTEL preload", error);
	process.exit(1);
}
