import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Order } from "@/lib/models";
import { requireAdmin } from "@/lib/auth";
import { ACTIVE, TRANSITIONS } from "@/lib/orders";

/** Staff actions: confirm, reject, preparing, ready, served, cancel, cash_paid, confirm_item, delete_item */
export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const a = await requireAdmin();
    if (!a.ok) return a.res;
    if (!mongoose.isValidObjectId(params.id)) return NextResponse.json({ error: "Bad id" }, { status: 400 });
    const b = await req.json().catch(() => ({}));
    const action = String(b.action || "");

    await connectDB();
    const filter = { _id: params.id, restaurantId: a.session.restaurantId }; // tenant isolation
    const order = await Order.findOne(filter);
    if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (action === "cash_paid") {
      if (["rejected", "cancelled"].includes(order.status)) {
        return NextResponse.json({ error: "This order was not accepted, so there is nothing to pay" }, { status: 409 });
      }
      if (order.status === "pending") {
        return NextResponse.json({ error: "Confirm the order first" }, { status: 409 });
      }
      if (order.paymentStatus === "paid_cash") return NextResponse.json({ ok: true });
      order.paymentStatus = "paid_cash";
      order.paidAt = new Date();
      await order.save();
      return NextResponse.json({ ok: true });
    }

    if (action === "confirm_item") {
      if (order.status !== "pending") {
        return NextResponse.json({ error: "Order is already confirmed or closed" }, { status: 409 });
      }
      const idx = Number(b.itemIndex);
      if (!Number.isInteger(idx) || idx < 0 || idx >= order.items.length) {
        return NextResponse.json({ error: "Invalid item index" }, { status: 400 });
      }
      order.items[idx].status = "confirmed";
      const allConfirmed = order.items.every((it: any) => it.status === "confirmed");
      if (allConfirmed) {
        order.status = "confirmed";
        order.confirmedAt = new Date();
      }
      order.markModified("items");
      await order.save();
      return NextResponse.json({ ok: true });
    }

    if (action === "delete_item") {
      if (!ACTIVE.includes(order.status) || order.paymentStatus === "paid_cash") {
        return NextResponse.json({ error: "Only unpaid active items can be removed" }, { status: 409 });
      }
      const idx = Number(b.itemIndex);
      if (!Number.isInteger(idx) || idx < 0 || idx >= order.items.length) {
        return NextResponse.json({ error: "Invalid item index" }, { status: 400 });
      }
      order.items.splice(idx, 1);
      order.total = order.items.reduce(
        (sum: number, it: any) => sum + Number(it.price || 0) * Number(it.qty || 0),
        0
      );
      if (order.items.length === 0) {
        if (order.status === "pending") {
          order.status = "rejected";
          order.rejectReason = "Item removed by staff";
        } else {
          order.status = "cancelled";
        }
      } else if (order.status === "pending" && order.items.every((it: any) => it.status === "confirmed")) {
        order.status = "confirmed";
        order.confirmedAt = new Date();
      }
      order.markModified("items");
      await order.save();
      return NextResponse.json({ ok: true });
    }

    const t = TRANSITIONS[action];
    if (!t) return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    if (action === "cancel" && order.paymentStatus === "paid_cash") {
      return NextResponse.json({ error: "Paid orders cannot be cancelled" }, { status: 409 });
    }
    // Conditional update so two staff phones cannot both move the same order
    const set: Record<string, unknown> = { status: t.to };
    if (action === "confirm") {
      set.confirmedAt = new Date();
      set["items.$[].status"] = "confirmed";
    }
    if (action === "served") set.servedAt = new Date();
    if (action === "reject") set.rejectReason = String(b.reason || "").trim().slice(0, 120);
    const r = await Order.updateOne({ ...filter, status: { $in: t.from } }, { $set: set });
    if (!r.modifiedCount) return NextResponse.json({ error: "Order already changed. Refreshing." }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("[orders PATCH]", err);
    return NextResponse.json({ error: err?.message || "Database error while updating order" }, { status: 500 });
  }
}
