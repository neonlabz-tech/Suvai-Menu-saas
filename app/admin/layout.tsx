import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Restaurant } from "@/lib/models";
import AppShell from "@/components/AppShell";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSession();
  if (!s || !s.restaurantId) return {};
  await connectDB();
  const r = await Restaurant.findById(s.restaurantId).lean<{ name: string; logoUrl?: string }>();
  if (!r) return {};
  return { title: `${r.name} · Dashboard`, ...(r.logoUrl ? { icons: { icon: r.logoUrl, shortcut: r.logoUrl, apple: r.logoUrl } } : {}) };
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.role !== "admin" || !s.restaurantId) redirect("/super");
  await connectDB();
  const r = await Restaurant.findById(s.restaurantId).lean<{ name: string; logoUrl?: string; status: string; trialEndsAt?: Date; orderingEnabled?: boolean }>();
  if (!r || r.status === "suspended") redirect("/login");

  const daysLeft = r.status === "trial" && r.trialEndsAt ? Math.ceil((+r.trialEndsAt - Date.now()) / 86400000) : null;

  const nav = [
    { href: "/admin", label: "Menu", icon: "menu" },
    ...(r.orderingEnabled ? [{ href: "/admin/orders", label: "Orders", icon: "orders" }] : []),
    { href: "/admin/finance", label: "Finance", icon: "finance" },
    { href: "/admin/qr", label: "QR codes", icon: "qr" },
    { href: "/admin/settings", label: "Settings", icon: "settings" },
  ];
  const badge = daysLeft !== null
    ? <span className="badge trial">{daysLeft > 0 ? `Free trial: ${daysLeft} days left` : "Trial ended - contact Suvai Menu"}</span>
    : <span className="badge active"><span className="live-dot" /> Live</span>;

  return (
    <AppShell nav={nav} who={r.name} role="Admin" title={r.name} subtitle="Menu dashboard" badge={badge} brand={{ name: r.name, logoUrl: r.logoUrl }} alerts={!!r.orderingEnabled}>
      {children}
    </AppShell>
  );
}
