import { desc } from "drizzle-orm";

import { db, schema } from "@/lib/db";

export default async function JobsPage() {
  const rows = await db
    .select()
    .from(schema.jobs)
    .orderBy(desc(schema.jobs.createdAt))
    .limit(50);

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Jobs</h1>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)" }}>
            <th style={{ padding: "8px 12px" }}>Kind</th>
            <th style={{ padding: "8px 12px" }}>Status</th>
            <th style={{ padding: "8px 12px" }}>Attempts</th>
            <th style={{ padding: "8px 12px" }}>Created</th>
            <th style={{ padding: "8px 12px" }}>Finished</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((j) => (
            <tr key={j.id} style={{ borderBottom: "1px solid var(--border)" }}>
              <td style={{ padding: "8px 12px", fontFamily: "ui-monospace, monospace" }}>{j.kind}</td>
              <td style={{ padding: "8px 12px" }}>{j.status}</td>
              <td style={{ padding: "8px 12px" }}>{j.attempts}/{j.maxAttempts}</td>
              <td style={{ padding: "8px 12px", color: "var(--muted)" }}>
                {new Date(j.createdAt).toISOString().slice(0, 16).replace("T", " ")}
              </td>
              <td style={{ padding: "8px 12px", color: "var(--muted)" }}>
                {j.finishedAt
                  ? new Date(j.finishedAt).toISOString().slice(0, 16).replace("T", " ")
                  : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
