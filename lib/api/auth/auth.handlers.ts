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
  const isEmail = (val?: any) => typeof val === "string" && val.includes("@");

  // Prioritas 1: Ambil full_name eksplisit dari rawUser, employee, coach, atau profiles
  const fullNameCandidate =
    rawUser?.full_name ||
    data?.full_name ||
    rawUser?.employee?.full_name ||
    data?.employee?.full_name ||
    rawUser?.coach?.full_name ||
    data?.coach?.full_name ||
    rawUser?.profiles?.coach?.full_name ||
    data?.profiles?.coach?.full_name ||
    rawUser?.profiles?.employee?.full_name ||
    data?.profiles?.employee?.full_name ||
    rawUser?.profiles?.student?.full_name ||
    data?.profiles?.student?.full_name ||
    rawUser?.nama_lengkap ||
    data?.nama_lengkap;

  if (fullNameCandidate && typeof fullNameCandidate === "string" && fullNameCandidate.trim()) {
    return fullNameCandidate.trim();
  }

  // Prioritas 2: Ambil name/nama yang BUKAN email
  const nameCandidate =
    (!isEmail(rawUser?.name) ? rawUser?.name : null) ||
    (!isEmail(data?.name) ? data?.name : null) ||
    (!isEmail(rawUser?.nama) ? rawUser?.nama : null) ||
    (!isEmail(data?.nama) ? data?.nama : null) ||
    data?.profiles?.coach?.name ||
    data?.profiles?.employee?.name ||
    data?.profiles?.student?.name;

  if (nameCandidate && typeof nameCandidate === "string" && nameCandidate.trim()) {
    return nameCandidate.trim();
  }

  // Fallback: Jika berupa email, format menjadi nama panggilan yang bersih
  const rawFallback = rawUser?.name || data?.name || rawUser?.username || fallbackUsername;
  if (rawFallback && typeof rawFallback === "string") {
    if (isEmail(rawFallback)) {
      const clean = rawFallback.split("@")[0].replace(/[-_.]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
      if (clean) return clean;
    }
    return rawFallback;
  }

  return "Pengguna";
}

function resolveUserRole(roles: string[], rawUser: any): "teacher" | "student" | "parent" | "admin" | "employee" | undefined {
  // 1. Cek jika active_actor diset
  const actor = String(rawUser?.active_actor || "").toLowerCase();
  if (actor === "employee" || actor === "admin") return "employee";
  if (actor === "coach" || actor === "pelatih" || actor === "teacher") return "teacher";
  if (actor === "student" || actor === "siswa" || actor === "pemain") return "student";
  if (actor === "parent" || actor === "orangtua") return "parent";

  // 2. Cek roles array
  if (roles.some((r) => /admin|superadmin|administrator/i.test(r))) return "admin";
  if (roles.some((r) => /employee|pegawai|staff/i.test(r))) return "employee";
  if (roles.some((r) => /pelatih|teacher|coach/i.test(r))) return "teacher";
  if (roles.some((r) => /siswa|student|pemain/i.test(r))) return "student";
  if (roles.some((r) => /parent|orangtua|wali/i.test(r))) return "parent";

  // 3. Cek rawUser.role
  if (rawUser?.role) {
    const r = String(rawUser.role).toLowerCase();
    if (r === "admin" || r === "superadmin") return "admin";
    if (r === "employee" || r === "pegawai" || r === "staff") return "employee";
    if (r === "pelatih" || r === "teacher" || r === "coach") return "teacher";
    if (r === "siswa" || r === "student" || r === "pemain") return "student";
    if (r === "parent" || r === "orangtua") return "parent";
  }

  // 4. Cek profil
  if (rawUser?.profiles?.employee) return "employee";
  if (rawUser?.profiles?.coach) return "teacher";
  if (rawUser?.profiles?.student) return "student";

  return undefined;
}

export async function loginRequest(input: LoginInput): Promise<LoginResponse> {
  const parsed = loginInputSchema.parse(input);

  try {
    let response;
    let effectiveActor = parsed.active_actor;

    try {
      response = await authService.login(parsed);
    } catch (firstErr: any) {
      // Jika login tanpa active_actor gagal, otomatis coba coach lalu employee
      if (!parsed.active_actor) {
        try {
          response = await authService.login({ ...parsed, active_actor: "coach" });
          effectiveActor = "coach";
        } catch {
          try {
            response = await authService.login({ ...parsed, active_actor: "employee" });
            effectiveActor = "employee";
          } catch {
            throw firstErr;
          }
        }
      } else if (parsed.active_actor === "coach") {
        try {
          response = await authService.login({ ...parsed, active_actor: "employee" });
          effectiveActor = "employee";
        } catch {
          throw firstErr;
        }
      } else if (parsed.active_actor === "employee") {
        try {
          response = await authService.login({ ...parsed, active_actor: "coach" });
          effectiveActor = "coach";
        } catch {
          throw firstErr;
        }
      } else {
        throw firstErr;
      }
    }

    const data = (response && typeof response === "object" && "data" in response)
      ? (response as any).data
      : response;

    const rawUser = data?.user ?? (data?.token ? data : {}) ?? {};
    const roles: string[] = Array.isArray(data?.roles)
      ? data.roles
      : Array.isArray(rawUser?.roles)
      ? rawUser.roles
      : [];

    const mappedRole = resolveUserRole(roles, { ...rawUser, active_actor: effectiveActor, profiles: data?.profiles ?? rawUser?.profiles });
    const resolvedName = resolveUserName(rawUser, data, parsed.username);

    // Otomatis tentukan active_actor jika tidak ditentukan sebelumnya
    const autoDetectedActor = 
      effectiveActor ||
      data?.active_actor ||
      rawUser?.active_actor ||
      (mappedRole === "employee" || mappedRole === "admin" ? "employee" : mappedRole === "teacher" ? "coach" : "student");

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
      roles: data.roles || rawUser?.roles,
      active_actor: autoDetectedActor,
      profiles: data.profiles || rawUser?.profiles,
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

    const mappedRole = resolveUserRole(roles, { ...rawUser, profiles: data?.profiles ?? rawUser?.profiles });
    const resolvedName = resolveUserName(rawUser, data);

    const userPayload = {
      ...rawUser,
      id: String(rawUser?.id ?? data?.id ?? "user"),
      name: resolvedName,
      email: rawUser?.email ?? data?.email ?? "",
      avatar_url: extractAvatarUrl(rawUser, data),
      role: mappedRole,
      roles: data.roles || rawUser?.roles,
      active_actor: data?.active_actor || rawUser?.active_actor,
      profiles: data.profiles || rawUser?.profiles,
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
