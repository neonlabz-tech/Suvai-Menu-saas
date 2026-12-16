import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Restaurant, Table, Item, Order } from "@/lib/models";
import { rateLimited, ACTIVE } from "@/lib/orders";

/**
 * Customer places an order. The table and restaurant come ONLY from the secret table token in the QR code.
 * Prices come from the database, never from the browser.
 */
export async function POST(req: NextRequest) {
  try {
    const b = await req.json().catch(() => ({}));
    const token = String(b.token || "");
    if (!/^[A-Za-z0-9_-]{10,40}$/.test(token)) return NextResponse.json({ error: "Invalid table code" }, { status: 400 });

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
    if (rateLimited(`ip:${ip}`, 60, 10 * 60 * 1000) || rateLimited(`tbl:${token}`, 20, 10 * 60 * 1000))
      return NextResponse.json({ error: "Too many orders. Please call the staff." }, { status: 429 });

    await connectDB();
    const table = await Table.findOne({ token }).lean<any>();
    if (!table) return NextResponse.json({ error: "This table code is not valid any more. Please ask the staff." }, { status: 404 });
    const r = await Restaurant.findById(table.restaurantId).lean<any>();
    if (!r || r.status === "suspended") return NextResponse.json({ error: "Ordering is not available" }, { status: 403 });
    if (!r.orderingEnabled) return NextResponse.json({ error: "Ordering is not enabled for this restaurant" }, { status: 403 });

    const lines: { id: string; qty: number }[] = Array.isArray(b.items) ? b.items : [];
    if (!lines.length || lines.length > 30) return NextResponse.json({ error: "Add 1 to 30 different items" }, { status: 400 });
    const qtyById = new Map<string, number>();
    for (const l of lines) {
      const qty = Math.floor(Number(l.qty));
      if (!mongoose.isValidObjectId(l.id) || !(qty >= 1 && qty <= 20)) return NextResponse.json({ error: "Bad item or quantity" }, { status: 400 });
      qtyById.set(String(l.id), (qtyById.get(String(l.id)) || 0) + qty);
    }

    // Too many open orders from one table = likely abuse
    const open = await Order.countDocuments({ restaurantId: r._id, tableId: table._id, status: { $in: ACTIVE } });
    if (open >= 5) return NextResponse.json({ error: "This table already has several open orders. Please call the staff." }, { status: 429 });

    const items = await Item.find({ _id: { $in: [...qtyById.keys()] }, restaurantId: r._id, hidden: { $ne: true } }).lean<any[]>();
    if (items.length !== qtyById.size) return NextResponse.json({ error: "Some items are no longer on the menu. Please refresh." }, { status: 409 });
    const soldOut = items.find((i) => i.available === false);
    if (soldOut) return NextResponse.json({ error: `"${soldOut.name?.en || soldOut.name?.ta || "An item"}" is sold out` }, { status: 409 });

    const orderItems = items.map((i) => ({
      itemId: i._id,
      name: { ta: i.name?.ta || "", en: i.name?.en || "", si: i.name?.si || "" },
      price: i.price,
      qty: qtyById.get(String(i._id))!,
    }));
    const total = orderItems.reduce((s, i) => s + i.price * i.qty, 0);

    const order = await Order.create({
      restaurantId: r._id,
      tableId: table._id,
      tableNumber: table.number,
      publicId: crypto.randomBytes(12).toString("base64url"),
      items: orderItems,
      total,
      customerName: String(b.name || "").trim().slice(0, 40),
      note: String(b.note || "").trim().slice(0, 200),
    });
    return NextResponse.json({ orderId: order.publicId }, { status: 201 });
  } catch (err: any) {
    console.error("[public orders POST]", err);
    return NextResponse.json({ error: err?.message || "Could not place the order" }, { status: 500 });
  }
}
