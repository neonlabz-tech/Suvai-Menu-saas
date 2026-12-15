import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Category, Item } from "@/lib/models";
import { requireAdmin } from "@/lib/auth";
import { hasDuplicateCategoryName } from "@/lib/i18n";
import { cleanI18n } from "@/lib/util";

type Ctx = { params: { id: string } };

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const a = await requireAdmin();
  if (!a.ok) return a.res;
  if (!mongoose.isValidObjectId(params.id)) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  const b = await req.json().catch(() => ({}));
  const set: Record<string, unknown> = {};
  let nextName: ReturnType<typeof cleanI18n> | undefined;
  if (b.name !== undefined) {
    nextName = cleanI18n(b.name, 60);
    if (!nextName.ta && !nextName.en && !nextName.si) return NextResponse.json({ error: "Enter a category name in at least one language" }, { status: 400 });
    set.name = nextName;
  }
  if (typeof b.imageUrl === "string") set.imageUrl = b.imageUrl.slice(0, 400);
  if (typeof b.order === "number") set.order = b.order;
  await connectDB();
  if (nextName) {
    const existing = await Category.find({ restaurantId: a.session.restaurantId }).select("_id name").lean();
    if (hasDuplicateCategoryName(existing as any[], nextName, params.id)) {
      return NextResponse.json({ error: "This category already exists" }, { status: 409 });
    }
  }
  // restaurantId in the filter = tenant isolation
  const c = await Category.findOneAndUpdate({ _id: params.id, restaurantId: a.session.restaurantId }, { $set: set }, { new: true });
  if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ category: c });
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const a = await requireAdmin();
  if (!a.ok) return a.res;
  if (!mongoose.isValidObjectId(params.id)) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  await connectDB();
  const c = await Category.findOneAndDelete({ _id: params.id, restaurantId: a.session.restaurantId });
  if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await Item.deleteMany({ categoryId: params.id, restaurantId: a.session.restaurantId });
  return NextResponse.json({ ok: true });
}
