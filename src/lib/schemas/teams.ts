import { z } from "zod";
import { TEAM_ROLES } from "@/lib/schemas/enums";

export const teamNameSchema = z
	.string()
	.min(3, "Name must be at least 3 characters")
	.max(100, "Name must be at most 100 characters");
export const teamRoleSchema = z.enum(TEAM_ROLES);
