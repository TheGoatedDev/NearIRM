import { createId } from "@paralleldrive/cuid2";
import { relations } from "drizzle-orm";
import {
	boolean,
	index,
	int,
	json,
	mysqlEnum,
	mysqlTable,
	timestamp,
	varchar,
} from "drizzle-orm/mysql-core";
import { INTEGRATION_TYPES } from "@/lib/schemas/enums";
import { organization } from "./better-auth";

// ============================================================================
// Enums
// ============================================================================

export const integrationType = mysqlEnum("integration_type", [
	...INTEGRATION_TYPES,
]);

// ============================================================================
// Integration Tables
// ============================================================================

export const integrations = mysqlTable(
	"integration",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		organizationId: varchar("organization_id", { length: 36 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		name: varchar("name", { length: 255 }).notNull(),
		type: integrationType.notNull(),
		apiKeyHash: varchar("api_key_hash", { length: 64 }).notNull(),
		apiKeyPrefix: varchar("api_key_prefix", { length: 8 }).notNull(),
		isEnabled: boolean("is_enabled").default(true).notNull(),
		severityMapping: json("severity_mapping").$type<Record<
			string,
			string
		> | null>(),
		dedupWindowHours: int("dedup_window_hours").default(24).notNull(),
		createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3 }).$onUpdate(
			() => /* @__PURE__ */ new Date(),
		),
	},
	(table) => [
		index("integration_org_idx").on(table.organizationId),
		index("integration_type_idx").on(table.type),
		index("integration_enabled_idx").on(table.isEnabled),
	],
);

// ============================================================================
// Relations
// ============================================================================

export const integrationsRelations = relations(integrations, ({ one }) => ({
	organization: one(organization, {
		fields: [integrations.organizationId],
		references: [organization.id],
	}),
}));
