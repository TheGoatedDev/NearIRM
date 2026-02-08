export interface OrgData {
	orgName: string;
	orgSlug: string;
	teamName: string;
}

export function generateOrgData(testId: string): OrgData {
	return {
		orgName: `Org ${testId}`,
		orgSlug: `org-${testId}`,
		teamName: `Team ${testId}`,
	};
}
