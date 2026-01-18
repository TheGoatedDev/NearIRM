import { Button, Text } from "@react-email/components";
import { BaseEmail } from "./components/base-email";
import { formatEmailDate } from "./utils";

type TrialReminderEmailProps = {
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
			<Text style={{ margin: "0 0 16px", color: "#374151", fontSize: "14px" }}>
				Your trial is almost over. Add a payment method or choose a plan to keep
				{appName} running without interruption.
			</Text>
			<Button href={billingUrl} style={buttonStyle}>
				Choose a plan
			</Button>
		</BaseEmail>
	);
};
