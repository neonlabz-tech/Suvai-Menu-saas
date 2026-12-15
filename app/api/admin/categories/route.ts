import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Category } from "@/lib/models";
import { requireAdmin } from "@/lib/auth";
import { hasDuplicateCategoryName } from "@/lib/i18n";
import { cleanI18n } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function GET() {
  const a = await requireAdmin();
  if (!a.ok) return a.res;
  await connectDB();
  const categories = await Category.find({ restaurantId: a.session.restaurantId }).sort({ order: 1, createdAt: 1 }).lean();
  return NextResponse.json({ categories });
}

export async function POST(req: NextRequest) {
  const a = await requireAdmin();
  if (!a.ok) return a.res;
  const b = await req.json().catch(() => ({}));
  const name = cleanI18n(b.name, 60);
  if (!name.ta && !name.en && !name.si) return NextResponse.json({ error: "Enter a category name in at least one language" }, { status: 400 });
  await connectDB();
  const existing = await Category.find({ restaurantId: a.session.restaurantId }).select("_id name order").lean();
  if (hasDuplicateCategoryName(existing as any[], name)) {
    return NextResponse.json({ error: "This category already exists" }, { status: 409 });
  }
  const maxOrder = existing.reduce((m, c: any) => (typeof c.order === "number" && c.order > m ? c.order : m), -1);
  const imageUrl = typeof b.imageUrl === "string" ? b.imageUrl.slice(0, 400) : "";
  const c = await Category.create({ restaurantId: a.session.restaurantId, name, imageUrl, order: maxOrder + 1 });
  return NextResponse.json({ category: c }, { status: 201 });
}
