import type { Metadata } from "next";
import { EmailLink } from "@/components/marketing/email-link";

export const metadata: Metadata = {
	title: "Security",
	description:
		"How NearIRM protects your data with AES-256 encryption, role-based access controls, TLS 1.3 in transit, and SOC 2 certified infrastructure.",
	alternates: { canonical: "/security" },
};

export default function SecurityPage() {
	return (
		<div className="py-16 md:py-24">
			<div className="prose prose-invert mx-auto max-w-3xl px-4">
				<h1>Security at NearIRM</h1>
				<p className="lead">
					Security is foundational to an incident response platform. Here is how
					we protect your data.
				</p>

				<h2>Infrastructure</h2>
				<ul>
					<li>
						Hosted on industry-leading cloud infrastructure with SOC 2 certified
						providers
					</li>
					<li>All data encrypted at rest (AES-256) and in transit (TLS 1.3)</li>
					<li>
						Database backups encrypted and stored in geographically separate
						regions
					</li>
					<li>DDoS protection and web application firewall on all endpoints</li>
				</ul>

				<h2>Application Security</h2>
				<ul>
					<li>Webhook payloads validated and sanitized before processing</li>
					<li>
						Role-based access control with organization-scoped data isolation
					</li>
					<li>Session management with secure, HTTP-only cookies</li>
					<li>Rate limiting on all API endpoints</li>
					<li>CSRF protection on all state-changing operations</li>
				</ul>

				<h2>Authentication</h2>
				<ul>
					<li>Passwords hashed with bcrypt (work factor 12)</li>
					<li>Magic link authentication available as a passwordless option</li>
					<li>Session tokens rotated on privilege changes</li>
				</ul>

				<h2>Data Handling</h2>
				<ul>
					<li>
						Alert data processed in memory and stored only for the retention
						period (90 days)
					</li>
					<li>
						Multi-tenant architecture with strict organization-level data
						isolation
					</li>
					<li>
						No customer data used for training or analytics beyond service
						operation
					</li>
				</ul>

				<h2>Incident Response</h2>
				<p>
					We practice what we build. Our own team uses NearIRM for internal
					monitoring and follows a documented incident response process for any
					security events.
				</p>

				<h2>Reporting Vulnerabilities</h2>
				<p>
					If you discover a security vulnerability, please report it responsibly
					by emailing <EmailLink domain="nearlunar.com" user="irm" />. We aim to
					acknowledge reports within 24 hours.
				</p>
			</div>
		</div>
	);
}
