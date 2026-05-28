"use client";
// ============================================================================
// POSTS PAGE — shows the OneToMany (User -> Posts) and ManyToMany (Categories)
// in action. Each row displays the author + a list of categories.
// ============================================================================
import { useEffect, useState } from "react";
import useAuth from "../../context/AuthContext";
import { api, apiErrorMessage } from "../../_lib/api";
import DataTable, { Column } from "../../_components/DataTable";
import Modal from "../../_components/Modal";
import Pagination from "../../_components/Pagination";

type Author = { id: number; email: string; firstName: string; lastName: string };
type Category = { id: number; name: string };
type Post = {
  id: number;
  title: string;
  content: string;
  status: string;
  amount: number;
  authorId: number;
  author?: Author;
  categories: Category[];
  createdAt: string;
};

const EMPTY = {
  title: "",
  content: "",
  status: "DRAFT",
  amount: 0,
  categoryIds: [] as number[],
};

export default function PostsPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Post[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 0 });
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Post | null>(null);
  const [form, setForm] = useState(EMPTY);

  const load = async (page = meta.page, q = search) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/posts", { params: { page, limit: meta.limit, search: q || undefined } });
      setRows(res.data.data);
      setMeta(res.data.meta);
    } catch (e) { setError(apiErrorMessage(e)); }
    finally { setLoading(false); }
  };

  // Load categories once (for the multi-select).
  useEffect(() => {
    api.get("/categories").then((r) => setCategories(r.data)).catch(() => {});
    load(1, "");
    /* eslint-disable-next-line */
  }, []);

  const openAdd = () => { setEditing(null); setForm(EMPTY); setOpen(true); };
  const openEdit = (p: Post) => {
    setEditing(p);
    setForm({
      title: p.title,
      content: p.content,
      status: p.status,
      amount: p.amount,
      categoryIds: p.categories.map((c) => c.id),
    });
    setOpen(true);
  };

  const submit = async () => {
    try {
      if (editing) await api.put(`/posts/${editing.id}`, form);
      else await api.post("/posts", form);
      setOpen(false);
      load(meta.page, search);
    } catch (e) { setError(apiErrorMessage(e)); }
  };

  const remove = async (p: Post) => {
    if (!confirm(`Delete "${p.title}"?`)) return;
    try { await api.delete(`/posts/${p.id}`); load(meta.page, search); }
    catch (e) { setError(apiErrorMessage(e)); }
  };

  const canEdit = (p: Post) => user?.role === "ADMIN" || p.authorId === user?.userId;

  const columns: Column<Post>[] = [
    { header: "ID", cell: (r) => r.id, width: "70px" },
    { header: "Title", cell: (r) => <span className="font-medium">{r.title}</span> },
    { header: "Author", cell: (r) => r.author ? `${r.author.firstName} ${r.author.lastName}` : "—" },
    { header: "Categories", cell: (r) => (
        <div className="flex flex-wrap gap-1">
          {r.categories.map((c) => (
            <span key={c.id} className="rounded-full bg-slate-100 text-slate-700 px-2 py-0.5 text-xs">{c.name}</span>
          ))}
        </div>
      ),
    },
    { header: "Status", cell: (r) => r.status },
    { header: "Amount", cell: (r) => r.amount.toLocaleString() },
    { header: "Created", cell: (r) => new Date(r.createdAt).toLocaleDateString() },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-4 gap-3">
        <h2 className="text-xl font-bold">Posts</h2>
        <button onClick={openAdd} className="rounded-md bg-[var(--accent)] text-white px-4 py-2 text-sm">+ New post</button>
      </div>

      <div className="mb-3 flex gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title or content..."
          className="flex-1 rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm"
        />
        <button onClick={() => load(1, search)} className="rounded-md border border-[var(--border)] px-3 py-2 text-sm bg-white">Search</button>
      </div>

      {error && <p className="mb-3 text-red-600 text-sm">{error}</p>}

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        actions={(r) => canEdit(r)
          ? [
              { label: "Edit", onClick: () => openEdit(r) },
              { label: "Delete", onClick: () => remove(r), destructive: true },
              { label: "PDF", onClick: () => downloadTicket(r.id) },
            ]
          : [{ label: "PDF", onClick: () => downloadTicket(r.id) }]}
      />

      <Pagination page={meta.page} totalPages={meta.totalPages} onChange={(p) => load(p, search)} />

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit post" : "New post"}
        footer={
          <>
            <button onClick={() => setOpen(false)} className="px-3 py-1 rounded-md border border-[var(--border)] text-sm">Cancel</button>
            <button onClick={submit} className="px-3 py-1 rounded-md bg-[var(--accent)] text-white text-sm">Save</button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Title">
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input" />
          </Field>
          <Field label="Content">
            <textarea rows={4} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="input" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input">
                <option value="DRAFT">DRAFT</option>
                <option value="PUBLISHED">PUBLISHED</option>
                <option value="ARCHIVED">ARCHIVED</option>
              </select>
            </Field>
            <Field label="Amount">
              <input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="input" />
            </Field>
          </div>
          <Field label="Categories (ctrl+click to multi-select)">
            <select
              multiple
              value={form.categoryIds.map(String)}
              onChange={(e) =>
                setForm({
                  ...form,
                  categoryIds: Array.from(e.target.selectedOptions).map((o) => Number(o.value)),
                })
              }
              className="input h-32"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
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

async function downloadTicket(id: number) {
  try {
    const res = await api.get(`/reports/ticket/${id}`, { responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url; a.download = `ticket-${id}.pdf`; a.click();
    URL.revokeObjectURL(url);
  } catch (e) {
    alert(apiErrorMessage(e));
  }
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
