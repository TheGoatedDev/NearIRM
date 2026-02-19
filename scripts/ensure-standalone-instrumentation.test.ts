import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { ensureStandaloneInstrumentationArtifacts } from "./ensure-standalone-instrumentation";

const tempDirs: string[] = [];

function makeTempDir(): string {
	const dir = mkdtempSync(join(tmpdir(), "near-irm-standalone-otel-"));
	tempDirs.push(dir);
	return dir;
}

afterEach(async () => {
	await Promise.all(
		tempDirs.splice(0).map(async (dir) => {
			await rm(dir, { recursive: true, force: true });
		}),
	);
});

describe("ensureStandaloneInstrumentationArtifacts", () => {
	test("copies instrumentation entrypoint and traced files into standalone output", () => {
		const root = makeTempDir();
		const serverDir = join(root, ".next", "server");
		const standaloneServerDir = join(
			root,
			".next",
			"standalone",
			".next",
			"server",
		);
		const chunkPath = join(serverDir, "chunks", "chunk-a.js");
		const externalFile = join(root, "node_modules", "pkg", "index.js");
		const symlinkTarget = join(root, "node_modules", "pkg-link-target.js");
		const symlinkPath = join(root, "node_modules", "pkg-link.js");

		mkdirSync(join(serverDir, "chunks"), { recursive: true });
		mkdirSync(join(root, "node_modules", "pkg"), { recursive: true });
		writeFileSync(
			join(serverDir, "instrumentation.js"),
			"module.exports = {};",
		);
		writeFileSync(join(serverDir, "instrumentation.js.map"), "{}");
		writeFileSync(chunkPath, "chunk");
		writeFileSync(externalFile, "external");
		writeFileSync(symlinkTarget, "linked");
		symlinkSync(symlinkTarget, symlinkPath);

		writeFileSync(
			join(serverDir, "instrumentation.js.nft.json"),
			JSON.stringify({
				version: 1,
				files: [
					"./chunks/chunk-a.js",
					"../../node_modules/pkg/index.js",
					"../../node_modules/pkg-link.js",
				],
			}),
		);

		ensureStandaloneInstrumentationArtifacts(root);

		expect(
			readFileSync(join(standaloneServerDir, "instrumentation.js"), "utf8"),
		).toContain("module.exports");
		expect(
			readFileSync(join(standaloneServerDir, "chunks", "chunk-a.js"), "utf8"),
		).toBe("chunk");
		expect(
			readFileSync(
				join(root, ".next", "standalone", "node_modules", "pkg", "index.js"),
				"utf8",
			),
		).toBe("external");
		expect(
			readFileSync(
				join(root, ".next", "standalone", "node_modules", "pkg-link.js"),
				"utf8",
			),
		).toBe("linked");
	});
});
