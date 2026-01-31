import { TeamDetailContent } from "./_components/team-detail-content";

export default async function TeamDetailPage({
	params,
}: {
	params: Promise<{ teamId: string }>;
}) {
	const { teamId } = await params;
	return <TeamDetailContent teamId={teamId} />;
}
