import { isAxiosError } from "axios";
import axiosInstance from "@/lib/axios";
import { isLiveApi, resolveAvatarUrl } from "@/lib/auth/config";

function extractAvatarUrl(rawUser: any, data: any): string | null {
  const candidate =
    rawUser?.avatar_url ||
    rawUser?.photo_url ||
    rawUser?.photo ||
    rawUser?.avatar ||
    data?.avatar_url ||
    data?.photo_url ||
    data?.photo ||
    data?.profiles?.student?.photo_url ||
    data?.profiles?.student?.photo_path ||
    data?.profiles?.student?.photo ||
    data?.profiles?.coach?.photo_url ||
    data?.profiles?.coach?.photo ||
    null;

  if (!candidate) return null;
  return resolveAvatarUrl(candidate);
}
// import { mockLogin, mockLogout, mockMe } from "@/lib/auth/mock";
import {
  authUserSchema,
  loginInputSchema,
  loginResponseSchema,
  unwrapApiData,
  type AuthUser,
  type LoginInput,
  type LoginResponse,
} from "./auth.schemas";
import { tokenStore } from "@/lib/auth/token";
import { authService } from "./auth.service";
import { homePathForUser } from "@/lib/nav/role-nav";

export { homePathForUser };

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

import { z } from "zod";

function toAuthError(error: unknown, fallback: string) {
  if (error instanceof AuthError) return error;
  if (error instanceof z.ZodError) {
    const firstIssue = error.issues[0];
    if (firstIssue) {
      return new AuthError(`Data pengguna tidak valid: ${firstIssue.path.join(".")} (${firstIssue.message})`);
    }
  }
  if (error instanceof Error && error.message) return new AuthError(error.message);
  if (isAxiosError(error)) {
    const payload = error.response?.data as { message?: string } | undefined;
    return new AuthError(payload?.message || fallback);
  }
  return new AuthError(fallback);
}

function resolveUserName(rawUser: any, data: any, fallbackUsername?: string): string {
  return (
    rawUser?.name ||
    rawUser?.full_name ||
    rawUser?.nama ||
    rawUser?.nama_lengkap ||
    data?.name ||
    data?.full_name ||
    data?.nama ||
    data?.profiles?.student?.name ||
    data?.profiles?.student?.nama ||
    data?.profiles?.coach?.name ||
    data?.profiles?.coach?.nama ||
    data?.profiles?.employee?.name ||
    data?.profiles?.parent?.name ||
    rawUser?.username ||
    fallbackUsername ||
    "Pengguna"
  );
}

function resolveUserRole(roles: string[], rawUser: any): "teacher" | "student" | "parent" | undefined {
  if (roles.includes("pelatih") || roles.includes("teacher") || roles.includes("coach")) {
    return "teacher";
  }
  if (roles.includes("siswa") || roles.includes("student") || roles.includes("pemain")) {
    return "student";
  }
  if (roles.includes("parent") || roles.includes("orangtua")) {
    return "parent";
  }
  if (rawUser?.role) {
    if (rawUser.role === "pelatih" || rawUser.role === "teacher" || rawUser.role === "coach") return "teacher";
    if (rawUser.role === "siswa" || rawUser.role === "student" || rawUser.role === "pemain") return "student";
    if (rawUser.role === "parent" || rawUser.role === "orangtua") return "parent";
  }
  return undefined;
}

export async function loginRequest(input: LoginInput): Promise<LoginResponse> {
  const parsed = loginInputSchema.parse(input);

  try {
    const response = await authService.login(parsed);
    const data = (response && typeof response === "object" && "data" in response)
      ? (response as any).data
      : response;

    const rawUser = data?.user ?? (data?.token ? data : {}) ?? {};
    const roles: string[] = Array.isArray(data?.roles)
      ? data.roles
      : Array.isArray(rawUser?.roles)
      ? rawUser.roles
      : [];

    const mappedRole = resolveUserRole(roles, rawUser);
    const resolvedName = resolveUserName(rawUser, data, parsed.username);

    const token = data?.token || data?.access_token || (response as any)?.token || (response as any)?.access_token;
    if (!token) {
      throw new AuthError("Token otentikasi tidak ditemukan pada respon server.");
    }

    // Sesuaikan dengan schema AuthUser kita
    const userPayload = {
      ...rawUser,
      id: String(rawUser?.id ?? data?.id ?? "user"),
      name: resolvedName,
      email: rawUser?.email ?? data?.email ?? "",
      avatar_url: extractAvatarUrl(rawUser, data),
      role: mappedRole,
      roles: roles.length > 0 ? roles : mappedRole ? [mappedRole] : [],
      profiles: data?.profiles ?? rawUser?.profiles ?? {},
    };

    return loginResponseSchema.parse({
      token,
      user: userPayload,
    });
  } catch (error) {
    throw toAuthError(error, "Gagal masuk. Periksa identitas lalu coba lagi.");
  }
}

export async function meRequest(): Promise<AuthUser> {
  const token = tokenStore.get();
  if (!token) {
    throw new AuthError("Sesi tidak ditemukan.");
  }

  try {
    const response = await authService.getCurrentUser();
    const data = (response && typeof response === "object" && "data" in response)
      ? (response as any).data
      : response;

    const rawUser = data?.user ?? (data?.id ? data : {}) ?? {};
    const roles: string[] = Array.isArray(data?.roles)
      ? data.roles
      : Array.isArray(rawUser?.roles)
      ? rawUser.roles
      : [];

    const mappedRole = resolveUserRole(roles, rawUser);
    const resolvedName = resolveUserName(rawUser, data);

    const userPayload = {
      ...rawUser,
      id: String(rawUser?.id ?? data?.id ?? "user"),
      name: resolvedName,
      email: rawUser?.email ?? data?.email ?? "",
      avatar_url: extractAvatarUrl(rawUser, data),
      role: mappedRole,
      roles: roles.length > 0 ? roles : mappedRole ? [mappedRole] : [],
      profiles: data?.profiles ?? rawUser?.profiles ?? {},
    };

    return authUserSchema.parse(userPayload);
  } catch (error) {
    throw toAuthError(error, "Gagal memuat profil.");
  }
}

export async function logoutRequest() {
  try {
    await authService.logout();
  } catch (error) {
    console.error("Gagal melakukan logout di server", error);
  } finally {
    // Local session must always clear even if the server logout fails.
    tokenStore.clear();
  }
}
