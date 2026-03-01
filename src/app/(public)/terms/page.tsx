import type { Metadata } from "next";
import { EmailLink } from "@/components/marketing/email-link";

export const metadata: Metadata = {
	title: "Terms of Service",
	description:
		"Terms and conditions for using NearIRM's incident response and alert routing platform. Read our complete terms of service.",
	alternates: { canonical: "/terms" },
};

export default function TermsPage() {
	return (
		<div className="py-16 md:py-24">
			<div className="prose prose-invert mx-auto max-w-3xl px-4">
				<h1>Terms of Service</h1>
				<p className="lead">Last updated: February 28, 2026</p>

				<h2>1. Acceptance of Terms</h2>
				<p>
					By accessing or using NearIRM (&quot;the Service&quot;), you agree to
					be bound by these Terms of Service. If you do not agree, do not use
					the Service.
				</p>

				<h2>2. Description of Service</h2>
				<p>
					NearIRM is an incident response management platform that provides
					alert routing, on-call scheduling, escalation policies, and
					multi-channel notification delivery.
				</p>

				<h2>3. Account Registration</h2>
				<p>
					You must provide accurate information when creating an account. You
					are responsible for maintaining the security of your account
					credentials and for all activity under your account.
				</p>

				<h2>4. Acceptable Use</h2>
				<p>You agree not to:</p>
				<ul>
					<li>Use the Service for any illegal purpose</li>
					<li>
						Attempt to gain unauthorized access to any part of the Service
					</li>
					<li>
						Interfere with or disrupt the Service or servers connected to it
					</li>
					<li>Resell or redistribute the Service without permission</li>
				</ul>

				<h2>5. Payment and Billing</h2>
				<p>
					Paid plans are billed monthly or annually as selected. All fees are
					non-refundable except as required by law. We may change pricing with
					30 days notice.
				</p>

				<h2>6. Data and Privacy</h2>
				<p>
					Your use of the Service is also governed by our{" "}
					<a href="/privacy">Privacy Policy</a>. You retain ownership of all
					data you submit to NearIRM.
				</p>

				<h2>7. Service Availability</h2>
				<p>
					We strive for high availability but do not guarantee uninterrupted
					service. We are not liable for any downtime or data loss. See our SLA
					for uptime commitments on paid plans.
				</p>

				<h2>8. Limitation of Liability</h2>
				<p>
					To the maximum extent permitted by law, NearIRM shall not be liable
					for any indirect, incidental, special, consequential, or punitive
					damages resulting from your use of the Service.
				</p>

				<h2>9. Termination</h2>
				<p>
					Either party may terminate the agreement at any time. Upon
					termination, your right to use the Service ceases immediately. We will
					retain your data for 30 days after termination to allow export.
				</p>

				<h2>10. Changes to Terms</h2>
				<p>
					We may modify these terms at any time. Continued use of the Service
					after changes constitutes acceptance of the updated terms.
				</p>

				<h2>11. Contact</h2>
				<p>
					Questions about these terms? Email us at{" "}
					<EmailLink domain="nearlunar.com" user="irm" />.
				</p>
			</div>
		</div>
	);
}
