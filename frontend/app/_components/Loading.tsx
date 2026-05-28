"use client";
// Small inline spinner used while data is loading.
export default function Loading({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-[var(--muted)]">
      <span className="inline-block w-4 h-4 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
      <span>{label}</span>
    </div>
  );
}
