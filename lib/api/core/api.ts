import { usePwaUserStore } from "@/store/pwa-user-store";
import { tokenStore } from "@/lib/auth/token";
import { getApiBaseUrl } from "@/lib/auth/config";

interface FetchOptions extends RequestInit {
  requireAuth?: boolean;
}

export async function fetchApi<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
  const { requireAuth = true, ...customOptions } = options;
  const headers = new Headers(customOptions.headers);

  // Selalu set Content-Type JSON jika belum ada
  if (!headers.has("Content-Type") && !(customOptions.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  
  headers.set("Accept", "application/json");

  // Otomatis tempel token dari localStorage jika diperlukan
  if (requireAuth) {
    const token = tokenStore.get();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  // Otomatis tempel X-Active-Actor dari store jika belum ada
  if (!headers.has("X-Active-Actor")) {
    const user = usePwaUserStore.getState().user;
    if (user?.active_actor) {
      headers.set("X-Active-Actor", user.active_actor);
    }
  }

  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  const response = await fetch(url, {
    ...customOptions,
    headers,
  });

  // Jika sukses, kembalikan json
  if (response.ok) {
    const text = await response.text();
    if (!text.trim()) return {} as T;
    try {
      return JSON.parse(text) as T;
    } catch {
      return {} as T;
    }
  }

  // Jika gagal, tangkap pesan error
  let errorMessage = "Terjadi kesalahan pada server.";
  let errorData: any = null;
  try {
    errorData = await response.json();
    
    // Log error response untuk memudahkan debugging validasi
    if (response.status === 422) {
      console.warn("[API 422 Validation Error]:", errorData);
    }

    const rawErrors = errorData.errors || errorData.data?.errors || (typeof errorData.data === 'object' ? errorData.data : null);
    if (rawErrors && typeof rawErrors === 'object') {
      const allMsgs: string[] = [];
      Object.entries(rawErrors).forEach(([field, val]) => {
        if (Array.isArray(val)) {
          allMsgs.push(`${field}: ${val.join(", ")}`);
        } else if (typeof val === 'string') {
          allMsgs.push(`${field}: ${val}`);
        }
      });
      if (allMsgs.length > 0) {
        errorMessage = allMsgs.join(" | ");
      } else if (errorData.message) {
        errorMessage = errorData.message;
      }
    } else if (errorData.message) {
      errorMessage = errorData.message;
    }
  } catch (e) {
    errorMessage = response.statusText || errorMessage;
  }

  // Handle Unauthorized (Token Expired)
  if (response.status === 401) {
    tokenStore.clear();
    usePwaUserStore.getState().clearSession();
    // Opsional: force redirect to login jika di client side, tapi cukup clear session dulu.
  }

  const apiError: any = new Error(errorMessage);
  apiError.status = response.status;
  apiError.data = errorData;
  throw apiError;
}
