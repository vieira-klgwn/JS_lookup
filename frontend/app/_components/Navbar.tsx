"use client";
import useAuth from "../context/AuthContext";

/** Top navbar showing the logged-in user + a logout button. */
export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between bg-[var(--surface)] border-b border-[var(--border)] px-4 py-3">
      <h1 className="font-semibold">Welcome back{user ? `, ${user.email.split("@")[0]}` : ""}</h1>
      <div className="flex items-center gap-3 text-sm">
        {user && (
          <span className="rounded-full bg-[var(--accent)]/10 px-3 py-1 text-[var(--accent)] font-medium">
            {user.role}
          </span>
        )}
        <button
          onClick={logout}
          className="rounded-md border border-[var(--border)] px-3 py-1 hover:bg-[var(--background)]"
        >
          Logout
        </button>
      </div>
    </header>
  );
}
