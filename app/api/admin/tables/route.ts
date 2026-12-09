import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Restaurant } from "@/lib/models";
import { requireAdmin } from "@/lib/auth";
import { ensureTables } from "@/lib/tables";
import { menuBaseUrl } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function GET() {
  const a = await requireAdmin();
  if (!a.ok) return a.res;
  await connectDB();
  const r = await Restaurant.findById(a.session.restaurantId).lean<{ slug: string; tableCount: number }>();
  if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const tables = await ensureTables(a.session.restaurantId, r.tableCount);
  return NextResponse.json({
    tables: tables.map((t) => ({ id: String(t._id), number: t.number, url: `${menuBaseUrl(r.slug)}/t/${t.token}` })),
  });
}
