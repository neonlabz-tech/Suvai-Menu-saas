import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Category, Item } from "@/lib/models";
import MenuManager from "./MenuManager";
import type { Cat, Item as MenuItem } from "./menuShared";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const s = await getSession();
  if (!s || s.role !== "admin" || !s.restaurantId) {
    return <MenuManager />;
  }

  await connectDB();
  const [rawCats, rawItems] = await Promise.all([
    Category.find({ restaurantId: s.restaurantId }).sort({ order: 1, createdAt: 1 }).lean<any[]>(),
    Item.find({ restaurantId: s.restaurantId }).sort({ order: 1, createdAt: 1 }).lean<any[]>(),
  ]);

  const initialCats: Cat[] = rawCats.map((c) => ({
    _id: String(c._id),
    name: { ta: c.name?.ta || "", en: c.name?.en || "", si: c.name?.si || "" },
    imageUrl: c.imageUrl || "",
    order: typeof c.order === "number" ? c.order : 0,
  }));

  const initialItems: MenuItem[] = rawItems.map((it) => ({
    _id: String(it._id),
    categoryId: String(it.categoryId),
    name: { ta: it.name?.ta || "", en: it.name?.en || "", si: it.name?.si || "" },
    description: { ta: it.description?.ta || "", en: it.description?.en || "", si: it.description?.si || "" },
    price: it.price,
    imageUrl: it.imageUrl || "",
    available: it.available !== false,
    hidden: it.hidden === true,
  }));

  return <MenuManager initialCats={initialCats} initialItems={initialItems} />;
}
