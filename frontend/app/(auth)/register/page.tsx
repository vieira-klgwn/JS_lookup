"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useAuth from "../../context/AuthContext";

export default function RegisterPage() {
  const router = useRouter();
  const { signup, user, loading } = useAuth();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phoneNumber: "",
    password: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);

  const update = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signup(form);
    } catch (err: any) {
      setError(err.message || "Signup failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Create account</h1>
      <p className="text-sm text-[var(--muted)] mb-6">All new accounts start with the USER role.</p>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium">First name</label>
            <input value={form.firstName} onChange={update("firstName")} required className="mt-1 w-full rounded-md border border-[var(--border)] px-3 py-2 outline-none focus:border-[var(--accent)]" />
          </div>
          <div>
            <label className="text-sm font-medium">Last name</label>
            <input value={form.lastName} onChange={update("lastName")} required className="mt-1 w-full rounded-md border border-[var(--border)] px-3 py-2 outline-none focus:border-[var(--accent)]" />
          </div>
        </div>
        <div>
          <label className="text-sm font-medium">Email</label>
          <input type="email" value={form.email} onChange={update("email")} required className="mt-1 w-full rounded-md border border-[var(--border)] px-3 py-2 outline-none focus:border-[var(--accent)]" />
        </div>
        <div>
          <label className="text-sm font-medium">Phone (optional)</label>
          <input value={form.phoneNumber} onChange={update("phoneNumber")} className="mt-1 w-full rounded-md border border-[var(--border)] px-3 py-2 outline-none focus:border-[var(--accent)]" />
        </div>
        <div>
          <label className="text-sm font-medium">Password</label>
          <input type="password" value={form.password} onChange={update("password")} required minLength={6} className="mt-1 w-full rounded-md border border-[var(--border)] px-3 py-2 outline-none focus:border-[var(--accent)]" />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-[var(--accent)] py-2 text-white font-medium hover:opacity-90 disabled:opacity-50"
        >
          {submitting ? "Creating..." : "Create account"}
        </button>
      </form>

      <p className="mt-4 text-sm text-center">
        Already have an account?{" "}
        <Link href="/login" className="text-[var(--accent)] hover:underline">Sign in</Link>
      </p>
    </div>
  );
}
