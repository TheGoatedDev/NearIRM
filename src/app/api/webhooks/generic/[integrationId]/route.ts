import { NextRequest, NextResponse } from 'next/server';
import { alertIngestionQueue } from '@/server/queue/queues';
import { genericWebhookSchema } from '@/server/alerts/schemas';
import { verifyApiKey, logFailedAuth } from '@/server/alerts/auth';

/**
 * POST /api/webhooks/generic/[integrationId]
 *
 * Receives generic webhook payloads from custom sources.
 * More flexible schema than Grafana endpoint.
 *
 * Headers:
 *   X-API-Key: Integration API key (required)
 *
 * Body (minimum required):
 *   { "alertname": "string" }
 *
 * Optional fields:
 *   status: "firing" | "resolved" (default: "firing")
 *   severity: string (will be normalized)
 *   labels: object
 *   annotations: object
 *   timestamp: ISO string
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
  if (integration.type !== 'generic') {
    await logFailedAuth(integrationId, 'Integration type mismatch', {
      expected: 'generic',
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

  const parsed = genericWebhookSchema.safeParse(body);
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
      'generic-alert',
      {
        integrationId,
        source: 'generic',
        payload: parsed.data,
        receivedAt: new Date().toISOString(),
      },
      {
        // Generate unique job ID
        jobId: `generic-${integrationId}-${Date.now()}-${Math.random().toString(36).substring(7)}`,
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
      alertname: parsed.data.alertname,
    },
    { status: 202 }
  );
}
