import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/server/better-auth/config";

// Polar webhook handler delegates to BetterAuth's Polar plugin
// The plugin handles signature verification and routes to webhook callbacks
export const POST = toNextJsHandler(auth.handler).POST;
