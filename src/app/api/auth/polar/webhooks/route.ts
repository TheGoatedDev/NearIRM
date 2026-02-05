import { auth } from "@/server/better-auth/config";

export const POST = async (req: Request) => {
	try {
		const body = await req.text();
		const headers = Object.fromEntries(req.headers.entries());

		const response = await auth.handler({
			method: "POST",
			path: "/polar/webhooks",
			body,
			headers,
		});

		return new Response(JSON.stringify(response.body), {
			status: response.status,
			headers: { "Content-Type": "application/json" },
		});
	} catch (error) {
		console.error("Polar webhook error:", error);
		return new Response("Webhook error", { status: 400 });
	}
};
