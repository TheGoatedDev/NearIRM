import { headers } from "next/headers";
import { auth } from "@/server/better-auth/config";
import { TrialReminderEmail } from "@/emails/trial-reminder-email";
import { sendEmailTemplate } from "@/server/notifications/senders";
import Stripe from "stripe";
import { env } from "@/env";

const stripeClient = new Stripe(env.STRIPE_SECRET_KEY, {
	apiVersion: "2025-12-15.clover",
});

export async function POST(req: Request) {
	const body = await req.text();
	const signature = (await headers()).get("stripe-signature");

	if (!signature) {
		return new Response("No signature", { status: 400 });
	}

	try {
		// Let Better Auth handle its webhooks
		await auth.api.stripeWebhook({
			body,
			signature,
		} as unknown as Parameters<typeof auth.api.stripeWebhook>[0]);

		// Also handle custom webhook events
		const event = stripeClient.webhooks.constructEvent(
			body,
			signature,
			env.STRIPE_WEBHOOK_SECRET,
		);

		// Handle trial reminder email (fires 3 days before trial ends)
		if (event.type === "customer.subscription.trial_will_end") {
			const subscription = event.data.object as Stripe.Subscription;
			const organizationId = subscription.metadata.organizationId;

			if (organizationId) {
				const trialEndsAt = subscription.trial_end
					? new Date(subscription.trial_end * 1000)
					: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
				const billingUrl = `${env.BETTER_AUTH_URL}/billing`;

				// Send reminder email
				await sendEmailTemplate({
					to: organizationId, // TODO: Get org owner email
					subject: "Your IRM Alerts Trial Ends Soon",
					template: TrialReminderEmail({
						trialEndsAt,
						billingUrl,
					}),
				});
			}
		}

		return new Response("OK", { status: 200 });
	} catch (error) {
		console.error("Stripe webhook error:", error);
		return new Response("Webhook error", { status: 400 });
	}
}
