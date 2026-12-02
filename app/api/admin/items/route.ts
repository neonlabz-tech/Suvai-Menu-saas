import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Item, Category } from "@/lib/models";
import { requireAdmin } from "@/lib/auth";
import { cleanI18n } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function GET() {
  const a = await requireAdmin();
  if (!a.ok) return a.res;
  await connectDB();
  const items = await Item.find({ restaurantId: a.session.restaurantId }).sort({ order: 1, createdAt: 1 }).lean();
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const a = await requireAdmin();
  if (!a.ok) return a.res;
  const b = await req.json().catch(() => ({}));
  const name = cleanI18n(b.name, 100);
  if (!name.ta && !name.en && !name.si) return NextResponse.json({ error: "Enter the item name in at least one language" }, { status: 400 });
  const price = Number(b.price);
  if (!isFinite(price) || price < 0 || price > 10_000_000) return NextResponse.json({ error: "Enter a valid price" }, { status: 400 });
  if (!mongoose.isValidObjectId(b.categoryId)) return NextResponse.json({ error: "Choose a category" }, { status: 400 });

  await connectDB();
  // The category must belong to this restaurant
  const cat = await Category.exists({ _id: b.categoryId, restaurantId: a.session.restaurantId });
  if (!cat) return NextResponse.json({ error: "Category not found" }, { status: 400 });

  const last = await Item.findOne({ restaurantId: a.session.restaurantId, categoryId: b.categoryId }).sort({ order: -1 }).lean<{ order: number }>();
  const item = await Item.create({
    restaurantId: a.session.restaurantId,
    categoryId: b.categoryId,
    name,
    description: cleanI18n(b.description, 300),
    price,
    imageUrl: typeof b.imageUrl === "string" ? b.imageUrl.slice(0, 400) : "",
    available: b.available !== false,
    hidden: b.hidden === true,
    order: (last?.order ?? -1) + 1,
  });
  return NextResponse.json({ item }, { status: 201 });
}
