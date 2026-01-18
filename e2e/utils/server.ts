import { spawn, exec, type ChildProcess } from "node:child_process";
import { promisify } from "node:util";
import waitOn from "wait-on";

const execAsync = promisify(exec);

let serverProcess: ChildProcess | undefined;

interface ServerOptions {
	/** Environment variables to pass to the server */
	env: Record<string, string>;
	/** Port to run on (default: 3000) */
	port?: number;
	/** Timeout in ms to wait for server ready (default: 60000) */
	timeout?: number;
}

/**
 * Kill any process using the specified port.
 * This ensures we can start a fresh server.
 */
async function killProcessOnPort(port: number): Promise<void> {
	try {
		// macOS/Linux: find and kill process on port
		await execAsync(`lsof -ti:${port} | xargs kill -9 2>/dev/null || true`);
		// Small delay to ensure the port is released
		await new Promise((resolve) => setTimeout(resolve, 500));
		console.log(`🔪 Cleared port ${port}`);
	} catch {
		// Port was likely already free
	}
}

/**
 * Start the Next.js dev server with custom environment variables.
 * Waits for the server to be ready before returning.
 */
export async function startDevServer(options: ServerOptions): Promise<void> {
	if (serverProcess) {
		console.log("⚠️  Dev server already running");
		return;
	}

	const port = options.port ?? 3000;
	const timeout = options.timeout ?? 60000;
	const baseUrl = `http://localhost:${port}`;

	// Kill any existing process on the port first
	await killProcessOnPort(port);

	// Clear Next.js cache to ensure fresh env loading
	try {
		await execAsync("rm -rf .next");
		console.log("🗑️  Cleared .next cache");
	} catch {
		// Cache dir might not exist
	}

	console.log("🚀 Starting Next.js dev server...");

	// Merge provided env with process.env (provided takes precedence)
	const serverEnv = {
		...process.env,
		...options.env,
		PORT: String(port),
	};

	// Debug: Log the DATABASE_URL being passed to the server
	console.log(`   DATABASE_URL in server env: ${serverEnv.DATABASE_URL}`);

	// Spawn the dev server directly (not through pnpm to ensure env vars are passed correctly)
	serverProcess = spawn("npx", ["next", "dev", "--turbo"], {
		cwd: process.cwd(),
		env: serverEnv,
		stdio: ["ignore", "pipe", "pipe"],
		detached: false,
	});

	// Log server output for debugging
	serverProcess.stdout?.on("data", (data: Buffer) => {
		const line = data.toString().trim();
		if (line) {
			console.log(`[dev-server] ${line}`);
		}
	});

	serverProcess.stderr?.on("data", (data: Buffer) => {
		const line = data.toString().trim();
		if (line) {
			console.error(`[dev-server:error] ${line}`);
		}
	});

	serverProcess.on("error", (error) => {
		console.error("❌ Failed to start dev server:", error);
		serverProcess = undefined;
	});

	serverProcess.on("exit", (code, signal) => {
		if (code !== null && code !== 0) {
			console.error(`❌ Dev server exited with code ${code}`);
		} else if (signal) {
			console.log(`🛑 Dev server killed with signal ${signal}`);
		}
		serverProcess = undefined;
	});

	// Wait for the server to be ready
	console.log(`⏳ Waiting for server at ${baseUrl}...`);

	try {
		await waitOn({
			resources: [baseUrl],
			timeout,
			interval: 500,
			validateStatus: (status: number) => status < 500,
		});
		console.log(`✅ Dev server ready at ${baseUrl}`);
	} catch (error) {
		console.error("❌ Timed out waiting for dev server");
		await stopDevServer();
		throw error;
	}
}

/**
 * Stop the dev server gracefully.
 */
export async function stopDevServer(): Promise<void> {
	if (!serverProcess) {
		return;
	}

	console.log("🛑 Stopping dev server...");

	return new Promise((resolve) => {
		const process = serverProcess!;

		// Set a timeout to force kill if graceful shutdown takes too long
		const forceKillTimeout = setTimeout(() => {
			console.log("⚠️  Force killing dev server...");
			process.kill("SIGKILL");
		}, 5000);

		process.on("exit", () => {
			clearTimeout(forceKillTimeout);
			serverProcess = undefined;
			console.log("✅ Dev server stopped");
			resolve();
		});

		// Try graceful shutdown first
		process.kill("SIGTERM");
	});
}

/**
 * Check if the dev server is running.
 */
export function isServerRunning(): boolean {
	return serverProcess !== undefined && !serverProcess.killed;
}
