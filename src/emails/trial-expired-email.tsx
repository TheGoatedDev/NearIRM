import { Button, Text } from "@react-email/components";
import { BaseEmail } from "./components/base-email";

type TrialExpiredEmailProps = {
	planName: string;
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
				Your 30-day {planName} trial has ended. Subscribe to keep using{" "}
				{appName} without interruption.
			</Text>
			<Button href={billingUrl} style={buttonStyle}>
				Choose a Plan
			</Button>
		</BaseEmail>
	);
};
