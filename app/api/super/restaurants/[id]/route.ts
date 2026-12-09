import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Restaurant, User, Item, Category } from "@/lib/models";
import { requireSuper, hashPassword } from "@/lib/auth";

type Ctx = { params: { id: string } };
const okId = (id: string) => mongoose.isValidObjectId(id);

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const a = await requireSuper();
  if (!a.ok) return a.res;
  if (!okId(params.id)) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  const b = await req.json().catch(() => ({}));
  const set: Record<string, unknown> = {};

  if (["trial", "active", "suspended"].includes(b.status)) set.status = b.status;
  if (["starter", "growth", "pro"].includes(b.plan)) set.plan = b.plan;
  if (typeof b.orderingEnabled === "boolean") set.orderingEnabled = b.orderingEnabled;
  if (typeof b.name === "string" && b.name.trim()) set.name = b.name.trim().slice(0, 80);
  if (typeof b.phone === "string") set.phone = b.phone.slice(0, 30);
  if (typeof b.city === "string") set.city = b.city.trim().slice(0, 60);
  if (typeof b.address === "string") set.address = b.address.trim().slice(0, 160);
  if (typeof b.paidUntil === "string" && b.paidUntil) {
    const d = new Date(b.paidUntil);
    if (!isNaN(+d)) set.paidUntil = d;
  }
  if (typeof b.extendTrialDays === "number" && b.extendTrialDays > 0 && b.extendTrialDays <= 90) {
    await connectDB();
    const r = await Restaurant.findById(params.id).lean<{ trialEndsAt?: Date }>();
    const base = r?.trialEndsAt && +r.trialEndsAt > Date.now() ? +r.trialEndsAt : Date.now();
    set.trialEndsAt = new Date(base + b.extendTrialDays * 86400000);
  }

  await connectDB();
  const r = await Restaurant.findByIdAndUpdate(params.id, { $set: set }, { new: true });
  if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (typeof b.adminEmail === "string" && b.adminEmail.trim()) {
    const email = b.adminEmail.toLowerCase().trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: "Enter a valid email" }, { status: 400 });
    const clash = await User.findOne({ email, $nor: [{ role: "admin", restaurantId: r._id }] }).lean();
    if (clash) return NextResponse.json({ error: "That email is already used by another account" }, { status: 400 });
    await User.updateOne({ role: "admin", restaurantId: r._id }, { $set: { email } });
  }
  if (typeof b.resetPassword === "string" && b.resetPassword) {
    if (b.resetPassword.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
    await User.updateOne({ role: "admin", restaurantId: r._id }, { $set: { passwordHash: await hashPassword(b.resetPassword) } });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const a = await requireSuper();
  if (!a.ok) return a.res;
  if (!okId(params.id)) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  await connectDB();
  await Promise.all([
    Item.deleteMany({ restaurantId: params.id }),
    Category.deleteMany({ restaurantId: params.id }),
    User.deleteMany({ restaurantId: params.id }),
    Restaurant.deleteOne({ _id: params.id }),
  ]);
  return NextResponse.json({ ok: true });
}
