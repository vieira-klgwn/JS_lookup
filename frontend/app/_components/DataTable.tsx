"use client";
// ============================================================================
// DataTable — the workhorse component for CRUD listings.
// ============================================================================
// Pass it `columns` (a config array) and `rows`. It renders a clean table,
// loading state, empty state, and a per-row "actions" dropdown.
//
// EXAMPLE:
//   <DataTable
//     columns={[
//       { header: 'Name', cell: (row) => row.name },
//       { header: 'Price', cell: (row) => row.price },
//     ]}
//     rows={products}
//     actions={(row) => [
//       { label: 'Edit',  onClick: () => openEdit(row) },
//       { label: 'Delete', onClick: () => remove(row.id), destructive: true },
//     ]}
//   />
// ============================================================================
import { ReactNode } from "react";
import Loading from "./Loading";

export type Column<T> = {
  header: string;
  cell: (row: T) => ReactNode;
  width?: string;
};

export type Action<T> = {
  label: string;
  onClick: (row: T) => void;
  destructive?: boolean;
};

export default function DataTable<T extends { id: number }>({
  columns,
  rows,
  loading,
  actions,
  emptyMessage = "No records",
}: {
  columns: Column<T>[];
  rows: T[];
  loading?: boolean;
  actions?: (row: T) => Action<T>[];
  emptyMessage?: string;
}) {
  if (loading) return <Loading />;
  if (!rows.length)
    return <p className="p-6 text-center text-[var(--muted)]">{emptyMessage}</p>;

  return (
    <div className="overflow-x-auto rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-sm">
      <table className="w-full text-sm">
        <thead className="bg-[var(--background)] text-left">
          <tr>
            {columns.map((c) => (
              <th key={c.header} style={{ width: c.width }} className="px-4 py-3 font-medium text-[var(--muted)]">
                {c.header}
              </th>
            ))}
            {actions && <th className="px-4 py-3 text-right" />}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-[var(--border)] hover:bg-[var(--background)]/60">
              {columns.map((c) => (
                <td key={c.header} className="px-4 py-3">{c.cell(r)}</td>
              ))}
              {actions && (
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-2">
                    {actions(r).map((a) => (
                      <button
                        key={a.label}
                        onClick={() => a.onClick(r)}
                        className={
                          a.destructive
                            ? "text-red-600 hover:underline"
                            : "text-[var(--accent)] hover:underline"
                        }
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
