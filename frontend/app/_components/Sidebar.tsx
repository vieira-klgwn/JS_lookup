"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import useAuth from "../context/AuthContext";

/** Dashboard sidebar. Pages listed below are auto-hidden for non-admins
 *  when `adminOnly: true`. To add another menu just add another object. */
const items = [
  { href: "/dashboard", label: "Dashboard", icon: "🏠" },
  { href: "/dashboard/products", label: "Products", icon: "📦" },
  { href: "/dashboard/posts", label: "Posts", icon: "📝" },
  { href: "/dashboard/categories", label: "Categories", icon: "🏷️" },
  { href: "/dashboard/reports", label: "Reports", icon: "📊" },
  { href: "/dashboard/users", label: "Users", icon: "👥", adminOnly: true },
  { href: "/dashboard/profile", label: "Profile", icon: "⚙️" },
];

export default function Sidebar() {
  const path = usePathname();
  const { user } = useAuth();

  return (
    <aside className="hidden md:flex w-60 shrink-0 flex-col bg-[var(--surface)] border-r border-[var(--border)] min-h-screen">
      <div className="px-4 py-5 border-b border-[var(--border)]">
        <p className="font-bold text-lg">Exam Template</p>
        <p className="text-xs text-[var(--muted)]">RESTful Services</p>
      </div>
      <nav className="flex-1 px-2 py-4 space-y-1 text-sm">
        {items
          .filter((i) => !i.adminOnly || user?.role === "ADMIN")
          .map((i) => {
            const active = path === i.href || (i.href !== "/dashboard" && path?.startsWith(i.href));
            return (
              <Link
                key={i.href}
                href={i.href}
                className={
                  "flex items-center gap-3 rounded-lg px-3 py-2 transition " +
                  (active
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--muted)] hover:bg-[var(--background)] hover:text-[var(--foreground)]")
                }
              >
                <span>{i.icon}</span>
                <span>{i.label}</span>
              </Link>
            );
          })}
      </nav>
    </aside>
  );
}
