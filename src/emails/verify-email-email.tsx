import { Button, Link, Text } from "@react-email/components";
import { BaseEmail } from "./components/base-email";

type VerifyEmailEmailProps = {
	url: string;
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

export const VerifyEmailEmail = ({
	url,
	appName = "IRM Alerts",
}: VerifyEmailEmailProps) => {
	return (
		<BaseEmail
			footer="If you did not create an account, you can ignore this email."
			preview={`Verify your email for ${appName}`}
			title="Verify your email address"
		>
			<Text style={{ margin: "0 0 16px", color: "#374151", fontSize: "14px" }}>
				Welcome to {appName}! Please verify your email address to complete your
				account setup.
			</Text>
			<Button href={url} style={buttonStyle}>
				Verify Email
			</Button>
			<Text style={{ margin: "16px 0 0", color: "#6b7280", fontSize: "12px" }}>
				Or copy and paste this link into your browser:
				<br />
				<Link href={url}>{url}</Link>
			</Text>
		</BaseEmail>
	);
};
