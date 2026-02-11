import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { drizzle } from "drizzle-orm/mysql2";
import { createPool, type Pool } from "mysql2/promise";
import cuid2Extension from "prisma-extension-cuid2";
import { env } from "@/env";
// Prisma imports
import { PrismaClient } from "../../../generated/prisma/client.js";
import * as alertsSchema from "./schema/alerts";
import * as betterAuthSchema from "./schema/better-auth";
import * as integrationsSchema from "./schema/integrations";
import * as notificationsSchema from "./schema/notifications";
import * as policiesSchema from "./schema/policies";
import * as preferencesSchema from "./schema/preferences";
import * as schedulesSchema from "./schema/schedules";
import * as teamsSchema from "./schema/teams";
import * as tokensSchema from "./schema/tokens";

/**
 * Cache the database connection in development. This avoids creating a new connection on every HMR
 * update.
 */
const globalForDb = globalThis as unknown as {
	conn: Pool | undefined;
	prismaClient: PrismaClient | undefined;
};

export const schema = {
	...betterAuthSchema,
	...alertsSchema,
	...integrationsSchema,
	...notificationsSchema,
	...policiesSchema,
	...preferencesSchema,
	...schedulesSchema,
	...teamsSchema,
	...tokensSchema,
};

const conn = globalForDb.conn ?? createPool({ uri: env.DATABASE_URL });
if (env.NODE_ENV !== "production") globalForDb.conn = conn;

export const db = drizzle(conn, { schema, mode: "default" });

// Prisma Client with MariaDB adapter
const dbUrl = new URL(env.DATABASE_URL);
const adapter = new PrismaMariaDb({
	host: dbUrl.hostname,
	port: Number(dbUrl.port) || 3306,
	user: decodeURIComponent(dbUrl.username),
	password: decodeURIComponent(dbUrl.password),
	database: dbUrl.pathname.replace("/", ""),
	connectionLimit: 10,
});

const prismaBase =
	globalForDb.prismaClient ??
	new PrismaClient({
		adapter,
		log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
	});

export const prisma = prismaBase.$extends(
	cuid2Extension({
		fields: [
			"AcknowledgmentToken:id",
			"Alert:id",
			"AlertAuditLog:id",
			"AlertDelivery:id",
			"AlertEscalation:id",
			"Integration:id",
			"NotificationDelivery:id",
			"NotificationPolicy:id",
			"NotificationTarget:id",
			"PolicyEscalationStep:id",
			"Schedule:id",
			"ScheduleLayer:id",
			"ScheduleLayerTeam:id",
			"ScheduleOverride:id",
			"SuppressionWindow:id",
			"Team:id",
			"TeamAuditLog:id",
			"TeamMember:id",
			"UserNotificationPreference:id",
		],
	}),
);

if (env.NODE_ENV !== "production") {
	globalForDb.prismaClient = prismaBase;
}
