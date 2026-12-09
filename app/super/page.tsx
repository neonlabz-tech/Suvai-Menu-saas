import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import AppShell from "@/components/AppShell";
import SuperClient from "./SuperClient";

export const dynamic = "force-dynamic";

export default async function SuperPage() {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.role !== "superadmin") redirect("/admin");
  return (
    <AppShell
      nav={[{ href: "/super", label: "Restaurants", icon: "shops" }]}
      who={s.email} role="Super admin" title="NeonLabz control room" subtitle="All restaurants on Suvai Menu"
      badge={<span className="badge active">Super admin</span>}
    >
      <SuperClient />
    </AppShell>
  );
}
