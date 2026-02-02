import type { Metadata } from "next";
import { SchedulesPageContent } from "./_components/schedules-page-content";

export const metadata: Metadata = {
	title: "Schedules",
	description: "Manage your on-call schedules",
};

export default function SchedulesPage() {
	return <SchedulesPageContent />;
}
