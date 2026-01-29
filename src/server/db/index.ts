import { drizzle } from "drizzle-orm/mysql2";
import { createPool, type Pool } from "mysql2/promise";
import { env } from "@/env";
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
