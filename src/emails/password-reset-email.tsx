import { Button, Link, Text } from "@react-email/components";
import { BaseEmail } from "./components/base-email";

type PasswordResetEmailProps = {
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

export const PasswordResetEmail = ({
	url,
	appName = "IRM Alerts",
}: PasswordResetEmailProps) => {
	return (
		<BaseEmail
			footer="This link expires in 1 hour. If you did not request a password reset, you can ignore this email."
			preview={`Reset your ${appName} password`}
			title="Reset your password"
		>
			<Text style={{ margin: "0 0 16px", color: "#374151", fontSize: "14px" }}>
				We received a request to reset your password. Click the button below to
				choose a new password.
			</Text>
			<Button href={url} style={buttonStyle}>
				Reset Password
			</Button>
			<Text style={{ margin: "16px 0 0", color: "#6b7280", fontSize: "12px" }}>
				Or copy and paste this link into your browser:
				<br />
				<Link href={url}>{url}</Link>
			</Text>
		</BaseEmail>
	);
};
