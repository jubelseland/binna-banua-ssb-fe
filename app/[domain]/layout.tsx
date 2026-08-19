import React from "react";
import { AuthGate } from "@/components/auth/auth-gate";

export default async function DomainLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params?: Promise<{ domain?: string }>;
}) {
  const resolved = params ? await params : {};
  const domain = resolved.domain ?? "binna-banua";

  return (
    <div className="flex flex-col min-h-screen w-full">
      <AuthGate domain={domain}>{children}</AuthGate>
    </div>
  );
}
