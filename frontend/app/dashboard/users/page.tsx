"use client";
// ============================================================================
// USERS PAGE — admin-only. Shows the list and lets admin change roles or
// delete accounts. Non-admins are redirected away.
// ============================================================================
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import useAuth from "../../context/AuthContext";
import { api, apiErrorMessage } from "../../_lib/api";
import DataTable, { Column } from "../../_components/DataTable";
import Modal from "../../_components/Modal";
import Pagination from "../../_components/Pagination";

type U = {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  role: "ADMIN" | "USER";
  createdAt: string;
};

type Meta = { total: number; page: number; limit: number; totalPages: number };

export default function UsersPage() {
  const { user } = useAuth();
  const router = useRouter();

  // Block non-admin access.
  useEffect(() => {
    if (user && user.role !== "ADMIN") router.replace("/dashboard");
  }, [user, router]);

  const [rows, setRows] = useState<U[]>([]);
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, limit: 10, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<U | null>(null);
  const [form, setForm] = useState({
    email: "",
    firstName: "",
    lastName: "",
    phoneNumber: "",
    password: "",
    role: "USER" as "ADMIN" | "USER",
  });

  const load = async (page = meta.page, q = search) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/users", { params: { page, limit: meta.limit, search: q || undefined } });
      setRows(res.data.data);
      setMeta(res.data.meta);
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(1, ""); /* eslint-disable-next-line */ }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ email: "", firstName: "", lastName: "", phoneNumber: "", password: "", role: "USER" });
    setOpen(true);
  };

  const openEdit = (u: U) => {
    setEditing(u);
    setForm({
      email: u.email,
      firstName: u.firstName,
      lastName: u.lastName,
      phoneNumber: u.phoneNumber || "",
      password: "",   // empty = don't change
      role: u.role,
    });
    setOpen(true);
  };

  const submit = async () => {
    try {
      const payload: any = { ...form };
      if (editing && !payload.password) delete payload.password;  // don't overwrite if blank
      if (editing) await api.put(`/users/${editing.id}`, payload);
      else await api.post("/users", payload);
      setOpen(false);
      load(meta.page, search);
    } catch (e) {
      setError(apiErrorMessage(e));
    }
  };

  const remove = async (u: U) => {
    if (!confirm(`Delete ${u.email}?`)) return;
    try {
      await api.delete(`/users/${u.id}`);
      load(meta.page, search);
    } catch (e) {
      setError(apiErrorMessage(e));
    }
  };

  const columns: Column<U>[] = [
    { header: "ID", cell: (r) => r.id, width: "70px" },
    { header: "Name", cell: (r) => `${r.firstName} ${r.lastName}` },
    { header: "Email", cell: (r) => r.email },
    { header: "Phone", cell: (r) => r.phoneNumber || "—" },
    {
      header: "Role",
      cell: (r) => (
        <span
          className={
            "rounded-full px-2 py-0.5 text-xs " +
            (r.role === "ADMIN" ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-700")
          }
        >
          {r.role}
        </span>
      ),
    },
    { header: "Created", cell: (r) => new Date(r.createdAt).toLocaleDateString() },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-4 gap-3">
        <h2 className="text-xl font-bold">Users</h2>
        <button onClick={openAdd} className="rounded-md bg-[var(--accent)] text-white px-4 py-2 text-sm">+ New user</button>
      </div>

      <div className="mb-3 flex gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or email..."
          className="flex-1 rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm"
        />
        <button onClick={() => load(1, search)} className="rounded-md border border-[var(--border)] px-3 py-2 text-sm bg-white">Search</button>
      </div>

      {error && <p className="mb-3 text-red-600 text-sm">{error}</p>}

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        actions={(r) => [
          { label: "Edit", onClick: () => openEdit(r) },
          { label: "Delete", onClick: () => remove(r), destructive: true },
        ]}
      />

      <Pagination page={meta.page} totalPages={meta.totalPages} onChange={(p) => load(p, search)} />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit user" : "New user"}
        footer={
          <>
            <button onClick={() => setOpen(false)} className="px-3 py-1 rounded-md border border-[var(--border)] text-sm">Cancel</button>
            <button onClick={submit} className="px-3 py-1 rounded-md bg-[var(--accent)] text-white text-sm">Save</button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="First name"><input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="input" /></Field>
            <Field label="Last name"><input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="input" /></Field>
          </div>
          <Field label="Email"><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" /></Field>
          <Field label="Phone (optional)"><input value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} className="input" /></Field>
          <Field label={editing ? "Password (leave blank to keep)" : "Password"}>
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input" />
          </Field>
          <Field label="Role">
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as any })} className="input">
              <option value="USER">USER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </Field>
        </div>

        <style jsx>{`
          .input { width: 100%; border: 1px solid var(--border); border-radius: 6px; padding: 6px 10px; font-size: 14px; outline: none; }
          .input:focus { border-color: var(--accent); }
        `}</style>
      </Modal>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
