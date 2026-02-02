import type { Metadata } from "next";
import { TeamsPageContent } from "./_components/teams-page-content";

export const metadata: Metadata = {
	title: "Teams",
	description: "Manage your organization's teams",
};

export default function TeamsPage() {
	return <TeamsPageContent />;
}
