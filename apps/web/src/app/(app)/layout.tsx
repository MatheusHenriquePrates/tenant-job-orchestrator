import Link from "next/link";

import { auth, signOut } from "@/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) return null;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "240px 1fr", minHeight: "100vh" }}>
      <nav
        style={{
          borderRight: "1px solid var(--border)",
          padding: 16,
          background: "white",
        }}
      >
        <h2 style={{ margin: "0 0 16px", fontSize: 14, color: "var(--muted)" }}>
          Orchestrator
        </h2>
        <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 4 }}>
          <li><Link href="/">Overview</Link></li>
          <li><Link href="/tenants">Tenants</Link></li>
          <li><Link href="/tickets">Tickets</Link></li>
          <li><Link href="/jobs">Jobs</Link></li>
        </ul>

        <div style={{ marginTop: 32, fontSize: 13, color: "var(--muted)" }}>
          <div>{session.user.email}</div>
          <div style={{ marginTop: 2 }}>role: {session.user.role}</div>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
            style={{ marginTop: 8 }}
          >
            <button type="submit" style={{ background: "none", border: 0, padding: 0, color: "var(--accent)" }}>
              Sign out
            </button>
          </form>
        </div>
      </nav>

      <main style={{ padding: 24 }}>{children}</main>
    </div>
  );
}
