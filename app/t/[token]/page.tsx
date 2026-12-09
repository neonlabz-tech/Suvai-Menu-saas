import type { Metadata } from "next";
import { connectDB } from "@/lib/db";
import { Table, Restaurant } from "@/lib/models";
import { getPublicMenu } from "@/lib/publicMenu";
import MenuView from "@/app/m/[slug]/MenuView";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { token: string } }): Promise<Metadata> {
  const base: Metadata = { title: "Menu", robots: { index: false } };
  try {
    if (!/^[A-Za-z0-9_-]{10,40}$/.test(params.token)) return base;
    await connectDB();
    const t = await Table.findOne({ token: params.token }).select("restaurantId").lean<any>();
    const r = t ? await Restaurant.findById(t.restaurantId).select("name logoUrl brandColor").lean<any>() : null;
    if (!r) return base;
    return {
      ...base,
      title: `${r.name} - Menu`,
      themeColor: r.brandColor,
      ...(r.logoUrl ? { icons: { icon: r.logoUrl, shortcut: r.logoUrl, apple: r.logoUrl } } : {}),
    };
  } catch {
    return base;
  }
}

/** Opened by the unique QR code on a table: <shop>.<domain>/t/<secret token> */
export default async function TablePage({ params }: { params: { token: string } }) {
  let menu = null;
  let table: { number: number } | null = null;
  let ordering = false;

  if (/^[A-Za-z0-9_-]{10,40}$/.test(params.token)) {
    await connectDB();
    const t = await Table.findOne({ token: params.token }).lean<any>();
    if (t) {
      const r = await Restaurant.findById(t.restaurantId).lean<any>();
      if (r) {
        menu = await getPublicMenu(r.slug);
        table = { number: t.number };
        ordering = !!r.orderingEnabled;
      }
    }
  }

  if (!menu || !table) {
    return (
      <main className="container" style={{ textAlign: "center", paddingTop: 80 }}>
        <h1>This QR code is not valid</h1>
        <p className="muted">Please ask the staff for help · ஊழியரிடம் உதவி கேளுங்கள் · කරුණාකර කාර්ය මණ්ඩලයගෙන් ඉල්ලන්න</p>
      </main>
    );
  }
  return <MenuView menu={menu} table={table.number} orderToken={ordering ? params.token : undefined} />;
}
