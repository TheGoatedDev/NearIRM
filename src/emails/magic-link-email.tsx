import { Button, Link, Text } from "@react-email/components";
import { BaseEmail } from "./components/base-email";

type MagicLinkEmailProps = {
	url: string;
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
				Use the button below to securely sign in to your account.
			</Text>
			<Button href={url} style={buttonStyle}>
				Sign In
			</Button>
			<Text
				style={{
					margin: "20px 0 0",
					color: "#525252",
					fontSize: "11px",
					fontFamily:
						"'JetBrains Mono', 'Fira Code', 'SF Mono', Menlo, monospace",
					lineHeight: "1.6",
				}}
			>
				Or copy and paste this link into your browser:
				<br />
				<Link href={url} style={{ color: "#7C3AED" }}>
					{url}
				</Link>
			</Text>
		</BaseEmail>
	);
};
