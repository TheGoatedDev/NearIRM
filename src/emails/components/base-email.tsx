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
	Font,
} from "@react-email/components";
import type { ReactNode } from "react";

type BaseEmailProps = {
	preview: string;
	title: string;
	children: ReactNode;
	footer?: string;
};

const bodyStyle = {
	backgroundColor: "#1a1a1a",
	fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', Menlo, monospace",
	padding: "32px 0",
};

const containerStyle = {
	backgroundColor: "#252525",
	border: "1px solid #3a3a3a",
	borderRadius: "0px",
	margin: "0 auto",
	padding: "40px 32px",
	width: "100%",
	maxWidth: "560px",
};

const headingStyle = {
	color: "#fafafa",
	fontSize: "20px",
	fontWeight: "600",
	fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', Menlo, monospace",
	margin: "0 0 24px",
	letterSpacing: "-0.02em",
};

const textStyle = {
	color: "#a3a3a3",
	fontSize: "14px",
	fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', Menlo, monospace",
	lineHeight: "1.7",
	margin: "0 0 16px",
};

const footerStyle = {
	color: "#525252",
	fontSize: "11px",
	fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', Menlo, monospace",
	lineHeight: "1.5",
	margin: "16px 0 0",
	letterSpacing: "0.01em",
};

const brandBarStyle = {
	backgroundColor: "#7C3AED",
	height: "3px",
	width: "100%",
	margin: "0",
	border: "none",
};

export const BaseEmail = ({
	preview,
	title,
	children,
	footer,
}: BaseEmailProps) => {
	return (
		<Html>
			<Head>
				<Font
					fallbackFontFamily="monospace"
					fontFamily="JetBrains Mono"
					fontStyle="normal"
					fontWeight={400}
					webFont={{
						url: "https://fonts.gstatic.com/s/jetbrainsmono/v18/tDbY2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKxjPVmUsaaDhw.woff2",
						format: "woff2",
					}}
				/>
				<Font
					fallbackFontFamily="monospace"
					fontFamily="JetBrains Mono"
					fontStyle="normal"
					fontWeight={600}
					webFont={{
						url: "https://fonts.gstatic.com/s/jetbrainsmono/v18/tDbY2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKxjDV6UsaaDhw.woff2",
						format: "woff2",
					}}
				/>
			</Head>
			<Preview>{preview}</Preview>
			<Body style={bodyStyle}>
				<Container style={containerStyle}>
					<Text
						style={{
							color: "#fafafa",
							fontSize: "15px",
							fontFamily:
								"'JetBrains Mono', 'Fira Code', 'SF Mono', Menlo, monospace",
							fontWeight: "700",
							margin: "0 0 16px",
							letterSpacing: "-0.02em",
						}}
					>
						NearIRM
					</Text>
					<Hr style={brandBarStyle} />
					<Section style={{ padding: "28px 0 0" }}>
						<Heading style={headingStyle}>{title}</Heading>
						<Section>{children}</Section>
					</Section>
					{footer ? (
						<>
							<Hr style={{ borderColor: "#3a3a3a", margin: "24px 0 0" }} />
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
