import crypto from "crypto";
import { Table } from "./models";

export const newToken = () => crypto.randomBytes(12).toString("base64url"); // 96 bits, unguessable

/** Makes sure tables 1..count exist, each with its own secret token. Returns them in order. */
export async function ensureTables(restaurantId: string, count: number) {
  const existing = await Table.find({ restaurantId }).lean<{ number: number }[]>();
  const have = new Set(existing.map((t) => t.number));
  const missing: { restaurantId: string; number: number; token: string }[] = [];
  for (let n = 1; n <= count; n++) if (!have.has(n)) missing.push({ restaurantId, number: n, token: newToken() });
  if (missing.length) await Table.insertMany(missing, { ordered: false }).catch(() => {});
  return Table.find({ restaurantId, number: { $lte: count } }).sort({ number: 1 }).lean<{ _id: any; number: number; token: string }[]>();
}
