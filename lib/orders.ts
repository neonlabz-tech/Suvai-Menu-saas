import type { OrderStatus } from "./models";

/** Staff actions and the status each one moves an order to. */
export const TRANSITIONS: Record<string, { from: OrderStatus[]; to: OrderStatus }> = {
  confirm: { from: ["pending"], to: "confirmed" },
  reject: { from: ["pending"], to: "rejected" },
  preparing: { from: ["confirmed"], to: "preparing" },
  ready: { from: ["confirmed", "preparing"], to: "ready" },
  served: { from: ["confirmed", "preparing", "ready"], to: "served" },
  cancel: { from: ["confirmed", "preparing", "ready"], to: "cancelled" },
};

export const ACTIVE: OrderStatus[] = ["pending", "confirmed", "preparing", "ready"];

// small in-memory limiter for customer order placing (per IP and per table token)
const hits = new Map<string, number[]>();
export function rateLimited(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  return arr.length > max;
}
