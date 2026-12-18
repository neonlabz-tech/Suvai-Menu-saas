import { connectDB } from "./db";
import { Restaurant, Category, Item, Order } from "./models";

export type PublicMenu = {
  restaurant: {
    name: string; slug: string; brandColor: string; brandColor2: string; logoUrl: string; coverUrl: string; tagline: string; highlight: string; phone: string; address: string;
    whatsapp: string; reviewUrl: string; openTime: string; closeTime: string;
    languages: string[]; defaultLang: string;
  };
  categories: { id: string; name: Record<string, string>; imageUrl: string; items: PublicItem[] }[];
  popular: PublicItem[]; // most ordered items (empty until the shop has orders)
};
export type PublicItem = {
  id: string; name: Record<string, string>; description: Record<string, string>;
  price: number; imageUrl: string; available: boolean;
};

/** Returns null when the restaurant doesn't exist or is suspended. Hidden items are never returned. */
export async function getPublicMenu(slug: string): Promise<PublicMenu | null> {
  if (!/^[a-z0-9-]{2,40}$/.test(slug)) return null;
  await connectDB();
  const r = await Restaurant.findOne({ slug }).lean<any>();
  if (!r || r.status === "suspended") return null;

  const [cats, items] = await Promise.all([
    Category.find({ restaurantId: r._id }).sort({ order: 1, createdAt: 1 }).lean<any[]>(),
    Item.find({ restaurantId: r._id, hidden: { $ne: true } }).sort({ order: 1, createdAt: 1 }).lean<any[]>(),
  ]);

  const byCat = new Map<string, PublicItem[]>();
  for (const it of items) {
    const k = String(it.categoryId);
    if (!byCat.has(k)) byCat.set(k, []);
    byCat.get(k)!.push({
      id: String(it._id),
      name: { ta: it.name?.ta || "", en: it.name?.en || "", si: it.name?.si || "" },
      description: { ta: it.description?.ta || "", en: it.description?.en || "", si: it.description?.si || "" },
      price: it.price,
      imageUrl: it.imageUrl || "",
      available: it.available !== false,
    });
  }

  // Most ordered: top items by quantity across this shop's orders
  let popular: PublicItem[] = [];
  try {
    const top = await Order.aggregate([
      { $match: { restaurantId: r._id, status: { $nin: ["rejected", "cancelled"] } } },
      { $unwind: "$items" },
      { $group: { _id: "$items.itemId", qty: { $sum: "$items.qty" } } },
      { $sort: { qty: -1 } },
      { $limit: 10 },
    ]);
    const all = new Map<string, PublicItem>();
    for (const list of byCat.values()) for (const it of list) all.set(it.id, it);
    popular = top.map((t: any) => all.get(String(t._id))).filter(Boolean) as PublicItem[];
    popular = popular.slice(0, 8);
  } catch {}

  return {
    popular,
    restaurant: {
      name: r.name, slug: r.slug, brandColor: r.brandColor, brandColor2: r.brandColor2 || "", logoUrl: r.logoUrl || "", coverUrl: r.coverUrl || "", tagline: r.tagline || "", highlight: r.highlight || "", whatsapp: r.whatsapp || "", reviewUrl: r.reviewUrl || "",
      openTime: r.openTime || "", closeTime: r.closeTime || "",
      phone: r.phone || "", address: r.address || "", languages: r.languages, defaultLang: r.defaultLang,
    },
    categories: cats
      .map((c) => {
        const list = byCat.get(String(c._id)) || [];
        return {
          id: String(c._id),
          name: { ta: c.name?.ta || "", en: c.name?.en || "", si: c.name?.si || "" },
          imageUrl: c.imageUrl || list.find((i) => i.imageUrl)?.imageUrl || "",
          items: list,
        };
      })
      .filter((c) => c.items.length > 0),
  };
}
