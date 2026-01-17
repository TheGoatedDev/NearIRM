import { Text } from "@react-email/components";
import { BaseEmail } from "./components/base-email";

type AlertDeliveryEmailProps = {
	title: string;
	body: string;
	severity: string;
	organizationId: string;
};

export const AlertDeliveryEmail = ({
	title,
	body,
	severity,
	organizationId,
}: AlertDeliveryEmailProps) => {
	const normalizedSeverity = severity.toUpperCase();

	return (
		<BaseEmail
			preview={`${normalizedSeverity}: ${title}`}
			title={`${normalizedSeverity} Alert`}
			footer={`Organization: ${organizationId}`}
		>
			<Text style={{ margin: "0 0 12px", color: "#111827", fontSize: "16px" }}>
				{title}
			</Text>
			<Text style={{ margin: "0", color: "#374151", fontSize: "14px" }}>
				{body}
			</Text>
		</BaseEmail>
	);
};
