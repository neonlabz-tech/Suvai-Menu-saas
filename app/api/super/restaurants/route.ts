import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Restaurant, User, Item, Category } from "@/lib/models";
import { requireSuper, hashPassword } from "@/lib/auth";
import { slugify, validSlug, menuBaseUrl } from "@/lib/util";

export async function GET() {
  const a = await requireSuper();
  if (!a.ok) return a.res;
  await connectDB();
  const list = await Restaurant.find().sort({ createdAt: -1 }).lean<any[]>();
  const counts = await Item.aggregate([{ $group: { _id: "$restaurantId", n: { $sum: 1 } } }]);
  const map = new Map(counts.map((c) => [String(c._id), c.n]));
  const admins = await User.find({ role: "admin" }).lean<any[]>();
  const adminBy = new Map(admins.map((u) => [String(u.restaurantId), u.email]));
  return NextResponse.json({
    restaurants: list.map((r) => ({
      id: String(r._id),
      name: r.name,
      slug: r.slug,
      status: r.status,
      plan: r.plan,
      orderingEnabled: !!r.orderingEnabled,
      city: r.city,
      address: r.address || "",
      phone: r.phone,
      trialEndsAt: r.trialEndsAt,
      paidUntil: r.paidUntil,
      items: map.get(String(r._id)) || 0,
      adminEmail: adminBy.get(String(r._id)) || "",
      url: menuBaseUrl(r.slug),
      createdAt: r.createdAt,
    })),
  });
}

/** Onboard a restaurant: creates the restaurant, its admin login and a 30-day trial. */
export async function POST(req: NextRequest) {
  const a = await requireSuper();
  if (!a.ok) return a.res;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || "").trim();
  const slug = slugify(String(b.slug || name));
  const email = String(b.adminEmail || "").toLowerCase().trim();
  const password = String(b.adminPassword || "");
  if (!name) return NextResponse.json({ error: "Restaurant name is required" }, { status: 400 });
  if (!validSlug(slug)) return NextResponse.json({ error: "Subdomain must be 3-40 letters, numbers or dashes (and not a reserved word)" }, { status: 400 });
  if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: "A valid admin email is required" }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
  const plan = ["starter", "growth", "pro"].includes(b.plan) ? b.plan : "starter";

  await connectDB();
  if (await Restaurant.exists({ slug })) return NextResponse.json({ error: "That subdomain is already taken" }, { status: 409 });
  if (await User.exists({ email })) return NextResponse.json({ error: "That email is already used" }, { status: 409 });

  const trialEndsAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const r = await Restaurant.create({
    name, slug, plan, status: "trial", trialEndsAt,
    phone: String(b.phone || "").slice(0, 30),
    address: String(b.address || "").slice(0, 200),
    city: String(b.city || "Jaffna").slice(0, 60),
    orderingEnabled: b.orderingEnabled === true,
  });
  await User.create({
    email, name: `${name} admin`, role: "admin", restaurantId: r._id,
    passwordHash: await hashPassword(password),
  });
  return NextResponse.json({ ok: true, id: String(r._id), slug, url: menuBaseUrl(slug) }, { status: 201 });
}

export const dynamic = "force-dynamic";
// keep tree-shaking from dropping the import in some bundlers
void Category;
