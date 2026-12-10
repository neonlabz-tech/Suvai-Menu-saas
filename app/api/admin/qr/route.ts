import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { connectDB } from "@/lib/db";
import { Restaurant, Table } from "@/lib/models";
import { requireAdmin } from "@/lib/auth";
import { menuBaseUrl, tableOrderUrl, useSubdomains } from "@/lib/util";
import { ensureTables } from "@/lib/tables";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/qr?table=5&format=svg|png
 * table omitted or 0 -> the shop's general menu QR (view only)
 * table N            -> that table's unique QR: <shop>.<domain>/t/<secret token>
 */
export async function GET(req: NextRequest) {
  const a = await requireAdmin();
  if (!a.ok) return a.res;
  await connectDB();
  const r = await Restaurant.findById(a.session.restaurantId).lean<{ slug: string; tableCount: number }>();
  if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const n = Math.floor(Number(req.nextUrl.searchParams.get("table") || 0));
  if (!(n >= 0 && n <= 200)) return NextResponse.json({ error: "Bad table" }, { status: 400 });
  const format = req.nextUrl.searchParams.get("format") === "png" ? "png" : "svg";

  let url = menuBaseUrl(r.slug) + (useSubdomains() ? "/" : "");
  if (n > 0) {
    await ensureTables(a.session.restaurantId, r.tableCount);
    const t = await Table.findOne({ restaurantId: a.session.restaurantId, number: n }).lean<{ token: string }>();
    if (!t) return NextResponse.json({ error: "Table not found" }, { status: 404 });
    url = tableOrderUrl(r.slug, t.token);
  }

  if (format === "png") {
    const buf = await QRCode.toBuffer(url, { width: 900, margin: 2, errorCorrectionLevel: "M" });
    return new NextResponse(new Uint8Array(buf), {
      headers: { "content-type": "image/png", "cache-control": "no-store", "content-disposition": `inline; filename="${r.slug}-${n || "menu"}.png"` },
    });
  }
  const svg = await QRCode.toString(url, { type: "svg", margin: 2, errorCorrectionLevel: "M" });
  return new NextResponse(svg, { headers: { "content-type": "image/svg+xml", "cache-control": "no-store" } });
}
