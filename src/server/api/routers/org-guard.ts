import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";

import { member } from "@/server/db/schema/better-auth";

export const requireOrgMember = async (
	dbInstance: typeof import("@/server/db").db,
	userId: string,
	organizationId: string,
) => {
	const membership = await dbInstance.query.member.findFirst({
		where: and(
			eq(member.organizationId, organizationId),
			eq(member.userId, userId),
		),
	});

	if (!membership) {
		throw new TRPCError({ code: "FORBIDDEN" });
	}

	return membership;
};
