import {
	copyFileSync,
	existsSync,
	lstatSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	readlinkSync,
	symlinkSync,
	unlinkSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

type NftManifest = {
	files: string[];
};

function copyPath(source: string, destination: string): void {
	const stats = lstatSync(source);

	if (stats.isSymbolicLink()) {
		const linkTarget = readlinkSync(source);
		mkdirSync(dirname(destination), { recursive: true });
		try {
			unlinkSync(destination);
		} catch {}
		symlinkSync(linkTarget, destination);
		return;
	}

	if (stats.isDirectory()) {
		mkdirSync(destination, { recursive: true });
		for (const name of readdirSync(source)) {
			copyPath(join(source, name), join(destination, name));
		}
		return;
	}

	mkdirSync(dirname(destination), { recursive: true });
	copyFileSync(source, destination);
}

export function ensureStandaloneInstrumentationArtifacts(
	projectRoot = process.cwd(),
): void {
	const serverDir = join(projectRoot, ".next", "server");
	const standaloneRoot = join(projectRoot, ".next", "standalone");
	const standaloneServerDir = join(standaloneRoot, ".next", "server");
	const instrumentationFile = join(serverDir, "instrumentation.js");
	const instrumentationMap = join(serverDir, "instrumentation.js.map");
	const nftManifestPath = join(serverDir, "instrumentation.js.nft.json");

	const manifest = JSON.parse(
		readFileSync(nftManifestPath, "utf8"),
	) as NftManifest;
	const tracedFiles = [
		instrumentationFile,
		...(existsSync(instrumentationMap) ? [instrumentationMap] : []),
		...manifest.files.map((entry) => resolve(serverDir, entry)),
	];

	for (const sourceFile of tracedFiles) {
		const relativeFromServer = relative(serverDir, sourceFile);
		const destinationFile = resolve(standaloneServerDir, relativeFromServer);

		if (!destinationFile.startsWith(standaloneRoot)) {
			throw new Error(
				`Refusing to copy instrumentation dependency outside standalone directory: ${sourceFile}`,
			);
		}

		copyPath(sourceFile, destinationFile);
	}
}

if (import.meta.url === `file://${process.argv[1]}`) {
	ensureStandaloneInstrumentationArtifacts();
}
