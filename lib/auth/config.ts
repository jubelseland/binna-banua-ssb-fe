export function isLiveApi(): boolean {
  return (
    !getApiBaseUrl().includes("localhost") &&
    !getApiBaseUrl().includes("127.0.0.1")
  );
}

export function getApiBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_API_BASE_URL || "https://staging-ssb.jubelse.com"
  ).replace(/\/+$/, "");
}

export function resolveAvatarUrl(rawUrl?: string | null): string {
  if (!rawUrl || typeof rawUrl !== "string" || !rawUrl.trim()) {
    return "";
  }
  const trimmed = rawUrl.trim();
  if (
    trimmed === "/agim.png" ||
    trimmed === "agim.png" ||
    trimmed.endsWith("/agim.png") ||
    trimmed.toLowerCase().includes("agim")
  ) {
    return "";
  }
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    return trimmed;
  }

  const baseUrl = getApiBaseUrl();

  if (trimmed.startsWith("/storage/")) {
    return `${baseUrl}${trimmed}`;
  }
  if (trimmed.startsWith("storage/")) {
    return `${baseUrl}/${trimmed}`;
  }
  if (trimmed.startsWith("/")) {
    return `${baseUrl}/storage${trimmed}`;
  }
  return `${baseUrl}/storage/${trimmed}`;
}
