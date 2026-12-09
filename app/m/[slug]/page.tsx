import type { Metadata } from "next";
import { getPublicMenu } from "@/lib/publicMenu";
import MenuView from "./MenuView";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const m = await getPublicMenu(params.slug);
  if (!m) return { title: "Menu not found" };
  return {
    title: `${m.restaurant.name} - Menu`,
    description: `Menu of ${m.restaurant.name}${m.restaurant.address ? ", " + m.restaurant.address : ""}. Tamil, English, Sinhala.`,
    themeColor: m.restaurant.brandColor,
    ...(m.restaurant.logoUrl ? { icons: { icon: m.restaurant.logoUrl, shortcut: m.restaurant.logoUrl, apple: m.restaurant.logoUrl } } : {}),
  };
}

export default async function MenuPage({ params, searchParams }: { params: { slug: string }; searchParams: { t?: string } }) {
  const menu = await getPublicMenu(params.slug);
  if (!menu) {
    return (
      <main className="container" style={{ textAlign: "center", paddingTop: 80 }}>
        <h1>Menu not available</h1>
        <p className="muted">இந்த மெனு தற்போது கிடைக்கவில்லை · මෙම මෙනුව දැනට ලබාගත නොහැක</p>
      </main>
    );
  }
  const t = Math.floor(Number(searchParams.t));
  return <MenuView menu={menu} table={t > 0 && t <= 200 ? t : 0} />;
}
