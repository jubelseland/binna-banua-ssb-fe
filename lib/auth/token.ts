const TOKEN_KEY = "bb.access_token";

let memoryToken: string | null = null;

export const tokenStore = {
  get() {
    if (memoryToken) return memoryToken;
    if (typeof window === "undefined") return null;
    memoryToken =
      window.sessionStorage.getItem(TOKEN_KEY) ??
      window.localStorage.getItem(TOKEN_KEY);
    if (memoryToken && !window.sessionStorage.getItem(TOKEN_KEY)) {
      window.sessionStorage.setItem(TOKEN_KEY, memoryToken);
      window.localStorage.removeItem(TOKEN_KEY);
    }
    return memoryToken;
  },
  set(token: string) {
    memoryToken = token;
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(TOKEN_KEY, token);
      window.localStorage.removeItem(TOKEN_KEY);
    }
  },
  clear() {
    memoryToken = null;
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(TOKEN_KEY);
      window.localStorage.removeItem(TOKEN_KEY);
    }
  },
};
