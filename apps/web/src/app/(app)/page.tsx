import { count, eq } from "drizzle-orm";

import { auth } from "@/auth";
import { db, schema } from "@/lib/db";
import { isPlatformRole } from "@/lib/scope";

export default async function OverviewPage() {
  const session = await auth();
  if (!session?.user) return null;

  // Platform roles see global counts. Tenant roles see only their tenants.
  const tenantFilter = isPlatformRole(session.user.role)
    ? undefined
    : eq(schema.tickets.tenantId, session.user.tenantIds[0] ?? "");

  const [{ openTickets }] = await db
    .select({ openTickets: count() })
    .from(schema.tickets)
    .where(tenantFilter);

  const [{ queuedJobs }] = await db
    .select({ queuedJobs: count() })
    .from(schema.jobs);

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Overview</h1>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16, maxWidth: 480 }}>
        <KPI label="Open tickets" value={openTickets} />
        <KPI label="Queued jobs" value={queuedJobs} />
      </div>
    </div>
  );
}

function KPI({ label, value }: { label: string; value: number }) {
  return (
    <div
      style={{
        padding: 16,
        border: "1px solid var(--border)",
        borderRadius: 8,
        background: "white",
      }}
    >
      <div style={{ fontSize: 13, color: "var(--muted)" }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 600, marginTop: 4 }}>{value}</div>
    </div>
  );
}
