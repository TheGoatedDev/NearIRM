import type { Metadata } from "next";
import { EmailLink } from "@/components/marketing/email-link";

export const metadata: Metadata = {
	title: "Privacy Policy",
	description:
		"How NearIRM collects, uses, and protects your data. Our commitment to privacy, data security, and transparent data handling practices.",
	alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
	return (
		<div className="py-16 md:py-24">
			<div className="prose prose-invert mx-auto max-w-3xl px-4">
				<h1>Privacy Policy</h1>
				<p className="lead">Last updated: February 28, 2026</p>

				<h2>1. Information We Collect</h2>
				<p>
					When you use NearIRM, we collect information you provide directly,
					such as your name, email address, and organization details when you
					create an account.
				</p>
				<p>We also collect:</p>
				<ul>
					<li>
						<strong>Usage data</strong> &mdash; pages visited, features used,
						and interactions with the service
					</li>
					<li>
						<strong>Alert data</strong> &mdash; alert payloads sent through our
						webhook endpoints, processed for routing and notification delivery
					</li>
					<li>
						<strong>Device information</strong> &mdash; browser type, operating
						system, and IP address for security and analytics purposes
					</li>
				</ul>

				<h2>2. How We Use Your Information</h2>
				<p>We use collected information to:</p>
				<ul>
					<li>Provide, maintain, and improve NearIRM</li>
					<li>
						Process and deliver alert notifications through your configured
						channels
					</li>
					<li>Send account-related communications</li>
					<li>Respond to support requests</li>
					<li>Detect and prevent fraud or abuse</li>
				</ul>

				<h2>3. Data Sharing</h2>
				<p>
					We do not sell your personal information. We share data only with:
				</p>
				<ul>
					<li>
						<strong>Service providers</strong> that help us operate NearIRM
						(hosting, email delivery, payment processing)
					</li>
					<li>
						<strong>Law enforcement</strong> when required by applicable law
					</li>
				</ul>

				<h2>4. Data Retention</h2>
				<p>
					We retain your data for as long as your account is active. Alert data
					is retained for 90 days after processing. You can request deletion of
					your account and data at any time by contacting us.
				</p>

				<h2>5. Security</h2>
				<p>
					We use industry-standard encryption and security practices to protect
					your data. See our <a href="/security">Security page</a> for details.
				</p>

				<h2>6. Your Rights</h2>
				<p>You have the right to:</p>
				<ul>
					<li>Access the personal data we hold about you</li>
					<li>Request correction of inaccurate data</li>
					<li>Request deletion of your data</li>
					<li>Export your data in a portable format</li>
				</ul>

				<h2>7. Cookies</h2>
				<p>
					We use essential cookies for authentication and session management. We
					use analytics cookies to understand how NearIRM is used.
				</p>

				<h2>8. Changes to This Policy</h2>
				<p>
					We may update this policy from time to time. We will notify you of
					material changes via email or through the service.
				</p>

				<h2>9. Contact</h2>
				<p>
					Questions about this policy? Email us at{" "}
					<EmailLink domain="nearlunar.com" user="irm" />.
				</p>
			</div>
		</div>
	);
}
