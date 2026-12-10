import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Order } from "@/lib/models";
import { requireAdmin } from "@/lib/auth";
import { ACTIVE } from "@/lib/orders";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/orders
 *   ?view=active  orders still in progress, or served but not paid yet (default)
 *   ?view=today   everything since midnight
 * Also returns today's cash total.
 */
export async function GET(req: NextRequest) {
  const a = await requireAdmin();
  if (!a.ok) return a.res;
  await connectDB();
  const rid = a.session.restaurantId;
  const v = req.nextUrl.searchParams.get("view");
  const view = v === "today" ? "today" : v === "history" ? "history" : "active";
  const date = req.nextUrl.searchParams.get("date") || ""; // YYYY-MM-DD, used by history

  const lkToday = new Date(Date.now() + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
  const startOfDay = new Date(`${lkToday}T00:00:00+05:30`);

  // History: finished orders (paid, rejected or cancelled), newest first, optionally for one day (Sri Lanka time)
  let histRange: Record<string, Date> | null = null;
  if (view === "history" && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const from = new Date(`${date}T00:00:00+05:30`);
    if (!isNaN(+from)) histRange = { $gte: from, $lt: new Date(+from + 86400000) };
  }
  const filter: any =
    view === "history"
      ? {
          restaurantId: rid,
          $or: [{ status: { $in: ["rejected", "cancelled"] } }, { status: "served", paymentStatus: "paid_cash" }],
          ...(histRange ? { createdAt: histRange } : {}),
        }
      : view === "today"
      ? { restaurantId: rid, createdAt: { $gte: startOfDay } }
      : {
          restaurantId: rid,
          $or: [{ status: { $in: ACTIVE } }, { status: "served", paymentStatus: "unpaid" }],
        };
  const orders = await Order.find(filter).sort({ createdAt: view === "active" ? 1 : -1 }).limit(200).lean<any[]>();

  const paid = await Order.aggregate([
    { $match: { restaurantId: new (await import("mongoose")).default.Types.ObjectId(rid), paymentStatus: "paid_cash", paidAt: { $gte: startOfDay } } },
    { $group: { _id: null, total: { $sum: "$total" }, n: { $sum: 1 } } },
  ]);

  return NextResponse.json({
    orders: orders.map((o) => ({
      id: String(o._id),
      tableNumber: o.tableNumber,
      items: o.items,
      total: o.total,
      customerName: o.customerName,
      note: o.note,
      status: o.status,
      rejectReason: o.rejectReason,
      paymentStatus: o.paymentStatus,
      createdAt: o.createdAt,
    })),
    historyTotal: view === "history" ? orders.filter((o) => o.paymentStatus === "paid_cash").reduce((s, o) => s + o.total, 0) : 0,
    cashToday: { total: paid[0]?.total || 0, count: paid[0]?.n || 0 },
  });
}
