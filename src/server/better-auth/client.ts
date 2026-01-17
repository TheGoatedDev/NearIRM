import { stripeClient } from "@better-auth/stripe/client";
import {
	magicLinkClient,
	organizationClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
	plugins: [
		organizationClient(),
		magicLinkClient(),
		stripeClient({
			subscription: true,
		}),
	],
});

export type Session = typeof authClient.$Infer.Session;
