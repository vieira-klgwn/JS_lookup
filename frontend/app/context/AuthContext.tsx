"use client";
// ============================================================================
// AUTH CONTEXT — exposes user/login/signup/logout to the whole app.
// ============================================================================
// HOW IT WORKS:
//   * On mount we read localStorage. If we have an access token we call
//     /auth/profile to validate it and fetch the user record.
//   * login()  / signup()  call the backend, save BOTH tokens and the user.
//   * logout() calls the backend, clears storage and routes to /login.
//   * The axios api client (api.ts) auto-refreshes silently on 401.
// ============================================================================
import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { api, tokenStore, apiErrorMessage } from "../_lib/api";

export type AuthUser = {
  userId: number;
  email: string;
  role: "ADMIN" | "USER";
};

type AuthCtx = {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (data: SignupInput) => Promise<void>;
  logout: () => Promise<void>;
};

export type SignupInput = {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
};

const AuthContext = createContext<AuthCtx | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  // On first render, hydrate the session from localStorage.
  useEffect(() => {
    const token = tokenStore.getAccess();
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get("/auth/profile")
      .then((res) => setUser(res.data as AuthUser))
      .catch(() => {
        tokenStore.clear();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const res = await api.post("/auth/login", { email, password });
      tokenStore.set(res.data.accessToken, res.data.refreshToken);
      const profile = await api.get("/auth/profile");
      setUser(profile.data);
      router.push("/dashboard");
    } catch (err) {
      throw new Error(apiErrorMessage(err));
    }
  };

  const signup = async (data: SignupInput) => {
    try {
      const res = await api.post("/auth/register", data);
      tokenStore.set(res.data.accessToken, res.data.refreshToken);
      const profile = await api.get("/auth/profile");
      setUser(profile.data);
      router.push("/dashboard");
    } catch (err) {
      throw new Error(apiErrorMessage(err));
    }
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // ignore — we will clear storage anyway
    }
    tokenStore.clear();
    setUser(null);
    router.push("/login");
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook — saves us from importing useContext every time.
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
};

export default useAuth;
