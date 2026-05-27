/**
 * CLI helper to enqueue a job from the command line.
 *
 *   pnpm enqueue:job <tenant-slug> <kind> '<json-payload>'
 *
 * Example:
 *   pnpm enqueue:job demo echo '{"hello":"world"}'
 */

import { eq } from "drizzle-orm";

import { db, schema } from "../src/lib/db";
import { enqueueJob } from "../src/lib/queue";

async function main() {
  const [tenantSlug, kind, payloadJson] = process.argv.slice(2);
  if (!tenantSlug || !kind) {
    console.error("Usage: pnpm enqueue:job <tenant-slug> <kind> '<json-payload>'");
    process.exit(1);
  }

  const [tenant] = await db
    .select()
    .from(schema.tenants)
    .where(eq(schema.tenants.slug, tenantSlug))
    .limit(1);

  if (!tenant) {
    console.error(`tenant slug ${tenantSlug} not found`);
    process.exit(1);
  }

  const payload = payloadJson ? JSON.parse(payloadJson) : {};
  const jobId = await enqueueJob({ tenantId: tenant.id, kind, payload });
  console.log(`enqueued job ${jobId} kind=${kind} tenant=${tenantSlug}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
