import { Button, Text } from "@react-email/components";
import { BaseEmail } from "./components/base-email";

type TrialExpiredEmailProps = {
	planName: string;
	billingUrl: string;
	appName?: string;
};

const buttonStyle = {
	backgroundColor: "#2563eb",
	borderRadius: "6px",
	color: "#ffffff",
	display: "inline-block",
	fontSize: "14px",
	fontWeight: "600",
	padding: "12px 18px",
	textDecoration: "none",
};

export const TrialExpiredEmail = ({
	planName,
	billingUrl,
	appName = "IRM Alerts",
}: TrialExpiredEmailProps) => {
	return (
		<BaseEmail
			preview={`Your ${appName} ${planName} trial has expired`}
			title="Your trial has expired"
		>
			<Text style={{ margin: "0 0 16px", color: "#374151", fontSize: "14px" }}>
				Your 30-day {planName} trial has ended. Subscribe to keep using{" "}
				{appName}
				without interruption.
			</Text>
			<Button href={billingUrl} style={buttonStyle}>
				Choose a plan
			</Button>
		</BaseEmail>
	);
};
