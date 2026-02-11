// prisma/types.ts
// Type declarations for Prisma JSON columns
// Used by prisma-json-types-generator via triple-slash comments in schema.prisma

declare global {
  namespace PrismaJson {
    // Alert JSON columns (from src/server/db/schema/alerts.ts)
    type AlertLabels = Record<string, string>;
    type AlertAnnotations = Record<string, string>;
    type AlertRawPayload = Record<string, unknown>;

    // Integration JSON columns (from src/server/db/schema/integrations.ts)
    type SeverityMapping = Record<string, string> | null;

    // Notification target config (from src/lib/schemas/targets.ts)
    // Discriminated union stored as JSON — the `type` field is on the parent NotificationTarget model
    type TargetConfig =
      | { email: string }
      | { endpoint: string; keys: { p256dh: string; auth: string } }
      | { webhookUrl: string }
      | { url: string };

    // Policy matching rules (from src/lib/schemas/policies.ts)
    type MatchingRules = {
      severity?: ('critical' | 'high' | 'medium' | 'low' | 'info')[];
      sources?: string[];
      labels?: Array<{
        key: string;
        value: string;
        operator: 'equals' | 'exists';
      }>;
    };
  }
}

export {};
