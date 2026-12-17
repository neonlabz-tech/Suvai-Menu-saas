import mongoose, { Schema, Types } from "mongoose";

export const LANGS = ["ta", "en", "si"] as const;
export type Lang = (typeof LANGS)[number];

const L = { ta: { type: String, default: "" }, en: { type: String, default: "" }, si: { type: String, default: "" } };

const restaurantSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    status: { type: String, enum: ["trial", "active", "suspended"], default: "trial" },
    plan: { type: String, enum: ["starter", "growth", "pro"], default: "starter" },
    trialEndsAt: { type: Date },
    paidUntil: { type: Date },
    phone: { type: String, default: "" },
    address: { type: String, default: "" },
    city: { type: String, default: "Jaffna" },
    // Branding + languages (restaurant admin controls these)
    brandColor: { type: String, default: "#0E9F6E" },
    brandColor2: { type: String, default: "" }, // optional second colour for a gradient
    logoUrl: { type: String, default: "" },
    tagline: { type: String, default: "" }, // short line under the shop name
    highlight: { type: String, default: "" }, // small green badge, e.g. "100% Vegetarian"
    coverUrl: { type: String, default: "" }, // hero image at the top of the menu
    openTime: { type: String, default: "" }, // "08:00"; empty = do not show Open/Closed
    closeTime: { type: String, default: "" }, // "22:00"
    whatsapp: { type: String, default: "" },
    reviewUrl: { type: String, default: "" },
    prepMinutes: { type: Number, default: 10 },
    kitchenVideoUrl: { type: String, default: "" },
    languages: { type: [String], default: ["ta", "en", "si"] },
    defaultLang: { type: String, default: "ta" },
    tableCount: { type: Number, default: 10 },
    // Phase 2: set by super admin when the restaurant is on a plan with ordering
    orderingEnabled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, default: "" },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["superadmin", "admin"], required: true },
    // Tenant link. Every admin belongs to exactly one restaurant.
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", index: true },
    active: { type: Boolean, default: true },
    // Forgot-password: only the SHA-256 hash of the emailed token is stored.
    resetTokenHash: { type: String, default: "", index: true },
    resetExpires: { type: Date },
  },
  { timestamps: true }
);

const categorySchema = new Schema(
  {
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true, index: true },
    name: L,
    imageUrl: { type: String, default: "" },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const itemSchema = new Schema(
  {
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true, index: true },
    categoryId: { type: Schema.Types.ObjectId, ref: "Category", required: true, index: true },
    name: L,
    description: L,
    price: { type: Number, required: true, min: 0 },
    imageUrl: { type: String, default: "" },
    available: { type: Boolean, default: true },
    hidden: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// One row per physical table. `token` is the secret inside that table's QR code.
const tableSchema = new Schema(
  {
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true, index: true },
    number: { type: Number, required: true },
    token: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);
tableSchema.index({ restaurantId: 1, number: 1 }, { unique: true });

export const ORDER_STATUSES = ["pending", "confirmed", "preparing", "ready", "served", "rejected", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const orderSchema = new Schema(
  {
    restaurantId: { type: Schema.Types.ObjectId, ref: "Restaurant", required: true, index: true },
    tableId: { type: Schema.Types.ObjectId, ref: "Table", required: true },
    tableNumber: { type: Number, required: true },
    publicId: { type: String, required: true, unique: true }, // customer uses this to follow the order
    items: [
      {
        itemId: { type: Schema.Types.ObjectId },
        name: L,
        price: Number,
        qty: Number,
        status: { type: String, enum: ["pending", "confirmed"], default: "pending" },
        _id: false,
      },
    ],
    total: { type: Number, required: true },
    customerName: { type: String, default: "" },
    note: { type: String, default: "" },
    status: { type: String, enum: ORDER_STATUSES, default: "pending", index: true },
    rejectReason: { type: String, default: "" },
    // Payment is separate from order status. Phase 2 is cash only.
    paymentStatus: { type: String, enum: ["unpaid", "paid_cash"], default: "unpaid" },
    paidAt: { type: Date },
    confirmedAt: { type: Date },
    servedAt: { type: Date },
  },
  { timestamps: true }
);
orderSchema.index({ restaurantId: 1, createdAt: -1 });

if (mongoose.models.Restaurant && !mongoose.models.Restaurant.schema.path("kitchenVideoUrl")) delete (mongoose.models as any).Restaurant;
export const Restaurant = mongoose.models.Restaurant || mongoose.model("Restaurant", restaurantSchema);
// In dev, hot reload can keep an older cached User model that does not know the reset-token fields yet.
if (mongoose.models.User && !mongoose.models.User.schema.path("resetTokenHash")) delete (mongoose.models as any).User;
export const User = mongoose.models.User || mongoose.model("User", userSchema);
if (mongoose.models.Category && !mongoose.models.Category.schema.path("imageUrl")) delete (mongoose.models as any).Category;
export const Category = mongoose.models.Category || mongoose.model("Category", categorySchema);
export const Item = mongoose.models.Item || mongoose.model("Item", itemSchema);

export const Table = mongoose.models.Table || mongoose.model("Table", tableSchema);
if (mongoose.models.Order && !(mongoose.models.Order.schema.path("items") as any)?.schema?.path("status")) {
  delete (mongoose.models as any).Order;
}
export const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);

export type { Types };
