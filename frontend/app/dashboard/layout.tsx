"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import useAuth from "../context/AuthContext";
import Sidebar from "../_components/Sidebar";
import Navbar from "../_components/Navbar";
import Loading from "../_components/Loading";

// ============================================================================
// DASHBOARD LAYOUT — wraps every /dashboard/* page.
// ============================================================================
// Responsibilities:
//   * Show Sidebar + Navbar
//   * Redirect to /login if not authenticated (client-side guard)
// ============================================================================
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) return <Loading label="Loading session..." />;

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <Navbar />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
