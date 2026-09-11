import { getApiBaseUrl } from "@/lib/auth/config";

export const dynamic = "force-dynamic";

async function proxyStudentAttendance(
  request: Request,
  sessionId: string,
  studentId: string,
) {
  const target = `${getApiBaseUrl()}/api/v1/pwa/coach/sessions/${encodeURIComponent(sessionId)}/attendance/${encodeURIComponent(studentId)}`;
  const headers = new Headers();
  const authorization = request.headers.get("authorization");
  const actor = request.headers.get("x-active-actor");
  if (authorization) headers.set("Authorization", authorization);
  if (actor) headers.set("X-Active-Actor", actor);
  headers.set("Accept", "application/json");
  headers.set("Content-Type", "application/json");

  const response = await fetch(target, {
    method: request.method,
    headers,
    body: await request.text(),
    cache: "no-store",
  });

  return new Response(response.body, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("content-type") || "application/json" },
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ sessionId: string; studentId: string }> }) {
  const { sessionId, studentId } = await context.params;
  return proxyStudentAttendance(request, sessionId, studentId);
}

export async function PUT(request: Request, context: { params: Promise<{ sessionId: string; studentId: string }> }) {
  const { sessionId, studentId } = await context.params;
  return proxyStudentAttendance(request, sessionId, studentId);
}
