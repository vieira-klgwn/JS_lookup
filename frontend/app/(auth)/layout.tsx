"use client";
import { ReactNode } from "react";

// Wraps the auth pages with the same nice centered card.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-indigo-50 to-white">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl border border-[var(--border)]">
        {children}
      </div>
    </div>
  );
}
