import type { Thing, WithContext } from "schema-dts";

interface JsonLdProps<T extends Thing> {
	data: WithContext<T>;
}

/**
 * Renders JSON-LD structured data as a script tag.
 * Escapes angle brackets to prevent XSS attacks.
 */
export function JsonLd<T extends Thing>({ data }: JsonLdProps<T>) {
	return (
		<script
			// biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD requires script injection, data is XSS-escaped
			dangerouslySetInnerHTML={{
				__html: JSON.stringify(data).replace(/</g, "\\u003c"),
			}}
			type="application/ld+json"
		/>
	);
}
