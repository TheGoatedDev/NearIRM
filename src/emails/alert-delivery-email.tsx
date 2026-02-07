import { Text } from "@react-email/components";
import { BaseEmail } from "./components/base-email";

type AlertDeliveryEmailProps = {
	title: string;
	body: string;
	severity: string;
	organizationId: string;
};

const severityColors: Record<string, string> = {
	CRITICAL: "#EF4444",
	HIGH: "#FB923C",
	MEDIUM: "#FBBF24",
	LOW: "#3B82F6",
};

export const AlertDeliveryEmail = ({
	title,
	body,
	severity,
	organizationId,
}: AlertDeliveryEmailProps) => {
	const normalizedSeverity = severity.toUpperCase();
	const severityColor = severityColors[normalizedSeverity] ?? "#a3a3a3";

	return (
		<BaseEmail
			footer={`Organization: ${organizationId}`}
			preview={`${normalizedSeverity}: ${title}`}
			title={`${normalizedSeverity} Alert`}
		>
			<Text
				style={{
					margin: "0 0 8px",
					color: severityColor,
					fontSize: "11px",
					fontFamily:
						"'JetBrains Mono', 'Fira Code', 'SF Mono', Menlo, monospace",
					fontWeight: "600",
					letterSpacing: "0.08em",
					textTransform: "uppercase" as const,
				}}
			>
				{normalizedSeverity}
			</Text>
			<Text
				style={{
					margin: "0 0 16px",
					color: "#fafafa",
					fontSize: "16px",
					fontFamily:
						"'JetBrains Mono', 'Fira Code', 'SF Mono', Menlo, monospace",
					fontWeight: "600",
					lineHeight: "1.4",
				}}
			>
				{title}
			</Text>
			<Text
				style={{
					margin: "0",
					color: "#a3a3a3",
					fontSize: "14px",
					fontFamily:
						"'JetBrains Mono', 'Fira Code', 'SF Mono', Menlo, monospace",
					lineHeight: "1.7",
				}}
			>
				{body}
			</Text>
		</BaseEmail>
	);
};
