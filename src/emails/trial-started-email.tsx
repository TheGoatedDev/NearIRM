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
	backgroundColor: "#7C3AED",
	borderRadius: "0px",
	color: "#ffffff",
	display: "inline-block",
	fontSize: "13px",
	fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', Menlo, monospace",
	fontWeight: "600",
	padding: "12px 24px",
	textDecoration: "none",
	letterSpacing: "0.02em",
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
			<Text
				style={{
					margin: "0 0 16px",
					color: "#a3a3a3",
					fontSize: "14px",
					fontFamily:
						"'JetBrains Mono', 'Fira Code', 'SF Mono', Menlo, monospace",
					lineHeight: "1.7",
				}}
			>
				Welcome to {appName}! Your {planName} trial is now active with full
				access to all features.
			</Text>
			<Text
				style={{
					margin: "0 0 24px",
					color: "#a3a3a3",
					fontSize: "14px",
					fontFamily:
						"'JetBrains Mono', 'Fira Code', 'SF Mono', Menlo, monospace",
					lineHeight: "1.7",
				}}
			>
				You can manage your subscription or add a payment method at any time.
			</Text>
			<Button href={billingUrl} style={buttonStyle}>
				Manage Billing
			</Button>
		</BaseEmail>
	);
};
