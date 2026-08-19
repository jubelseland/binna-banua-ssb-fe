import axios from "axios";

// Logic penentuan baseURL per subdomain ( Sesuai spesifikasi referensi one-school-pwa )
const getBaseURL = () => {
  if (typeof window === "undefined") {
    return "https://api.footballschool.id/v1";
  }
  
  const hostname = window.location.hostname;
  const protocol = window.location.protocol;
  
  if (hostname.includes("localhost") || hostname.includes("127.0.0.1")) {
    // Development fallback / local proxy simulasi
    return "https://staging-api.footballschool.id/v1";
  }
  
  if (hostname.includes(".") && !hostname.startsWith("www.")) {
    // Production: hostname-nya langsung jadi base API
    return `${protocol}//${hostname}/api/v1`;
  }
  
  return "https://api.footballschool.id/v1";
};

export const axiosInstance = axios.create({
  baseURL: getBaseURL(),
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Interceptor otomatis menyisipkan token Bearer dari pwa-user-storage (localStorage)
axiosInstance.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    try {
      const storage = localStorage.getItem("pwa-user-storage");
      if (storage) {
        const parsed = JSON.parse(storage);
        const token = parsed?.state?.user?.token;
        if (token && config.headers) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
    } catch (error) {
      console.error("Failed to parse pwa-user-storage for token interceptor", error);
    }
  }
  return config;
});

export default axiosInstance;
