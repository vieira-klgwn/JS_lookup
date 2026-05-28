"use client";
import { ReactNode } from "react";

/** Statistic card for the dashboard. Just an icon (emoji), title and number. */
export default function StatCard({
  title,
  value,
  icon,
  hint,
}: {
  title: string;
  value: ReactNode;
  icon?: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl bg-[var(--surface)] p-4 shadow-sm border border-[var(--border)]">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-[var(--muted)]">{title}</p>
          <p className="mt-1 text-2xl font-bold">{value}</p>
          {hint && <p className="mt-1 text-xs text-[var(--muted)]">{hint}</p>}
        </div>
        {icon && (
          <span className="text-2xl bg-[var(--accent)]/10 text-[var(--accent)] rounded-lg w-10 h-10 flex items-center justify-center">
            {icon}
          </span>
        )}
      </div>
    </div>
  );
}
