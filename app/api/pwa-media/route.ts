import { getApiBaseUrl } from "@/lib/auth/config";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const path = url.searchParams.get("path")?.trim();
  if (!path) {
    return new Response("Missing path", { status: 400 });
  }

  const trimmed = path.replace(/^\/+/, "");
  if (trimmed.includes("..")) {
    return new Response("Invalid path", { status: 400 });
  }

  const base = getApiBaseUrl();
  const target = `${base}/storage/${trimmed}`;
  const authorization = request.headers.get("authorization");

  const response = await fetch(target, {
    method: "GET",
    headers: {
      Accept: "image/*,application/octet-stream,*/*",
      ...(authorization ? { Authorization: authorization } : {}),
    },
  });

  if (!response.ok) {
    return new Response(null, { status: response.status });
  }

  const contentType = response.headers.get("content-type") || "application/octet-stream";
  if (contentType.includes("application/json") || contentType.includes("text/html")) {
    return new Response(null, { status: 404 });
  }

  return new Response(response.body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "private, max-age=300",
    },
  });
}
