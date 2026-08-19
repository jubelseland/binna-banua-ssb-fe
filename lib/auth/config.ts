export function isLiveApi() {
  return process.env.NEXT_PUBLIC_API_MODE === "live";
}

export function getApiBaseUrl() {
  if (process.env.NEXT_PUBLIC_API_BASE_URL) {
    return process.env.NEXT_PUBLIC_API_BASE_URL;
  }

  if (typeof window === "undefined") {
    return "https://api.footballschool.id/v1";
  }

  const hostname = window.location.hostname;
  const protocol = window.location.protocol;

  if (hostname.includes("localhost") || hostname.includes("127.0.0.1")) {
    return "https://staging-api.footballschool.id/v1";
  }

  if (hostname.includes(".") && !hostname.startsWith("www.")) {
    return `${protocol}//${hostname}/api/v1`;
  }

  return "https://api.footballschool.id/v1";
}
