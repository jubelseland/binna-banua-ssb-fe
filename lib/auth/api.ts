import { isAxiosError } from "axios";
import axiosInstance from "@/lib/axios";
import { isLiveApi } from "@/lib/auth/config";
import { mockLogin, mockLogout, mockMe } from "@/lib/auth/mock";
import {
  authUserSchema,
  loginInputSchema,
  loginResponseSchema,
  unwrapApiData,
  type AuthUser,
  type LoginInput,
  type LoginResponse,
} from "@/lib/auth/schemas";
import { tokenStore } from "@/lib/auth/token";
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
    if (!isLiveApi()) {
      return loginResponseSchema.parse(await mockLogin(parsed));
    }

    const { data } = await axiosInstance.post("/auth/login", parsed);
    return loginResponseSchema.parse(unwrapApiData(data));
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
    if (!isLiveApi()) {
      return authUserSchema.parse(await mockMe(token));
    }

    const { data } = await axiosInstance.get("/auth/me");
    return authUserSchema.parse(unwrapApiData(data));
  } catch (error) {
    throw toAuthError(error, "Gagal memuat profil.");
  }
}

export async function logoutRequest() {
  try {
    if (!isLiveApi()) {
      await mockLogout();
      return;
    }
    await axiosInstance.post("/auth/logout");
  } catch {
    // Local session still has to clear even if the server logout fails.
  }
}
