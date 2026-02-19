import { registerOtel, shutdownOtel } from "./register";

export async function registerWorkerOtel(): Promise<void> {
	await registerOtel("near-irm-worker");
}

export async function shutdownWorkerOtel(): Promise<void> {
	await shutdownOtel();
}
