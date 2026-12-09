import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { connectDB } from "@/lib/db";
import { User, Restaurant } from "@/lib/models";
import { tooManyAttempts } from "@/lib/auth";
import { sendMail } from "@/lib/mail";

export const dynamic = "force-dynamic";

/** Always answers "ok" so nobody can use this form to find out which emails have accounts. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").toLowerCase().trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: "Enter a valid email" }, { status: 400 });

  const key = `forgot|${email}|${req.headers.get("x-forwarded-for") || "local"}`;
  if (tooManyAttempts(key)) return NextResponse.json({ error: "Too many requests. Try again in 15 minutes." }, { status: 429 });

  await connectDB();
  const user = await User.findOne({ email, active: true });
  if (user) {
    let shop = "Suvai Menu";
    if (user.role === "admin") {
      const r = await Restaurant.findById(user.restaurantId).lean<{ name: string; status: string }>();
      if (!r || r.status === "suspended") return NextResponse.json({ ok: true });
      shop = r.name;
    }
    const token = randomBytes(32).toString("hex");
    user.resetTokenHash = createHash("sha256").update(token).digest("hex");
    user.resetExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    const base = (process.env.APP_URL || req.nextUrl.origin).replace(/\/$/, "");
    const link = `${base}/reset-password?token=${token}`;
    await sendMail(
      email,
      "Reset your Suvai Menu password",
      `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px"><h2 style="color:#0e9f6e">Suvai Menu</h2><p>Hi, we got a request to reset the password for <b>${shop.replace(/</g, "&lt;")}</b>.</p><p><a href="${link}" style="display:inline-block;background:#0e9f6e;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700">Choose a new password</a></p><p style="color:#666;font-size:13px">This link works for 1 hour. If you did not ask for this, ignore this email, your password stays the same.</p></div>`,
      `Reset your Suvai Menu password: ${link}\nThis link works for 1 hour. If you did not ask for this, ignore this email.`
    );
  }
  return NextResponse.json({ ok: true });
}
