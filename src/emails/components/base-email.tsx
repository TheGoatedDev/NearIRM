import {
	Body,
	Container,
	Head,
	Heading,
	Hr,
	Html,
	Preview,
	Section,
	Text,
} from "@react-email/components";
import type { ReactNode } from "react";

type BaseEmailProps = {
	preview: string;
	title: string;
	children: ReactNode;
	footer?: string;
};

const bodyStyle = {
	backgroundColor: "#f5f7fb",
	fontFamily: "Arial, Helvetica, sans-serif",
	padding: "24px 0",
};

const containerStyle = {
	backgroundColor: "#ffffff",
	borderRadius: "12px",
	margin: "0 auto",
	padding: "32px",
	width: "100%",
	maxWidth: "560px",
};

const headingStyle = {
	color: "#111827",
	fontSize: "22px",
	fontWeight: "700",
	margin: "0 0 16px",
};

const textStyle = {
	color: "#374151",
	fontSize: "14px",
	lineHeight: "1.6",
	margin: "0 0 16px",
};

const footerStyle = {
	color: "#9ca3af",
	fontSize: "12px",
	lineHeight: "1.5",
	margin: "16px 0 0",
};

export const BaseEmail = ({
	preview,
	title,
	children,
	footer,
}: BaseEmailProps) => {
	return (
		<Html>
			<Head />
			<Preview>{preview}</Preview>
			<Body style={bodyStyle}>
				<Container style={containerStyle}>
					<Heading style={headingStyle}>{title}</Heading>
					<Section>{children}</Section>
					{footer ? (
						<>
							<Hr style={{ borderColor: "#e5e7eb", margin: "24px 0 0" }} />
							<Text style={footerStyle}>{footer}</Text>
						</>
					) : null}
				</Container>
			</Body>
		</Html>
	);
};

export const emailText = (text: string) => (
	<Text style={textStyle}>{text}</Text>
);
