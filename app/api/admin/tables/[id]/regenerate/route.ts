import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Table } from "@/lib/models";
import { requireAdmin } from "@/lib/auth";
import { newToken } from "@/lib/tables";

/** Gives the table a new secret code. The old printed QR stops working immediately. */
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const a = await requireAdmin();
  if (!a.ok) return a.res;
  if (!mongoose.isValidObjectId(params.id)) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  await connectDB();
  const t = await Table.findOneAndUpdate({ _id: params.id, restaurantId: a.session.restaurantId }, { $set: { token: newToken() } }, { new: true });
  if (!t) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
