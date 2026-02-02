import type { Metadata } from "next";
import { ScheduleDetailContent } from "./_components/schedule-detail-content";

export const metadata: Metadata = {
	title: "Schedule",
	description: "View and manage on-call schedule",
};

export default async function ScheduleDetailPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id: scheduleId } = await params;
	return <ScheduleDetailContent scheduleId={scheduleId} />;
}
