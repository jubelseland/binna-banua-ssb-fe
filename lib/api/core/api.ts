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
    
    if (errorData.errors && typeof errorData.errors === 'object') {
      const firstKey = Object.keys(errorData.errors)[0];
      if (firstKey && Array.isArray(errorData.errors[firstKey]) && errorData.errors[firstKey].length > 0) {
        errorMessage = errorData.errors[firstKey][0];
      } else {
        errorMessage = errorData.message || errorMessage;
      }
    } else {
      errorMessage = errorData.message || errorMessage;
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
