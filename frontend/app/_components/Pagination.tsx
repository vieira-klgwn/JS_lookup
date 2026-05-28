"use client";
// Simple page-numbers pagination. Reads `meta.page / meta.totalPages`.
export default function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (p: number) => void;
}) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 7);
  return (
    <div className="flex items-center justify-end gap-1 py-3">
      <button
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className="rounded-md border border-[var(--border)] px-3 py-1 text-sm disabled:opacity-40"
      >
        Prev
      </button>
      {pages.map((p) => (
        <button
          key={p}
          onClick={() => onChange(p)}
          className={
            "rounded-md px-3 py-1 text-sm " +
            (p === page
              ? "bg-[var(--accent)] text-white"
              : "border border-[var(--border)]")
          }
        >
          {p}
        </button>
      ))}
      <button
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        className="rounded-md border border-[var(--border)] px-3 py-1 text-sm disabled:opacity-40"
      >
        Next
      </button>
    </div>
  );
}
