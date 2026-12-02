import type { Metadata } from "next";
import { connectDB } from "@/lib/db";
import { Order, Restaurant } from "@/lib/models";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  try {
    if (!/^[A-Za-z0-9_-]{10,40}$/.test(params.id)) return {};
    await connectDB();
    const o = await Order.findOne({ publicId: params.id }).select("restaurantId").lean<any>();
    const r = o ? await Restaurant.findById(o.restaurantId).select("name logoUrl").lean<any>() : null;
    if (!r) return {};
    return { title: `${r.name} · Your order`, ...(r.logoUrl ? { icons: { icon: r.logoUrl, shortcut: r.logoUrl, apple: r.logoUrl } } : {}) };
  } catch {
    return {};
  }
}

export default function OrderLayout({ children }: { children: React.ReactNode }) {
  return children;
}
