import { getApiBaseUrl } from "@/lib/auth/config";
import { unwrapMediaUrl } from "@/lib/media/pwa-media";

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
    target.pathname.includes("/students/") ||
    target.pathname.includes("/reports/") ||
    target.pathname.includes("/documents/")
  );
}

function inferContentType(url: URL) {
  const pathname = url.pathname.toLowerCase();
  if (pathname.endsWith(".pdf")) return "application/pdf";
  if (pathname.endsWith(".png")) return "image/png";
  if (pathname.endsWith(".jpg") || pathname.endsWith(".jpeg")) return "image/jpeg";
  if (pathname.endsWith(".webp")) return "image/webp";
  if (pathname.endsWith(".gif")) return "image/gif";
  if (pathname.endsWith(".svg")) return "image/svg+xml";
  if (pathname.endsWith(".heic") || pathname.endsWith(".heif")) return "image/heic";
  if (pathname.endsWith(".doc")) return "application/msword";
  if (pathname.endsWith(".docx")) {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  return "";
}

function looksLikePdf(bytes: Uint8Array) {
  return bytes.length >= 4
    && bytes[0] === 0x25
    && bytes[1] === 0x50
    && bytes[2] === 0x44
    && bytes[3] === 0x46;
}

function looksLikePng(bytes: Uint8Array) {
  return bytes.length >= 8
    && bytes[0] === 0x89
    && bytes[1] === 0x50
    && bytes[2] === 0x4e
    && bytes[3] === 0x47;
}

function looksLikeJpeg(bytes: Uint8Array) {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

function looksLikeWebp(bytes: Uint8Array) {
  return bytes.length >= 12
    && bytes[0] === 0x52
    && bytes[1] === 0x49
    && bytes[2] === 0x46
    && bytes[3] === 0x46
    && bytes[8] === 0x57
    && bytes[9] === 0x45
    && bytes[10] === 0x42
    && bytes[11] === 0x50;
}

function sniffContentType(buffer: ArrayBuffer, fallback: string) {
  const head = new Uint8Array(buffer.slice(0, 16));
  if (looksLikePdf(head)) return "application/pdf";
  if (looksLikePng(head)) return "image/png";
  if (looksLikeJpeg(head)) return "image/jpeg";
  if (looksLikeWebp(head)) return "image/webp";
  return fallback || "application/octet-stream";
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const path = url.searchParams.get("path")?.trim();
  const base = getApiBaseUrl();
  const apiOrigin = new URL(base).origin;
  const remoteUrl = unwrapMediaUrl(url.searchParams.get("url")?.trim() ?? "");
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
    const trimmed = path.replace(/^\/+/, "").replace(/^storage\//, "");
    if (trimmed.includes("..") || trimmed.startsWith("api/pwa-media")) {
      return new Response("Invalid path", { status: 400 });
    }
    target = new URL(`${base}/storage/${trimmed}`);
  } else {
    return new Response("Missing path or url", { status: 400 });
  }

  const authorization = request.headers.get("authorization");
  const headers = new Headers({
    Accept: "image/*,application/pdf,application/octet-stream,*/*",
  });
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

  const buffer = await response.arrayBuffer();
  const upstreamContentType = response.headers.get("content-type") || "";
  const inferred = inferContentType(target);
  const sniffed = sniffContentType(buffer, inferred);
  const contentType = !upstreamContentType
    || /application\/octet-stream/i.test(upstreamContentType)
    || /text\/html/i.test(upstreamContentType)
    || /application\/json/i.test(upstreamContentType)
    ? sniffed
    : upstreamContentType.split(";")[0].trim();

  if (
    /text\/html|application\/json/i.test(upstreamContentType)
    && !contentType.startsWith("image/")
    && !contentType.includes("pdf")
  ) {
    return new Response(null, { status: 404 });
  }

  if (contentType.includes("application/json") || contentType.includes("text/html")) {
    return new Response(null, { status: 404 });
  }

  const isPdf = contentType.includes("pdf");
  return new Response(buffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": "inline",
      "Cache-Control": "public, max-age=86400, immutable",
      ...(isPdf ? {} : { "X-Content-Type-Options": "nosniff" }),
    },
  });
}
