"use client";
import { useEffect, useState } from "react";
import useAuth from "../../context/AuthContext";
import { api, apiErrorMessage } from "../../_lib/api";
import DataTable, { Column } from "../../_components/DataTable";
import Modal from "../../_components/Modal";

type C = { id: number; name: string; createdAt: string };

export default function CategoriesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [rows, setRows] = useState<C[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<C | null>(null);
  const [name, setName] = useState("");

  const load = async () => {
    setLoading(true);
    try { setRows((await api.get("/categories")).data); }
    catch (e) { setError(apiErrorMessage(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openAdd = () => { setEditing(null); setName(""); setOpen(true); };
  const openEdit = (c: C) => { setEditing(c); setName(c.name); setOpen(true); };

  const submit = async () => {
    try {
      if (editing) await api.put(`/categories/${editing.id}`, { name });
      else await api.post("/categories", { name });
      setOpen(false); load();
    } catch (e) { setError(apiErrorMessage(e)); }
  };

  const remove = async (c: C) => {
    if (!confirm(`Delete category "${c.name}"?`)) return;
    try { await api.delete(`/categories/${c.id}`); load(); }
    catch (e) { setError(apiErrorMessage(e)); }
  };

  const columns: Column<C>[] = [
    { header: "ID", cell: (r) => r.id, width: "70px" },
    { header: "Name", cell: (r) => <span className="font-medium">{r.name}</span> },
    { header: "Created", cell: (r) => new Date(r.createdAt).toLocaleDateString() },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-4 gap-3">
        <h2 className="text-xl font-bold">Categories</h2>
        {isAdmin && (
          <button onClick={openAdd} className="rounded-md bg-[var(--accent)] text-white px-4 py-2 text-sm">+ New category</button>
        )}
      </div>

      {error && <p className="mb-3 text-red-600 text-sm">{error}</p>}

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        actions={isAdmin ? (r) => [
          { label: "Edit", onClick: () => openEdit(r) },
          { label: "Delete", onClick: () => remove(r), destructive: true },
        ] : undefined}
      />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit category" : "New category"}
        footer={
          <>
            <button onClick={() => setOpen(false)} className="px-3 py-1 rounded-md border border-[var(--border)] text-sm">Cancel</button>
            <button onClick={submit} className="px-3 py-1 rounded-md bg-[var(--accent)] text-white text-sm">Save</button>
          </>
        }
      >
        <label className="block">
          <span className="text-sm font-medium">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-md border border-[var(--border)] px-3 py-2 text-sm" />
        </label>
      </Modal>
    </div>
  );
}
