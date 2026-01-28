import 'dotenv/config';
import { db } from '../src/server/db';
import { integrations } from '../src/server/db/schema/integrations';
import { generateApiKey } from '../src/server/alerts/auth';
import { createId } from '@paralleldrive/cuid2';
import { eq } from 'drizzle-orm';

async function createTestIntegration() {
  // First check if test integration already exists
  const existing = await db.query.integrations.findFirst({
    where: (i, { eq: eqOp }) => eqOp(i.name, 'Test Grafana CLI')
  });
  
  if (existing) {
    console.log('Existing integration found - regenerating key');
    const { key, hash, prefix } = generateApiKey();
    await db.update(integrations)
      .set({ apiKeyHash: hash, apiKeyPrefix: prefix })
      .where(eq(integrations.id, existing.id));
    
    console.log('Integration ID:', existing.id);
    console.log('API Key:', key);
    console.log('Webhook URL:', `http://localhost:3000/api/webhooks/grafana/${existing.id}`);
    process.exit(0);
  }

  // Get an organization ID from the database
  const org = await db.query.organization.findFirst();
  if (!org) {
    console.error('No organization found. Please create one via the app first.');
    process.exit(1);
  }

  const { key, hash, prefix } = generateApiKey();
  const id = createId();

  await db.insert(integrations).values({
    id,
    organizationId: org.id,
    name: 'Test Grafana CLI',
    type: 'grafana',
    apiKeyHash: hash,
    apiKeyPrefix: prefix,
    dedupWindowHours: 24,
    isEnabled: true,
  });

  console.log('Integration created:');
  console.log('  ID:', id);
  console.log('  API Key:', key);
  console.log('  Webhook URL:', `http://localhost:3000/api/webhooks/grafana/${id}`);

  process.exit(0);
}

createTestIntegration().catch(console.error);
