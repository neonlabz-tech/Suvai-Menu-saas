import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Order, Restaurant } from "@/lib/models";

export const dynamic = "force-dynamic";

/** Customer follows their order with the long random id they got when ordering. No login. */
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(params.id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await connectDB();
  const o = await Order.findOne({ publicId: params.id }).lean<any>();
  if (!o) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const r = await Restaurant.findById(o.restaurantId).lean<any>();
  return NextResponse.json({
    order: {
      status: o.status,
      rejectReason: o.rejectReason,
      paymentStatus: o.paymentStatus,
      tableNumber: o.tableNumber,
      total: o.total,
      items: o.items.map((i: any) => ({
        name: i.name,
        price: i.price,
        qty: i.qty,
        status: o.status === "pending" ? (i.status === "confirmed" ? "confirmed" : "pending") : o.status,
      })),
      createdAt: o.createdAt,
      publicId: o.publicId,
    },
    restaurant: r
      ? { name: r.name, slug: r.slug, brandColor: r.brandColor, brandColor2: r.brandColor2 || "", logoUrl: r.logoUrl || "", defaultLang: r.defaultLang, languages: r.languages, phone: r.phone || "", prepMinutes: r.prepMinutes || 10, kitchenVideoUrl: r.kitchenVideoUrl || "" }
      : null,
  });
}

/** Customer cancels their own order - only allowed while still pending (before staff confirms). */
export async function PATCH(_req: Request, { params }: { params: { id: string } }) {
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(params.id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await connectDB();
  const r = await Order.updateOne({ publicId: params.id, status: "pending" }, { $set: { status: "cancelled" } });
  if (r.modifiedCount) return NextResponse.json({ ok: true });
  const existing = await Order.findOne({ publicId: params.id }).select("status").lean<{ status: string }>();
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (existing.status === "cancelled") return NextResponse.json({ ok: true });
  return NextResponse.json({ error: "Order was already confirmed and cannot be cancelled" }, { status: 409 });
}
