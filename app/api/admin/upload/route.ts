import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { saveImage } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const a = await requireAdmin();
  if (!a.ok) return a.res;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const k = form?.get("kind");
  const kind = k === "logo" ? "logo" : k === "cover" ? "cover" : "item";
  if (!(file instanceof File)) return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  if (!file.type.startsWith("image/")) return NextResponse.json({ error: "Only image files are allowed" }, { status: 400 });
  try {
    const url = await saveImage(Buffer.from(await file.arrayBuffer()), kind, a.session.restaurantId);
    return NextResponse.json({ url });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Upload failed" }, { status: 400 });
  }
}
