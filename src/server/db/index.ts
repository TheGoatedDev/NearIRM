import { drizzle } from "drizzle-orm/mysql2";
import { createPool, type Pool } from "mysql2/promise";
import * as betterAuthSchema from "./schema/better-auth";
import * as alertsSchema from "./schema/alerts";
import * as notificationsSchema from "./schema/notifications";

import { env } from "@/env";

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
	...notificationsSchema,
};

const conn = globalForDb.conn ?? createPool({ uri: env.DATABASE_URL });
if (env.NODE_ENV !== "production") globalForDb.conn = conn;

export const db = drizzle(conn, { schema, mode: "default" });
