import { isAxiosError } from "axios";
import axiosInstance from "@/lib/axios";
import { isLiveApi } from "@/lib/auth/config";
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

function toAuthError(error: unknown, fallback: string) {
  if (error instanceof AuthError) return error;
  if (error instanceof Error && error.message) return new AuthError(error.message);
  if (isAxiosError(error)) {
    const payload = error.response?.data as { message?: string } | undefined;
    return new AuthError(payload?.message || fallback);
  }
  return new AuthError(fallback);
}

export async function loginRequest(input: LoginInput): Promise<LoginResponse> {
  const parsed = loginInputSchema.parse(input);

  try {
    const response = await authService.login(parsed);
    const data = response.data;

    let mappedRole = undefined;
    if (data.roles?.includes("pelatih") || data.roles?.includes("teacher")) {
      mappedRole = "teacher";
    } else if (data.roles?.includes("siswa") || data.roles?.includes("student")) {
      mappedRole = "student";
    } else if (data.roles?.includes("parent") || data.roles?.includes("orangtua")) {
      mappedRole = "parent";
    }

    // Sesuaikan dengan schema AuthUser kita
    const userPayload = {
      ...data.user,
      role: mappedRole,
      roles: data.roles,
      active_actor: data.active_actor,
      actor_contexts: data.actor_contexts,
      profiles: data.profiles
    };

    return loginResponseSchema.parse({
      token: data.token,
      user: userPayload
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
    const data = response.data;

    let mappedRole = undefined;
    if (data.roles?.includes("pelatih") || data.roles?.includes("teacher")) {
      mappedRole = "teacher";
    } else if (data.roles?.includes("siswa") || data.roles?.includes("student")) {
      mappedRole = "student";
    } else if (data.roles?.includes("parent") || data.roles?.includes("orangtua")) {
      mappedRole = "parent";
    }

    const userPayload = {
      ...data.user,
      role: mappedRole,
      roles: data.roles,
      active_actor: data.active_actor,
      actor_contexts: data.actor_contexts,
      profiles: data.profiles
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
