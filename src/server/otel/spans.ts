import { SpanStatusCode, trace } from "@opentelemetry/api";
import type { Job } from "bullmq";

const tracer = trace.getTracer("near-irm-worker");

export async function withJobSpan<T>(
	spanName: string,
	job: Job,
	handler: () => Promise<T>,
): Promise<T> {
	return tracer.startActiveSpan(
		spanName,
		{
			attributes: {
				"job.id": String(job.id ?? ""),
				"job.name": job.name,
				"job.queue": job.queueName,
				"job.attempt": job.attemptsMade,
			},
		},
		async (span) => {
			try {
				return await handler();
			} catch (error) {
				span.recordException(
					error instanceof Error ? error : new Error(String(error)),
				);
				span.setStatus({
					code: SpanStatusCode.ERROR,
					message: error instanceof Error ? error.message : String(error),
				});
				throw error;
			} finally {
				span.end();
			}
		},
	);
}
