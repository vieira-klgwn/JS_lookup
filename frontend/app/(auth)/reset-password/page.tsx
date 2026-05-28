"use client";
import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api, apiErrorMessage } from "../../_lib/api";

function ResetForm() {
  const params = useSearchParams();
  const router = useRouter();
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // The reset link looks like /reset-password?token=abcdef
  useEffect(() => {
    setToken(params.get("token") || "");
  }, [params]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr(null); setMsg(null);
    try {
      const res = await api.post("/auth/reset-password", { token, newPassword: password });
      setMsg(res.data.message + " — Redirecting to login...");
      setTimeout(() => router.push("/login"), 1500);
    } catch (e) {
      setErr(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Reset password</h1>
      <p className="text-sm text-[var(--muted)] mb-6">Choose a new password for your account.</p>

      {msg && <div className="mb-4 rounded-md bg-green-50 border border-green-200 px-3 py-2 text-sm text-green-700">{msg}</div>}
      {err && <div className="mb-4 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{err}</div>}

      <form onSubmit={onSubmit} className="space-y-3">
        <div>
          <label className="text-sm font-medium">Reset token</label>
          <input
            value={token}
            onChange={(e) => setToken(e.target.value)}
            required
            className="mt-1 w-full rounded-md border border-[var(--border)] px-3 py-2 outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div>
          <label className="text-sm font-medium">New password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="mt-1 w-full rounded-md border border-[var(--border)] px-3 py-2 outline-none focus:border-[var(--accent)]"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-md bg-[var(--accent)] py-2 text-white font-medium hover:opacity-90 disabled:opacity-50"
        >
          {busy ? "Saving..." : "Reset password"}
        </button>
      </form>

      <p className="mt-4 text-sm text-center">
        <Link href="/login" className="text-[var(--accent)] hover:underline">Back to login</Link>
      </p>
    </div>
  );
}

// useSearchParams must be wrapped in <Suspense> when used in a client page.
export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
