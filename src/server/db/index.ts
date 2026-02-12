import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@prisma/client";
import cuid2Extension from "prisma-extension-cuid2";
import { env } from "@/env";

/**
 * Cache the Prisma client in development. This avoids creating a new connection on every HMR
 * update.
 */
const globalForDb = globalThis as unknown as {
	prismaClient: PrismaClient | undefined;
};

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

export const db = prismaBase.$extends(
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
