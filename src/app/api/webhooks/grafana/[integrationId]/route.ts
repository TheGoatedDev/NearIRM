import { NextRequest, NextResponse } from 'next/server';
import { alertIngestionQueue } from '@/server/queue/queues';
import { grafanaWebhookSchema } from '@/server/alerts/schemas';
import { verifyApiKey, logFailedAuth } from '@/server/alerts/auth';

/**
 * POST /api/webhooks/grafana/[integrationId]
 *
 * Receives Grafana Alertmanager webhook payloads.
 * Validates API key, parses payload, enqueues for processing, returns 202.
 *
 * Headers:
 *   X-API-Key: Integration API key (required)
 *
 * Response:
 *   202 Accepted - Alert enqueued for processing
 *   400 Bad Request - Invalid payload
 *   401 Unauthorized - Invalid or missing API key
 *   500 Internal Server Error - Queue error
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ integrationId: string }> }
): Promise<NextResponse> {
  const { integrationId } = await params;

  // 1. Authenticate
  const apiKey = request.headers.get('X-API-Key');
  const integration = await verifyApiKey(integrationId, apiKey);

  if (!integration) {
    await logFailedAuth(integrationId, 'Invalid API key', {
      hasKey: !!apiKey,
      userAgent: request.headers.get('User-Agent'),
      ip: request.headers.get('X-Forwarded-For') ?? request.headers.get('X-Real-IP'),
    });
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  // 2. Check integration type matches endpoint
  if (integration.type !== 'grafana') {
    await logFailedAuth(integrationId, 'Integration type mismatch', {
      expected: 'grafana',
      actual: integration.type,
    });
    return NextResponse.json(
      { error: 'Integration type mismatch. Use the correct webhook URL.' },
      { status: 400 }
    );
  }

  // 3. Parse and validate payload
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON' },
      { status: 400 }
    );
  }

  const parsed = grafanaWebhookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Invalid payload',
        details: parsed.error.issues.map(i => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  // 4. Enqueue for async processing
  try {
    await alertIngestionQueue.add(
      'grafana-alert',
      {
        integrationId,
        source: 'grafana',
        payload: parsed.data,
        receivedAt: new Date().toISOString(),
      },
      {
        // Use Grafana's groupKey as job ID for idempotency
        jobId: parsed.data.groupKey
          ? `grafana-${integrationId}-${parsed.data.groupKey}-${Date.now()}`
          : undefined,
      }
    );
  } catch (err) {
    console.error('Failed to enqueue alert:', err);
    return NextResponse.json(
      { error: 'Failed to process alert' },
      { status: 500 }
    );
  }

  // 5. Return 202 Accepted immediately
  return NextResponse.json(
    {
      status: 'accepted',
      alerts: parsed.data.alerts.length,
    },
    { status: 202 }
  );
}
