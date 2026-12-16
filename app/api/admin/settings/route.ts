import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Restaurant } from "@/lib/models";
import { requireAdmin } from "@/lib/auth";
import { validColor, validLang } from "@/lib/util";
import { menuBaseUrl } from "@/lib/util";

export const dynamic = "force-dynamic";

export async function GET() {
  const a = await requireAdmin();
  if (!a.ok) return a.res;
  await connectDB();
  const r = await Restaurant.findById(a.session.restaurantId).lean<any>();
  if (!r) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({
    settings: {
      name: r.name, slug: r.slug, phone: r.phone, address: r.address, city: r.city,
      brandColor: r.brandColor, brandColor2: r.brandColor2 || "", logoUrl: r.logoUrl, coverUrl: r.coverUrl || "", tagline: r.tagline || "", highlight: r.highlight || "", openTime: r.openTime || "", closeTime: r.closeTime || "", whatsapp: r.whatsapp || "", reviewUrl: r.reviewUrl || "", prepMinutes: r.prepMinutes || 10, kitchenVideoUrl: r.kitchenVideoUrl || "", languages: r.languages, defaultLang: r.defaultLang,
      tableCount: r.tableCount, orderingEnabled: !!r.orderingEnabled, status: r.status, plan: r.plan, trialEndsAt: r.trialEndsAt, paidUntil: r.paidUntil,
      menuUrl: menuBaseUrl(r.slug),
    },
  });
}

export async function PATCH(req: NextRequest) {
  const a = await requireAdmin();
  if (!a.ok) return a.res;
  const b = await req.json().catch(() => ({}));
  const set: Record<string, unknown> = {};

  if (typeof b.name === "string" && b.name.trim()) set.name = b.name.trim().slice(0, 80);
  if (typeof b.phone === "string") set.phone = b.phone.slice(0, 30);
  if (typeof b.address === "string") set.address = b.address.slice(0, 200);
  if (b.brandColor !== undefined) {
    if (!validColor(b.brandColor)) return NextResponse.json({ error: "Colour must look like #0E9F6E" }, { status: 400 });
    set.brandColor = b.brandColor;
  }
  if (b.brandColor2 !== undefined) {
    if (b.brandColor2 !== "" && !validColor(b.brandColor2)) return NextResponse.json({ error: "Second colour must look like #8A2BFF" }, { status: 400 });
    set.brandColor2 = b.brandColor2;
  }
  if (typeof b.logoUrl === "string") set.logoUrl = b.logoUrl.slice(0, 400);
  if (typeof b.tagline === "string") set.tagline = b.tagline.trim().slice(0, 80);
  if (typeof b.highlight === "string") set.highlight = b.highlight.trim().slice(0, 30);
  if (typeof b.coverUrl === "string") set.coverUrl = b.coverUrl.slice(0, 400);
  for (const k of ["openTime", "closeTime"] as const) {
    if (typeof b[k] === "string") {
      if (b[k] !== "" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(b[k])) return NextResponse.json({ error: "Opening hours must look like 08:00" }, { status: 400 });
      set[k] = b[k];
    }
  }
  if (typeof b.whatsapp === "string") set.whatsapp = b.whatsapp.replace(/[^\d+]/g, "").slice(0, 20);
  if (typeof b.prepMinutes === "number" && b.prepMinutes >= 1 && b.prepMinutes <= 120) set.prepMinutes = Math.round(b.prepMinutes);
  if (typeof b.kitchenVideoUrl === "string") {
    const u = b.kitchenVideoUrl.trim();
    if (u && !/^https?:\/\//i.test(u)) return NextResponse.json({ error: "Video link must start with http(s)://" }, { status: 400 });
    set.kitchenVideoUrl = u.slice(0, 400);
  }
  if (typeof b.reviewUrl === "string") {
    const u = b.reviewUrl.trim();
    if (u !== "" && !/^https?:\/\//i.test(u)) return NextResponse.json({ error: "Review link must start with https://" }, { status: 400 });
    set.reviewUrl = u.slice(0, 400);
  }
  if (b.tableCount !== undefined) {
    const n = Math.floor(Number(b.tableCount));
    if (!(n >= 0 && n <= 200)) return NextResponse.json({ error: "Tables must be between 0 and 200" }, { status: 400 });
    set.tableCount = n;
  }
  try {
    if (b.languages !== undefined) {
      const langs = Array.isArray(b.languages) ? Array.from(new Set(b.languages.filter(validLang))) : [];
      if (!langs.length) return NextResponse.json({ error: "Keep at least one language on" }, { status: 400 });
      set.languages = langs;
      if (b.defaultLang === undefined) {
        await connectDB();
        const cur = await Restaurant.findById(a.session.restaurantId).lean<{ defaultLang: string }>();
        if (cur && !langs.includes(cur.defaultLang as any)) set.defaultLang = langs[0];
      }
    }
    if (b.defaultLang !== undefined) {
      if (!validLang(b.defaultLang)) return NextResponse.json({ error: "Bad default language" }, { status: 400 });
      const langs = (set.languages as string[]) || null;
      await connectDB();
      const allowed = langs || (await Restaurant.findById(a.session.restaurantId).lean<{ languages: string[] }>())?.languages || [];
      if (!allowed.includes(b.defaultLang)) return NextResponse.json({ error: "Default language must be one of the enabled languages" }, { status: 400 });
      set.defaultLang = b.defaultLang;
    }

    await connectDB();
    await Restaurant.updateOne({ _id: a.session.restaurantId }, { $set: set });
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("[settings PATCH]", err);
    return NextResponse.json({ error: err?.message || "Database error while saving settings" }, { status: 500 });
  }
}
