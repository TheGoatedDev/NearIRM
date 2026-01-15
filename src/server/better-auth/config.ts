import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { organization } from "better-auth/plugins";

import { env } from "@/env";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

export const auth = betterAuth({
	appName: "near-irm",
	secret: env.BETTER_AUTH_SECRET,
	database: drizzleAdapter(db, {
		provider: "mysql", // or "pg" or "mysql"
		schema,
	}),
	emailAndPassword: {
		enabled: true,
	},
	socialProviders: {
		github: {
			clientId: env.BETTER_AUTH_GITHUB_CLIENT_ID,
			clientSecret: env.BETTER_AUTH_GITHUB_CLIENT_SECRET,
			redirectURI: "http://localhost:3000/api/auth/callback/github",
		},
	},
	plugins: [organization()],
});

export type Session = typeof auth.$Infer.Session;
