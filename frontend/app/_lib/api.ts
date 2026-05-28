// ============================================================================
// API CLIENT — a SINGLE axios instance every component uses.
// ============================================================================
// WHY we centralize it:
//   1) We set the base URL ONCE.
//   2) A request interceptor attaches the access token automatically.
//   3) A response interceptor detects 401 errors and silently tries to
//      refresh the token using the refresh token. If refresh fails the
//      user is forced back to /login.
// ============================================================================
import axios, {
  AxiosError,
  AxiosInstance,
  AxiosRequestConfig,
} from "axios";

// Change here if the backend ever moves to another port / host.
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

// Internal helpers (typed `any` because we use them very early and want
// to keep this file beginner-friendly).
const TOKEN_KEY = "accessToken";
const REFRESH_KEY = "refreshToken";

export const tokenStore = {
  getAccess: () => (typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null),
  getRefresh: () => (typeof window !== "undefined" ? localStorage.getItem(REFRESH_KEY) : null),
  set: (access: string, refresh: string) => {
    localStorage.setItem(TOKEN_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

// The shared axios instance ------------------------------------------------
export const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

// REQUEST interceptor: glue the access token onto every outgoing request.
api.interceptors.request.use((config) => {
  const token = tokenStore.getAccess();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as any).Authorization = `Bearer ${token}`;
  }
  return config;
});

// RESPONSE interceptor: if we get 401 we try to refresh ONCE and retry the
// original request. If refresh also fails we wipe storage and bounce home.
let refreshing: Promise<string> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as AxiosRequestConfig & { _retry?: boolean };

    const status = error.response?.status;
    const refreshToken = tokenStore.getRefresh();

    // Only attempt refresh if:
    //   * status is 401
    //   * we have a refresh token
    //   * we haven't already retried this request
    //   * the failing request itself is NOT the refresh endpoint
    if (
      status === 401 &&
      refreshToken &&
      !original._retry &&
      !original.url?.includes("/auth/refresh")
    ) {
      original._retry = true;
      try {
        // share one in-flight refresh among many parallel 401s
        refreshing =
          refreshing ||
          axios
            .post(`${API_BASE_URL}/auth/refresh`, undefined, {
              headers: { Authorization: `Bearer ${refreshToken}` },
            })
            .then((res) => {
              tokenStore.set(res.data.accessToken, res.data.refreshToken);
              return res.data.accessToken as string;
            })
            .finally(() => {
              refreshing = null;
            });

        const newAccess = await refreshing;
        original.headers = original.headers ?? {};
        (original.headers as any).Authorization = `Bearer ${newAccess}`;
        return api(original);
      } catch (e) {
        tokenStore.clear();
        if (typeof window !== "undefined") window.location.href = "/login";
        return Promise.reject(e);
      }
    }

    return Promise.reject(error);
  },
);

// Helper used by pages to turn an axios error into a readable string.
export function apiErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as any;
    if (Array.isArray(data?.message)) return data.message.join(", ");
    return data?.message || err.message;
  }
  return "Something went wrong";
}
