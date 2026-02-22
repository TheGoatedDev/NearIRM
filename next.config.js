/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */
import "./src/env.js";
import { createMDX } from "fumadocs-mdx/next";

const withMDX = createMDX();

/** @type {import("next").NextConfig} */
const config = {
	output: "standalone",
	serverExternalPackages: ["esbuild", "@takumi-rs/core"],
	trailingSlash: false,
	turbopack: {
		root: process.cwd(),
	},
	async headers() {
		return [
			{
				source: "/:path*",
				headers: [
					{ key: "X-Frame-Options", value: "DENY" },
					{ key: "X-Content-Type-Options", value: "nosniff" },
					{
						key: "Referrer-Policy",
						value: "strict-origin-when-cross-origin",
					},
					{
						key: "Strict-Transport-Security",
						value: "max-age=31536000; includeSubDomains",
					},
					{
						key: "Permissions-Policy",
						value: "camera=(), microphone=(), geolocation=()",
					},
				],
			},
		];
	},
	async rewrites() {
		const umamiBaseUrl = process.env.UMAMI_BASE_URL;
		if (!umamiBaseUrl) return [];
		return [
			{
				source: "/stats/script.js",
				destination: `${umamiBaseUrl}/script.js`,
			},
			{
				source: "/stats/api/send",
				destination: `${umamiBaseUrl}/api/send`,
			},
		];
	},
};

export default withMDX(config);
