import { desc, eq } from "drizzle-orm";

import { auth } from "@/auth";
import { db, schema } from "@/lib/db";
import { enqueueJob } from "@/lib/queue";
import { isPlatformRole } from "@/lib/scope";

export default async function TicketsPage() {
  const session = await auth();
  if (!session?.user) return null;

  const filter = isPlatformRole(session.user.role)
    ? undefined
    : eq(schema.tickets.tenantId, session.user.tenantIds[0] ?? "");

  const rows = await db
    .select()
    .from(schema.tickets)
    .where(filter)
    .orderBy(desc(schema.tickets.createdAt))
    .limit(50);

  async function processTicket(formData: FormData) {
    "use server";
    const ticketId = String(formData.get("ticketId"));
    const tenantId = String(formData.get("tenantId"));
    await enqueueJob({
      tenantId,
      kind: "process_ticket",
      payload: { ticket_id: ticketId },
    });
  }

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Tickets</h1>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)" }}>
            <th style={{ padding: "8px 12px" }}>Title</th>
            <th style={{ padding: "8px 12px" }}>Status</th>
            <th style={{ padding: "8px 12px" }}>Created</th>
            <th style={{ padding: "8px 12px" }}></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.id} style={{ borderBottom: "1px solid var(--border)" }}>
              <td style={{ padding: "8px 12px" }}>{t.title}</td>
              <td style={{ padding: "8px 12px" }}>{t.status}</td>
              <td style={{ padding: "8px 12px", color: "var(--muted)" }}>
                {new Date(t.createdAt).toISOString().slice(0, 16).replace("T", " ")}
              </td>
              <td style={{ padding: "8px 12px" }}>
                {t.status === "open" && (
                  <form action={processTicket}>
                    <input type="hidden" name="ticketId" value={t.id} />
                    <input type="hidden" name="tenantId" value={t.tenantId} />
                    <button type="submit" style={{ background: "var(--accent)", color: "var(--accent-fg)", border: 0, borderRadius: 4, padding: "4px 10px" }}>
                      Process
                    </button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
