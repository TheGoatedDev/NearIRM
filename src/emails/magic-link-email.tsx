import { Button, Link, Text } from "@react-email/components";
import { BaseEmail } from "./components/base-email";

type MagicLinkEmailProps = {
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

export const MagicLinkEmail = ({
	url,
	appName = "IRM Alerts",
}: MagicLinkEmailProps) => {
	return (
		<BaseEmail
			footer="This link expires in 10 minutes. If you did not request this email, you can ignore it."
			preview={`Sign in to ${appName}`}
			title={`Sign in to ${appName}`}
		>
			<Text style={{ margin: "0 0 16px", color: "#374151", fontSize: "14px" }}>
				Use the button below to securely sign in to your account.
			</Text>
			<Button href={url} style={buttonStyle}>
				Sign In
			</Button>
			<Text style={{ margin: "16px 0 0", color: "#6b7280", fontSize: "12px" }}>
				Or copy and paste this link into your browser:
				<br />
				<Link href={url}>{url}</Link>
			</Text>
		</BaseEmail>
	);
};
