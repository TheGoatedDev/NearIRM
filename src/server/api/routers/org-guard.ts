import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";

import { organizationMember } from "@/server/db/schema";

export const requireOrgMember = async (
	dbInstance: typeof import("@/server/db").db,
	userId: string,
	organizationId: string,
) => {
	const membership = await dbInstance.query.organizationMember.findFirst({
		where: and(
			eq(organizationMember.organizationId, organizationId),
			eq(organizationMember.userId, userId),
		),
	});

	if (!membership) {
		throw new TRPCError({ code: "FORBIDDEN" });
	}

	return membership;
};
