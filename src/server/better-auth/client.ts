import { polarClient } from "@polar-sh/better-auth/client";
import {
	magicLinkClient,
	organizationClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
	plugins: [organizationClient(), magicLinkClient(), polarClient()],
});

export type Session = typeof authClient.$Infer.Session;
