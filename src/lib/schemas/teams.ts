import { z } from "zod";
import { TEAM_ROLES } from "@/lib/schemas/enums";

export const teamNameSchema = z.string().min(3).max(100);
export const teamRoleSchema = z.enum(TEAM_ROLES);
