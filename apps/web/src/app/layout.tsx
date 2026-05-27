import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Tenant Job Orchestrator",
  description: "Multi-tenant job orchestrator template.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
