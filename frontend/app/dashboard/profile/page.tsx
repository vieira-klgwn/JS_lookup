"use client";
import { useEffect, useState } from "react";
import { api, apiErrorMessage } from "../../_lib/api";
import Loading from "../../_components/Loading";

type Me = {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  role: "ADMIN" | "USER";
  createdAt: string;
};

export default function ProfilePage() {
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // /auth/profile only gives the small payload. To get the full record we
    // hit /users/:id (any authenticated user can see their own record).
    api.get("/auth/profile")
      .then((r) => api.get(`/users/${r.data.userId}`))
      .then((r) => setMe(r.data))
      .catch((e) => setError(apiErrorMessage(e)));
  }, []);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!me) return <Loading />;

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">My profile</h2>
      <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-6 max-w-lg space-y-3">
        <Row label="Name" value={`${me.firstName} ${me.lastName}`} />
        <Row label="Email" value={me.email} />
        <Row label="Phone" value={me.phoneNumber || "—"} />
        <Row label="Role" value={me.role} />
        <Row label="Member since" value={new Date(me.createdAt).toLocaleDateString()} />
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-3 gap-3 text-sm">
      <span className="text-[var(--muted)]">{label}</span>
      <span className="col-span-2 font-medium">{value}</span>
    </div>
  );
}
