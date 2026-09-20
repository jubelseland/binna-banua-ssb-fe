import React from "react";
import { AuthGate } from "@/components/auth/auth-gate";

export default function RoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-dvh w-full bg-white" suppressHydrationWarning>
      <AuthGate>{children}</AuthGate>
    </div>
  );
}
