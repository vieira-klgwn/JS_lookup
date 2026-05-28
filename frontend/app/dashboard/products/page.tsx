"use client";
// ============================================================================
// PRODUCTS PAGE — COPY THIS FILE to spin up a NEW CRUD page during the exam.
// ============================================================================
// What to change when adapting (e.g. to Rooms / Cars / Books):
//   1) endpoint URL          /products          ->  /rooms
//   2) Item type              Product           ->  Room
//   3) form fields            name/price        ->  number/floor
//   4) table columns
// Everything else (list, add, edit, delete, modal, pagination, search) stays.
// ============================================================================
import { useEffect, useState } from "react";
import useAuth from "../../context/AuthContext";
import { api, apiErrorMessage } from "../../_lib/api";
import DataTable, { Column } from "../../_components/DataTable";
import Modal from "../../_components/Modal";
import Pagination from "../../_components/Pagination";

type Product = {
  id: number;
  name: string;
  description?: string;
  price: number;
  quantity: number;
  status: string;
  createdAt: string;
};

type Meta = { total: number; page: number; limit: number; totalPages: number };

const EMPTY: Omit<Product, "id" | "createdAt"> = {
  name: "",
  description: "",
  price: 0,
  quantity: 0,
  status: "ACTIVE",
};

export default function ProductsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  // ---- state ---------------------------------------------------------
  const [rows, setRows] = useState<Product[]>([]);
  const [meta, setMeta] = useState<Meta>({ total: 0, page: 1, limit: 10, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);

  // form / modal state
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<typeof EMPTY>(EMPTY);

  // ---- fetch ---------------------------------------------------------
  const load = async (page = meta.page, q = search) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/products", { params: { page, limit: meta.limit, search: q || undefined } });
      setRows(res.data.data);
      setMeta(res.data.meta);
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(1, ""); /* initial */ /* eslint-disable-next-line */ }, []);

  // ---- create / update ----------------------------------------------
  const openAdd = () => { setEditing(null); setForm(EMPTY); setOpen(true); };
  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description || "",
      price: p.price,
      quantity: p.quantity,
      status: p.status,
    });
    setOpen(true);
  };

  const submit = async () => {
    try {
      if (editing) await api.put(`/products/${editing.id}`, form);
      else await api.post("/products", form);
      setOpen(false);
      load(meta.page, search);
    } catch (e) {
      setError(apiErrorMessage(e));
    }
  };

  const remove = async (p: Product) => {
    if (!confirm(`Delete "${p.name}"?`)) return;
    try {
      await api.delete(`/products/${p.id}`);
      load(meta.page, search);
    } catch (e) {
      setError(apiErrorMessage(e));
    }
  };

  // ---- table config -------------------------------------------------
  const columns: Column<Product>[] = [
    { header: "ID", cell: (r) => r.id, width: "70px" },
    { header: "Name", cell: (r) => <span className="font-medium">{r.name}</span> },
    { header: "Price", cell: (r) => r.price.toLocaleString() },
    { header: "Qty", cell: (r) => r.quantity },
    {
      header: "Status",
      cell: (r) => (
        <span
          className={
            "rounded-full px-2 py-0.5 text-xs " +
            (r.status === "ACTIVE"
              ? "bg-green-100 text-green-700"
              : "bg-amber-100 text-amber-700")
          }
        >
          {r.status}
        </span>
      ),
    },
    { header: "Created", cell: (r) => new Date(r.createdAt).toLocaleDateString() },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-4 gap-3">
        <h2 className="text-xl font-bold">Products</h2>
        {isAdmin && (
          <button onClick={openAdd} className="rounded-md bg-[var(--accent)] text-white px-4 py-2 text-sm">
            + New product
          </button>
        )}
      </div>

      {/* SEARCH BAR */}
      <div className="mb-3 flex gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search..."
          className="flex-1 rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm"
        />
        <button
          onClick={() => load(1, search)}
          className="rounded-md border border-[var(--border)] px-3 py-2 text-sm bg-white"
        >
          Search
        </button>
      </div>

      {error && <p className="mb-3 text-red-600 text-sm">{error}</p>}

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        actions={
          isAdmin
            ? (r) => [
                { label: "Edit", onClick: () => openEdit(r) },
                { label: "Delete", onClick: () => remove(r), destructive: true },
              ]
            : undefined
        }
      />

      <Pagination
        page={meta.page}
        totalPages={meta.totalPages}
        onChange={(p) => load(p, search)}
      />

      {/* ADD / EDIT MODAL */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Edit product" : "New product"}
        footer={
          <>
            <button onClick={() => setOpen(false)} className="px-3 py-1 rounded-md border border-[var(--border)] text-sm">Cancel</button>
            <button onClick={submit} className="px-3 py-1 rounded-md bg-[var(--accent)] text-white text-sm">Save</button>
          </>
        }
      >
        <div className="space-y-3">
          <Field label="Name">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" />
          </Field>
          <Field label="Description">
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Price">
              <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className="input" />
            </Field>
            <Field label="Quantity">
              <input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} className="input" />
            </Field>
          </div>
          <Field label="Status">
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input">
              <option value="ACTIVE">ACTIVE</option>
              <option value="OUT_OF_STOCK">OUT_OF_STOCK</option>
              <option value="DISCONTINUED">DISCONTINUED</option>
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
