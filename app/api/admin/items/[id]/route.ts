import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Item, Category } from "@/lib/models";
import { requireAdmin } from "@/lib/auth";
import { cleanI18n } from "@/lib/util";

type Ctx = { params: { id: string } };

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const a = await requireAdmin();
  if (!a.ok) return a.res;
  if (!mongoose.isValidObjectId(params.id)) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  const b = await req.json().catch(() => ({}));
  const set: Record<string, unknown> = {};

  if (b.name !== undefined) {
    const name = cleanI18n(b.name, 100);
    if (!name.ta && !name.en && !name.si) return NextResponse.json({ error: "Enter the item name in at least one language" }, { status: 400 });
    set.name = name;
  }
  if (b.description !== undefined) set.description = cleanI18n(b.description, 300);
  if (b.price !== undefined) {
    const price = Number(b.price);
    if (!isFinite(price) || price < 0 || price > 10_000_000) return NextResponse.json({ error: "Enter a valid price" }, { status: 400 });
    set.price = price;
  }
  if (typeof b.imageUrl === "string") set.imageUrl = b.imageUrl.slice(0, 400);
  if (typeof b.available === "boolean") set.available = b.available;
  if (typeof b.hidden === "boolean") set.hidden = b.hidden;
  if (typeof b.order === "number") set.order = b.order;

  await connectDB();
  if (b.categoryId !== undefined) {
    if (!mongoose.isValidObjectId(b.categoryId) || !(await Category.exists({ _id: b.categoryId, restaurantId: a.session.restaurantId })))
      return NextResponse.json({ error: "Category not found" }, { status: 400 });
    set.categoryId = b.categoryId;
  }
  const item = await Item.findOneAndUpdate({ _id: params.id, restaurantId: a.session.restaurantId }, { $set: set }, { new: true });
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ item });
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const a = await requireAdmin();
  if (!a.ok) return a.res;
  if (!mongoose.isValidObjectId(params.id)) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  await connectDB();
  const r = await Item.deleteOne({ _id: params.id, restaurantId: a.session.restaurantId });
  if (!r.deletedCount) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
