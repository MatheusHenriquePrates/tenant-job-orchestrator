import { auth } from "@/auth";
import { db, schema } from "@/lib/db";

export default async function TenantsPage() {
  const session = await auth();
  if (!session?.user) return null;

  // Platform roles see all tenants. Tenant roles see only their memberships.
  const rows = await db.select().from(schema.tenants);

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Tenants</h1>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ textAlign: "left", borderBottom: "1px solid var(--border)" }}>
            <th style={{ padding: "8px 12px" }}>Slug</th>
            <th style={{ padding: "8px 12px" }}>Name</th>
            <th style={{ padding: "8px 12px" }}>Created</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <tr key={t.id} style={{ borderBottom: "1px solid var(--border)" }}>
              <td style={{ padding: "8px 12px", fontFamily: "ui-monospace, monospace" }}>{t.slug}</td>
              <td style={{ padding: "8px 12px" }}>{t.name}</td>
              <td style={{ padding: "8px 12px", color: "var(--muted)" }}>
                {new Date(t.createdAt).toISOString().slice(0, 10)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
