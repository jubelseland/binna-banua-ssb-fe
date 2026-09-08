export function isLiveApi() {
  const mode = process.env.NEXT_PUBLIC_API_MODE;
  return mode === "live" || mode === "staging";
}

export function getApiBaseUrl() {
  // 1. Prioritaskan jika NEXT_PUBLIC_API_BASE_URL ditentukan di environment
  if (process.env.NEXT_PUBLIC_API_BASE_URL) {
    return process.env.NEXT_PUBLIC_API_BASE_URL.replace(/\/+$/, "");
  }

  // 2. Berdasarkan mode API
  const mode = process.env.NEXT_PUBLIC_API_MODE;
  if (mode === "staging" || mode === "live") {
    return (
      process.env.NEXT_PUBLIC_API_STAGING_URL ||
      "https://staging-ssb.jubelse.com"
    ).replace(/\/+$/, "");
  }

  if (mode === "local") {
    return (
      process.env.NEXT_PUBLIC_API_LOCAL_URL || "http://localhost:8000"
    ).replace(/\/+$/, "");
  }

  // 3. Jika diakses dari localhost / IP lokal dan tidak ada override, fallback ke lokal
  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;
    if (hostname.includes("localhost") || hostname.includes("127.0.0.1")) {
      return (
        process.env.NEXT_PUBLIC_API_LOCAL_URL || "http://localhost:8000"
      ).replace(/\/+$/, "");
    }
  }

  // 4. Default fallback ke Staging
  return (
    process.env.NEXT_PUBLIC_API_STAGING_URL ||
    "https://staging-ssb.jubelse.com"
  ).replace(/\/+$/, "");
}

export function resolveAvatarUrl(rawUrl?: string | null): string {
  if (!rawUrl || typeof rawUrl !== "string" || !rawUrl.trim()) {
    return "/agim.png";
  }
  const trimmed = rawUrl.trim();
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
