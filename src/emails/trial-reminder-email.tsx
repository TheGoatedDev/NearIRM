import { Button, Text } from "@react-email/components";
import { BaseEmail } from "./components/base-email";
import { formatEmailDate } from "./utils";

type TrialReminderEmailProps = {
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

export const TrialReminderEmail = ({
	trialEndsAt,
	billingUrl,
	appName = "IRM Alerts",
}: TrialReminderEmailProps) => {
	return (
		<BaseEmail
			footer={`Trial ends on ${formatEmailDate(trialEndsAt)}.`}
			preview={`${appName} trial ends soon`}
			title="Your trial ends in 3 days"
		>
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
				Your trial is almost over. Add a payment method or choose a plan to keep{" "}
				{appName} running without interruption.
			</Text>
			<Button href={billingUrl} style={buttonStyle}>
				Choose a Plan
			</Button>
		</BaseEmail>
	);
};
