"use client";
// ============================================================================
// REPORTS PAGE — pick a date range, preview the data, optionally download
// the whole thing as a PDF.
// ============================================================================
import { useState } from "react";
import { api, apiErrorMessage, API_BASE_URL, tokenStore } from "../../_lib/api";
import Loading from "../../_components/Loading";

export default function ReportsPage() {
  const today = new Date().toISOString().slice(0, 10);
  const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  const [from, setFrom] = useState(monthAgo);
  const [to, setTo] = useState(today);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    setLoading(true); setError(null);
    try {
      const res = await api.get("/reports/between", { params: { from, to } });
      setData(res.data);
    } catch (e) { setError(apiErrorMessage(e)); }
    finally { setLoading(false); }
  };

  const downloadPdf = async () => {
    try {
      const res = await api.get("/reports/pdf", { params: { from, to }, responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url; a.download = `report-${from}-to-${to}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert(apiErrorMessage(e));
    }
  };

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Reports</h2>

      <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-4 mb-4 flex flex-wrap gap-3 items-end">
        <label className="block">
          <span className="text-sm font-medium">From</span>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 rounded-md border border-[var(--border)] px-3 py-2 text-sm" />
        </label>
        <label className="block">
          <span className="text-sm font-medium">To</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 rounded-md border border-[var(--border)] px-3 py-2 text-sm" />
        </label>
        <button onClick={generate} className="rounded-md bg-[var(--accent)] text-white px-4 py-2 text-sm">Generate</button>
        <button onClick={downloadPdf} className="rounded-md border border-[var(--border)] px-4 py-2 text-sm">Download PDF</button>
      </div>

      {error && <p className="text-red-600 text-sm mb-3">{error}</p>}
      {loading && <Loading />}

      {data && (
        <div className="space-y-6">
          <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-4">
            <p className="text-sm text-[var(--muted)]">Period</p>
            <p className="font-medium">
              {new Date(data.from).toDateString()} → {new Date(data.to).toDateString()}
            </p>
            <p className="mt-2 text-sm text-[var(--muted)]">Total amount</p>
            <p className="text-2xl font-bold">{data.totalAmount.toLocaleString()}</p>
          </div>

          <ReportSection title={`Posts (${data.posts.length})`}>
            <ul className="space-y-2 text-sm">
              {data.posts.map((p: any) => (
                <li key={p.id} className="rounded-md bg-white border border-[var(--border)] p-3">
                  <div className="font-medium">{p.title}</div>
                  <div className="text-xs text-[var(--muted)]">
                    {p.status} • amount {p.amount} • {p.author?.firstName} {p.author?.lastName} • {new Date(p.createdAt).toLocaleString()}
                  </div>
                </li>
              ))}
              {!data.posts.length && <p className="text-[var(--muted)]">No posts in this range.</p>}
            </ul>
          </ReportSection>

          <ReportSection title={`Products (${data.products.length})`}>
            <ul className="space-y-2 text-sm">
              {data.products.map((p: any) => (
                <li key={p.id} className="rounded-md bg-white border border-[var(--border)] p-3">
                  <div className="font-medium">{p.name}</div>
                  <div className="text-xs text-[var(--muted)]">price {p.price} • qty {p.quantity} • {p.status}</div>
                </li>
              ))}
              {!data.products.length && <p className="text-[var(--muted)]">No products in this range.</p>}
            </ul>
          </ReportSection>
        </div>
      )}
    </div>
  );
}

function ReportSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="font-semibold mb-2">{title}</h3>
      {children}
    </div>
  );
}
