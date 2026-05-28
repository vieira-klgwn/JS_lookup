"use client";
import { useEffect, useState } from "react";
import { api, apiErrorMessage } from "../_lib/api";
import StatCard from "../_components/StatCard";
import Loading from "../_components/Loading";

type Stats = {
  users: number;
  products: number;
  posts: number;
  categories: number;
  totalAmount: number;
  newUsers: number;
  newPosts: number;
};

export default function DashboardHome() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get("/reports/dashboard")
      .then((res) => setStats(res.data))
      .catch((e) => setError(apiErrorMessage(e)));
  }, []);

  if (error) return <p className="text-red-600">{error}</p>;
  if (!stats) return <Loading />;

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Overview</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Users" value={stats.users} icon="👥" hint={`${stats.newUsers} new in 7d`} />
        <StatCard title="Products" value={stats.products} icon="📦" />
        <StatCard title="Posts" value={stats.posts} icon="📝" hint={`${stats.newPosts} new in 7d`} />
        <StatCard title="Categories" value={stats.categories} icon="🏷️" />
        <StatCard title="Total amount" value={stats.totalAmount} icon="💰" hint="sum of post amounts" />
      </div>

      <div className="mt-8 rounded-xl bg-[var(--surface)] border border-[var(--border)] p-6">
        <h3 className="font-semibold mb-2">Quick links</h3>
        <ul className="text-sm space-y-1 text-[var(--accent)]">
          <li><a href="/dashboard/products">→ Manage products</a></li>
          <li><a href="/dashboard/posts">→ Manage posts</a></li>
          <li><a href="/dashboard/reports">→ Generate reports</a></li>
        </ul>
      </div>
    </div>
  );
}
