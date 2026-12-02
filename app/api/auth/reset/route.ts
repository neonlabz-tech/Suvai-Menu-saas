import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { hashPassword, tooManyAttempts } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const token = String(body.token || "");
  const password = String(body.password || "");
  if (!/^[a-f0-9]{64}$/.test(token)) return NextResponse.json({ error: "This link is not valid. Ask for a new one." }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });
  if (tooManyAttempts(`reset|${req.headers.get("x-forwarded-for") || "local"}`)) return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });

  await connectDB();
  const hash = createHash("sha256").update(token).digest("hex");
  const user = await User.findOne({ resetTokenHash: hash, resetExpires: { $gt: new Date() }, active: true });
  if (!user) return NextResponse.json({ error: "This link has expired. Ask for a new one." }, { status: 400 });

  user.passwordHash = await hashPassword(password);
  user.resetTokenHash = "";
  user.resetExpires = undefined;
  await user.save();
  return NextResponse.json({ ok: true });
}
