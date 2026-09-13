import { getApiBaseUrl } from "@/lib/auth/config";

function isAllowedRemoteUrl(target: URL, apiOrigin: string) {
  if (target.origin === apiOrigin) return true;
  return (
    target.hostname.endsWith(".r2.cloudflarestorage.com") ||
    target.hostname.endsWith(".r2.dev") ||
    target.hostname.includes("cloudflarestorage.com") ||
    target.hostname.includes("amazonaws.com") ||
    target.hostname.includes("digitaloceanspaces.com") ||
    target.hostname === "localhost" ||
    target.hostname === "127.0.0.1" ||
    target.pathname.includes("/storage/") ||
    target.pathname.includes("/uploads/") ||
    target.pathname.includes("/certificates/") ||
    target.pathname.includes("/students/")
  );
}

function inferContentType(url: URL) {
  const pathname = url.pathname.toLocaleLowerCase();
  if (pathname.endsWith(".pdf")) return "application/pdf";
  if (pathname.endsWith(".png")) return "image/png";
  if (pathname.endsWith(".jpg") || pathname.endsWith(".jpeg")) return "image/jpeg";
  if (pathname.endsWith(".webp")) return "image/webp";
  if (pathname.endsWith(".gif")) return "image/gif";
  if (pathname.endsWith(".svg")) return "image/svg+xml";
  return "image/jpeg";
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const path = url.searchParams.get("path")?.trim();
  const base = getApiBaseUrl();
  const apiOrigin = new URL(base).origin;
  const remoteUrl = url.searchParams.get("url")?.trim();
  let target: URL;

  if (remoteUrl) {
    try {
      target = new URL(remoteUrl);
    } catch {
      return new Response("Invalid URL", { status: 400 });
    }
    if (!isAllowedRemoteUrl(target, apiOrigin)) {
      return new Response("URL host is not allowed", { status: 403 });
    }
  } else if (path) {
    const trimmed = path.replace(/^\/+/, "");
    if (trimmed.includes("..")) {
      return new Response("Invalid path", { status: 400 });
    }
    target = new URL(`${base}/storage/${trimmed}`);
  } else {
    return new Response("Missing path or url", { status: 400 });
  }

  const authorization = request.headers.get("authorization");
  const headers = new Headers({ Accept: "image/*,application/pdf,application/octet-stream,*/*" });
  if (authorization && target.origin === apiOrigin) headers.set("Authorization", authorization);

  let response: Response;
  try {
    response = await fetch(target, {
      method: "GET",
      headers,
    });
  } catch {
    return new Response(null, { status: 502 });
  }

  if (!response.ok) {
    return new Response(null, { status: response.status });
  }

  const upstreamContentType = response.headers.get("content-type") || "";
  const contentType = !upstreamContentType || /application\/octet-stream/i.test(upstreamContentType)
    ? inferContentType(target)
    : upstreamContentType;
  if (contentType.includes("application/json") || contentType.includes("text/html")) {
    return new Response(null, { status: 404 });
  }

  return new Response(response.body, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": "inline",
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
