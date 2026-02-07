import { Button, Link, Text } from "@react-email/components";
import { BaseEmail } from "./components/base-email";

type VerifyEmailEmailProps = {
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
				Welcome to {appName}! Please verify your email address to complete your
				account setup.
			</Text>
			<Button href={url} style={buttonStyle}>
				Verify Email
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
