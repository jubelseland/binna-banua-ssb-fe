import React from "react";

export default async function DomainLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params?: Promise<{ domain?: string }>;
}) {
  // Pass through rute subdomain sesuai konvensi arsitektur Next.js terbaru
  return <div className="flex flex-col min-h-screen w-full">{children}</div>;
}
