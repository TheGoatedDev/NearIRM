import { Button, Text } from "@react-email/components";
import { BaseEmail } from "./components/base-email";
import { formatEmailDate } from "./utils";

type TrialStartedEmailProps = {
	planName: string;
	trialEndsAt: Date;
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

export const TrialStartedEmail = ({
	planName,
	trialEndsAt,
	billingUrl,
	appName = "IRM Alerts",
}: TrialStartedEmailProps) => {
	return (
		<BaseEmail
			footer={`Trial ends on ${formatEmailDate(trialEndsAt)}.`}
			preview={`Your ${appName} ${planName} trial has started`}
			title="Your 30-day trial is live"
		>
			<Text style={{ margin: "0 0 16px", color: "#374151", fontSize: "14px" }}>
				Welcome to {appName}! Your {planName} trial is now active with full
				access to all features.
			</Text>
			<Text style={{ margin: "0 0 16px", color: "#374151", fontSize: "14px" }}>
				You can manage your subscription or add a payment method at any time.
			</Text>
			<Button href={billingUrl} style={buttonStyle}>
				Manage billing
			</Button>
		</BaseEmail>
	);
};
