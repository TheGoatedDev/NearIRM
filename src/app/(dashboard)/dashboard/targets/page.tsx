import type { Metadata } from "next";
import { TargetsPageContent } from "./_components/targets-page-content";

export const metadata: Metadata = {
	title: "Notification Targets",
	description: "Manage your notification targets",
};

export default function TargetsPage() {
	return <TargetsPageContent />;
}
