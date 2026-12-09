import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User, Restaurant } from "@/lib/models";
import { verifyPassword, signSession, setSessionCookie, tooManyAttempts, clearAttempts } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").toLowerCase().trim();
  const password = String(body.password || "");
  if (!email || !password) return NextResponse.json({ error: "Email and password are required" }, { status: 400 });

  const key = `${email}|${req.headers.get("x-forwarded-for") || "local"}`;
  if (tooManyAttempts(key)) return NextResponse.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });

  await connectDB();
  const user = await User.findOne({ email });
  if (!user || !user.active || !(await verifyPassword(password, user.passwordHash)))
    return NextResponse.json({ error: "Wrong email or password" }, { status: 401 });

  if (user.role === "admin") {
    const r = await Restaurant.findById(user.restaurantId).lean<{ status: string }>();
    if (!r || r.status === "suspended")
      return NextResponse.json({ error: "This restaurant account is suspended. Contact Suvai Menu." }, { status: 403 });
  }

  clearAttempts(key);
  const token = await signSession({
    uid: String(user._id),
    role: user.role,
    restaurantId: user.restaurantId ? String(user.restaurantId) : undefined,
    email: user.email,
  });
  const res = NextResponse.json({ ok: true, role: user.role });
  setSessionCookie(res, token);
  return res;
}
