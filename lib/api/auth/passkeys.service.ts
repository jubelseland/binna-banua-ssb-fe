import { fetchApi } from "../core/api";

export const passkeysService = {
  loginOptions: (login?: string) =>
    fetchApi<unknown>("/api/v1/auth/passkeys/login/options", {
      method: "POST",
      body: JSON.stringify(login ? { login } : {}),
      requireAuth: false,
    }),

  login: (credential: Record<string, unknown>, activeActor?: string) =>
    fetchApi<unknown>("/api/v1/auth/passkeys/login", {
      method: "POST",
      body: JSON.stringify({
        credential,
        ...(activeActor ? { active_actor: activeActor } : {}),
      }),
      requireAuth: false,
    }),

  registerOptions: () =>
    fetchApi<unknown>("/api/v1/auth/passkeys/register/options", {
      method: "POST",
      body: JSON.stringify({}),
    }),

  register: (credential: Record<string, unknown>, name?: string) =>
    fetchApi<unknown>("/api/v1/auth/passkeys/register", {
      method: "POST",
      body: JSON.stringify({
        credential,
        ...(name ? { name } : {}),
      }),
    }),

  list: () => fetchApi<unknown>("/api/v1/auth/passkeys"),

  remove: (id: string) =>
    fetchApi<unknown>(`/api/v1/auth/passkeys/${id}`, {
      method: "DELETE",
    }),
};
