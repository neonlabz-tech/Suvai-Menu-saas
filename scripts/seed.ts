/**
 * npm run seed
 * Creates the super admin (our company) and, if missing, a demo tea shop so you can see the menu straight away.
 */
import fs from "fs";
import path from "path";

// Load .env.local without extra dependencies
for (const f of [".env.local", ".env"]) {
  const p = path.resolve(process.cwd(), f);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { Restaurant, User, Category, Item } from "../lib/models";

async function main() {
  const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/suvai-menu";
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  console.log("Connected to", uri);

  await Promise.all([Restaurant.init(), User.init(), Category.init(), Item.init()]);

  const email = (process.env.SUPERADMIN_EMAIL || "owner@suvaimenu.lk").toLowerCase();
  const password = process.env.SUPERADMIN_PASSWORD || "ChangeMe123!";
  if (!(await User.exists({ email }))) {
    await User.create({ email, name: "Suvai Menu owner", role: "superadmin", passwordHash: await bcrypt.hash(password, 10) });
    console.log("Super admin created:", email);
  } else console.log("Super admin already exists:", email);

  if (!(await Restaurant.exists({ slug: "demo-tea" }))) {
    const r = await Restaurant.create({
      name: "Demo Tea Kadai", slug: "demo-tea", status: "trial", plan: "starter",
      trialEndsAt: new Date(Date.now() + 30 * 86400000), city: "Jaffna", address: "Hospital Road, Jaffna",
      phone: "021 000 0000", brandColor: "#3B7A57", tableCount: 6, orderingEnabled: true,
    });
    await User.create({ email: "demo@suvaimenu.lk", name: "Demo admin", role: "admin", restaurantId: r._id, passwordHash: await bcrypt.hash("Demo12345!", 10) });
    const tea = await Category.create({ restaurantId: r._id, order: 0, name: { ta: "தேநீர்", en: "Tea", si: "තේ" } });
    const eats = await Category.create({ restaurantId: r._id, order: 1, name: { ta: "சிற்றுண்டி", en: "Short eats", si: "කෙටි කෑම" } });
    await Item.insertMany([
      { restaurantId: r._id, categoryId: tea._id, order: 0, price: 80, name: { ta: "பால் தேநீர்", en: "Milk tea", si: "කිරි තේ" } },
      { restaurantId: r._id, categoryId: tea._id, order: 1, price: 60, name: { ta: "தனி தேநீர்", en: "Plain tea", si: "සාමාන්‍ය තේ" } },
      { restaurantId: r._id, categoryId: eats._id, order: 0, price: 70, name: { ta: "வடை", en: "Vadai", si: "වඩේ" } },
      { restaurantId: r._id, categoryId: eats._id, order: 1, price: 90, available: false, name: { ta: "சமோசா", en: "Samosa", si: "සමෝසා" } },
    ]);
    console.log("Demo restaurant created: demo-tea  (admin: demo@suvaimenu.lk / Demo12345!)");
  }
  // Phase 2: make sure the demo shop can take orders
  await Restaurant.updateOne({ slug: "demo-tea" }, { $set: { orderingEnabled: true } });
  await mongoose.disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
