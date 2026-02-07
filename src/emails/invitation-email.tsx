import { Button, Link, Text } from "@react-email/components";
import { BaseEmail } from "./components/base-email";

type InvitationEmailProps = {
	organizationName: string;
	inviterName: string;
	role: string;
	acceptUrl: string;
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
			<Text style={{ margin: "0 0 16px", color: "#374151", fontSize: "14px" }}>
				{inviterName} has invited you to join {organizationName} as a {role}.
			</Text>
			<Button href={acceptUrl} style={buttonStyle}>
				Accept Invitation
			</Button>
			<Text style={{ margin: "16px 0 0", color: "#6b7280", fontSize: "12px" }}>
				Or copy and paste this link into your browser:
				<br />
				<Link href={acceptUrl}>{acceptUrl}</Link>
			</Text>
		</BaseEmail>
	);
};
