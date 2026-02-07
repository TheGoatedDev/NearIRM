import { Button, Link, Text } from "@react-email/components";
import { BaseEmail } from "./components/base-email";

type InvitationEmailProps = {
	organizationName: string;
	inviterName: string;
	role: string;
	acceptUrl: string;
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

export const InvitationEmail = ({
	organizationName,
	inviterName,
	role,
	acceptUrl,
}: InvitationEmailProps) => {
	return (
		<BaseEmail
			footer="This invitation expires in 48 hours. If you did not expect this, you can ignore it."
			preview={`You've been invited to join ${organizationName}`}
			title={`You've been invited to join ${organizationName}`}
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
				{inviterName} has invited you to join {organizationName} as a {role}.
			</Text>
			<Button href={acceptUrl} style={buttonStyle}>
				Accept Invitation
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
				<Link href={acceptUrl} style={{ color: "#7C3AED" }}>
					{acceptUrl}
				</Link>
			</Text>
		</BaseEmail>
	);
};
