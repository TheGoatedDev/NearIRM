import { Mail } from "lucide-react";
import type { Metadata } from "next";
import { ContactForm } from "@/components/marketing/contact-form";
import { EmailLink } from "@/components/marketing/email-link";
import { FadeIn } from "@/components/marketing/fade-in";

export const metadata: Metadata = {
	title: "Contact",
	description:
		"Get in touch with the NearIRM team. We're here to help with questions about pricing, features, or getting started.",
	alternates: { canonical: "/contact" },
};

export default function ContactPage() {
	return (
		<div className="py-16 md:py-24">
			<div className="mx-auto max-w-2xl px-4">
				{/* Header */}
				<div className="mb-12 text-center">
					<div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
						<Mail className="h-6 w-6" />
					</div>
					<h1 className="mb-4 font-bold text-4xl tracking-tight">
						Get in touch
					</h1>
					<p className="text-lg text-muted-foreground">
						Questions about pricing, features, or getting started? Drop us a
						message. We reply within one business day.
					</p>
				</div>

				{/* Form */}
				<FadeIn>
					<section className="relative">
						<div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,oklch(0.65_0.22_285_/_0.06)_0%,transparent_60%)]" />
						<div className="rounded-lg border bg-card p-6 md:p-8">
							<ContactForm />
						</div>
					</section>
				</FadeIn>

				{/* Alternative contact */}
				<p className="mt-8 text-center text-muted-foreground text-sm">
					Or email us directly at{" "}
					<EmailLink
						className="text-primary hover:underline"
						domain="nearlunar.com"
						user="irm"
					/>
				</p>
			</div>
		</div>
	);
}
