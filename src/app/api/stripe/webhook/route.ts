import { headers } from "next/headers";
import { auth } from "@/server/better-auth/config";

export async function POST(req: Request) {
	const body = await req.text();
	const signature = (await headers()).get("stripe-signature");

	if (!signature) {
		return new Response("No signature", { status: 400 });
	}

	try {
		await auth.api.stripeWebhook({
			body,
			signature,
		});

		return new Response("OK", { status: 200 });
	} catch (error) {
		console.error("Stripe webhook error:", error);
		return new Response("Webhook error", { status: 400 });
	}
}
