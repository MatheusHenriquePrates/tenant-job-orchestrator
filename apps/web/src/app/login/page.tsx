"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result = await signIn("credentials", {
      redirect: false,
      email,
      password,
    });
    setBusy(false);
    if (result?.error) {
      setError("Invalid email or password.");
      return;
    }
    window.location.href = "/";
  }

  return (
    <main style={{ display: "grid", placeItems: "center", minHeight: "100vh" }}>
      <form
        onSubmit={onSubmit}
        style={{
          width: 320,
          padding: 24,
          border: "1px solid var(--border)",
          borderRadius: 8,
          background: "white",
        }}
      >
        <h1 style={{ margin: "0 0 16px", fontSize: 18 }}>Sign in</h1>

        <label style={{ display: "block", marginBottom: 12 }}>
          <span style={{ display: "block", marginBottom: 4 }}>Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ width: "100%", padding: 8, border: "1px solid var(--border)", borderRadius: 4 }}
          />
        </label>

        <label style={{ display: "block", marginBottom: 16 }}>
          <span style={{ display: "block", marginBottom: 4 }}>Password</span>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ width: "100%", padding: 8, border: "1px solid var(--border)", borderRadius: 4 }}
          />
        </label>

        {error && (
          <p style={{ color: "crimson", margin: "0 0 12px", fontSize: 14 }}>{error}</p>
        )}

        <button
          type="submit"
          disabled={busy}
          style={{
            width: "100%",
            padding: 8,
            border: 0,
            borderRadius: 4,
            background: "var(--accent)",
            color: "var(--accent-fg)",
          }}
        >
          {busy ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </main>
  );
}
