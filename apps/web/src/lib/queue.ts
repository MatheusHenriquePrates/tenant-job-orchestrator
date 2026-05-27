import { db, schema } from "./db";
import { redis } from "./redis";

/**
 * Enqueue a job. The worker picks it up via SELECT ... FOR UPDATE SKIP LOCKED.
 * The Redis publish is a best-effort wakeup — if it fails the worker still
 * finds the job by polling.
 */
export async function enqueueJob(args: {
  tenantId: string;
  kind: string;
  payload?: Record<string, unknown>;
  maxAttempts?: number;
}): Promise<string> {
  const [row] = await db
    .insert(schema.jobs)
    .values({
      tenantId: args.tenantId,
      kind: args.kind,
      payload: args.payload ?? {},
      maxAttempts: args.maxAttempts ?? 3,
    })
    .returning({ id: schema.jobs.id });

  try {
    await redis.publish("jobs:new", row.id);
  } catch {
    // Worker will catch it via the polling fallback.
  }

  return row.id;
}
