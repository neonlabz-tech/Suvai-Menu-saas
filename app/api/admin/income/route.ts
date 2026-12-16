import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Order } from "@/lib/models";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const SUCCESS_STATUSES = ["confirmed", "preparing", "ready", "served"] as const;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const LK_OFFSET_MS = 5.5 * 3600 * 1000;

function parseLkDateStart(dateStr: string): Date | null {
  if (!DATE_RE.test(dateStr)) return null;
  const d = new Date(`${dateStr}T00:00:00+05:30`);
  return isNaN(+d) ? null : d;
}

const toLkYmd = (ms: number) => new Date(ms + LK_OFFSET_MS).toISOString().slice(0, 10);

function fillDailySeries(
  rows: { _id: string; total: number; count: number }[],
  range: string,
  lkToday: string,
  startOf7Days: Date,
  startOf30Days: Date,
  fromStr: string,
  toStr: string
) {
  if (rows.length === 0) return [];
  const byDate = new Map(rows.map((r) => [r._id, { total: r.total, count: r.count }]));
  const sortedDates = [...byDate.keys()].sort();
  const earliest = sortedDates[0];
  const latest = sortedDates[sortedDates.length - 1];

  let startYmd = earliest;
  let endYmd = lkToday >= latest ? lkToday : latest;

  if (range === "today") {
    startYmd = lkToday;
    endYmd = lkToday;
  } else if (range === "7d") {
    startYmd = toLkYmd(+startOf7Days);
    endYmd = lkToday;
  } else if (range === "30d") {
    startYmd = toLkYmd(+startOf30Days);
    endYmd = lkToday;
  } else if (range === "month") {
    startYmd = `${lkToday.slice(0, 7)}-01`;
    endYmd = lkToday;
  } else if (range === "custom") {
    if (parseLkDateStart(fromStr)) startYmd = fromStr;
    if (parseLkDateStart(toStr)) endYmd = toStr;
  }

  let startMs = Date.parse(`${startYmd}T00:00:00Z`);
  const endMs = Date.parse(`${endYmd}T00:00:00Z`);
  if (isNaN(startMs) || isNaN(endMs) || startMs > endMs) {
    return sortedDates.map((date) => ({ date, ...(byDate.get(date) || { total: 0, count: 0 }) }));
  }
  const minAllowedStartMs = endMs - 89 * 86400000;
  if (startMs < minAllowedStartMs) startMs = minAllowedStartMs;

  const out: { date: string; total: number; count: number }[] = [];
  for (let ms = startMs; ms <= endMs; ms += 86400000) {
    const date = new Date(ms).toISOString().slice(0, 10);
    const hit = byDate.get(date);
    out.push({ date, total: hit?.total || 0, count: hit?.count || 0 });
  }
  return out;
}

/**
 * GET /api/admin/income
 * Returns past income totals, daily breakdown, and paid successful orders for the signed-in restaurant.
 */
export async function GET(req: NextRequest) {
  const a = await requireAdmin();
  if (!a.ok) return a.res;
  await connectDB();

  const rid = new mongoose.Types.ObjectId(a.session.restaurantId);
  const sp = req.nextUrl.searchParams;
  const rangeParam = sp.get("range") || "all";
  const range = ["today", "7d", "30d", "month", "custom", "all"].includes(rangeParam) ? rangeParam : "all";
  const fromStr = sp.get("from") || "";
  const toStr = sp.get("to") || "";

  const lkToday = new Date(Date.now() + LK_OFFSET_MS).toISOString().slice(0, 10);
  const startOfDay = new Date(`${lkToday}T00:00:00+05:30`);
  const startOf7Days = new Date(+startOfDay - 6 * 86400000);
  const startOf30Days = new Date(+startOfDay - 29 * 86400000);
  const startOfMonth = new Date(`${lkToday.slice(0, 7)}-01T00:00:00+05:30`);

  const effectiveExpr = { $ifNull: ["$paidAt", "$createdAt"] };
  const baseMatch = {
    restaurantId: rid,
    paymentStatus: "paid_cash",
    status: { $in: [...SUCCESS_STATUSES] },
  };

  let dateFilter: Record<string, Date> | null = null;
  if (range === "today") dateFilter = { $gte: startOfDay };
  else if (range === "7d") dateFilter = { $gte: startOf7Days };
  else if (range === "30d") dateFilter = { $gte: startOf30Days };
  else if (range === "month") dateFilter = { $gte: startOfMonth };
  else if (range === "custom") {
    const f = parseLkDateStart(fromStr);
    const t = parseLkDateStart(toStr);
    if (f || t) {
      dateFilter = {};
      if (f) dateFilter.$gte = f;
      if (t) dateFilter.$lt = new Date(+t + 86400000);
    }
  }

  const [summaryRows, detailRows] = await Promise.all([
    Order.aggregate([
      { $match: baseMatch },
      { $addFields: { effectiveAt: effectiveExpr } },
      {
        $facet: {
          today: [
            { $match: { effectiveAt: { $gte: startOfDay } } },
            { $group: { _id: null, total: { $sum: "$total" }, count: { $sum: 1 } } },
          ],
          last7Days: [
            { $match: { effectiveAt: { $gte: startOf7Days } } },
            { $group: { _id: null, total: { $sum: "$total" }, count: { $sum: 1 } } },
          ],
          thisMonth: [
            { $match: { effectiveAt: { $gte: startOfMonth } } },
            { $group: { _id: null, total: { $sum: "$total" }, count: { $sum: 1 } } },
          ],
          allTime: [{ $group: { _id: null, total: { $sum: "$total" }, count: { $sum: 1 } } }],
        },
      },
    ]),
    Order.aggregate([
      { $match: baseMatch },
      { $addFields: { effectiveAt: effectiveExpr } },
      ...(dateFilter ? [{ $match: { effectiveAt: dateFilter } }] : []),
      {
        $facet: {
          totals: [{ $group: { _id: null, total: { $sum: "$total" }, count: { $sum: 1 } } }],
          daily: [
            {
              $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$effectiveAt", timezone: "+05:30" } },
                total: { $sum: "$total" },
                count: { $sum: 1 },
              },
            },
            { $sort: { _id: -1 } },
            { $limit: 90 },
          ],
          items: [
            { $unwind: "$items" },
            {
              $group: {
                _id: {
                  $ifNull: [
                    "$items.itemId",
                    { $ifNull: ["$items.name.en", { $ifNull: ["$items.name.ta", "$items.name.si"] }] },
                  ],
                },
                name: { $first: "$items.name" },
                qty: { $sum: { $ifNull: ["$items.qty", 0] } },
                revenue: {
                  $sum: {
                    $multiply: [{ $ifNull: ["$items.price", 0] }, { $ifNull: ["$items.qty", 0] }],
                  },
                },
              },
            },
            { $sort: { revenue: -1, qty: -1 } },
            { $limit: 25 },
          ],
        },
      },
    ]),
  ]);

  const s = summaryRows[0] || {};
  const pickStat = (arr?: { total: number; count: number }[]) => ({
    total: arr?.[0]?.total || 0,
    count: arr?.[0]?.count || 0,
  });

  const d = detailRows[0] || {};
  const filteredTotal = d.totals?.[0]?.total || 0;
  const filteredCount = d.totals?.[0]?.count || 0;

  return NextResponse.json({
    today: lkToday,
    summary: {
      today: pickStat(s.today),
      last7Days: pickStat(s.last7Days),
      thisMonth: pickStat(s.thisMonth),
      allTime: pickStat(s.allTime),
    },
    filtered: {
      total: filteredTotal,
      count: filteredCount,
      avgOrder: filteredCount > 0 ? Math.round(filteredTotal / filteredCount) : 0,
    },
    daily: fillDailySeries(d.daily || [], range, lkToday, startOf7Days, startOf30Days, fromStr, toStr),
    items: (d.items || []).map((row: any, idx: number) => ({
      id: row._id ? String(row._id) : `item-${idx}`,
      name: row.name || { ta: "", en: "", si: "" },
      qty: row.qty || 0,
      revenue: row.revenue || 0,
    })),
  });
}
