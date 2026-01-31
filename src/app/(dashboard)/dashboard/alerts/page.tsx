import type { Metadata } from "next";
import { AlertsPageContent } from "./_components/alerts-page-content";

export const metadata: Metadata = {
	title: "Alerts",
	description: "View and manage alerts",
};

export default function AlertsPage() {
	return <AlertsPageContent />;
}
