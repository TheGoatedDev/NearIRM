import type { Metadata } from "next";
import { AlertDetailContent } from "./_components/alert-detail-content";

interface AlertDetailPageProps {
	params: Promise<{ id: string }>;
}

export async function generateMetadata({
	params,
}: AlertDetailPageProps): Promise<Metadata> {
	const { id } = await params;
	return {
		title: `Alert ${id} | Near IRM`,
	};
}

export default async function AlertDetailPage({
	params,
}: AlertDetailPageProps) {
	const { id } = await params;

	return <AlertDetailContent alertId={id} />;
}
