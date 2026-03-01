"use client";

import { useEffect, useState } from "react";

/**
 * Renders an email link that assembles the address client-side
 * to bypass Cloudflare's server-side email obfuscation.
 *
 * Cloudflare rewrites mailto: links in static HTML into
 * /cdn-cgi/l/email-protection URLs that return 404 to crawlers.
 */
export function EmailLink({
	user,
	domain,
	className,
	children,
}: {
	user: string;
	domain: string;
	className?: string;
	children?: React.ReactNode;
}) {
	const [email, setEmail] = useState("");

	useEffect(() => {
		setEmail(`${user}@${domain}`);
	}, [user, domain]);

	if (!email) {
		return <span className={className}>{children ?? "[email protected]"}</span>;
	}

	return (
		<a className={className} href={`mailto:${email}`}>
			{children ?? email}
		</a>
	);
}
