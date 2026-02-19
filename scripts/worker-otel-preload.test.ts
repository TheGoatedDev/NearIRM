import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

describe("worker OTEL preload", () => {
	test("worker:start preloads OTEL instrumentation before script evaluation", () => {
		const packageJsonPath = join(process.cwd(), "package.json");
		const packageJson = JSON.parse(readFileSync(packageJsonPath, "utf8")) as {
			scripts?: Record<string, string>;
		};

		expect(packageJson.scripts?.["worker:start"]).toContain("--import tsx/esm");
		expect(packageJson.scripts?.["worker:start"]).toContain(
			"--import ./scripts/worker-otel-preload.ts",
		);
	});

	test("preload bootstrap registers worker OTEL", () => {
		const preloadPath = join(
			process.cwd(),
			"scripts",
			"worker-otel-preload.ts",
		);
		expect(existsSync(preloadPath)).toBe(true);
		const source = readFileSync(preloadPath, "utf8");

		expect(source).toContain(
			'import { registerWorkerOtel } from "../src/server/otel/worker";',
		);
		expect(source).toContain("await registerWorkerOtel();");
	});
});
