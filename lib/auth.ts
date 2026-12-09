import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

export const COOKIE = "sm_session";
const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret");

export type Session = {
  uid: string;
  role: "superadmin" | "admin";
  restaurantId?: string;
  email: string;
};

export const hashPassword = (p: string) => bcrypt.hash(p, 10);
export const verifyPassword = (p: string, h: string) => bcrypt.compare(p, h);

export async function signSession(s: Session) {
  return new SignJWT({ ...s })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
}

export async function getSession(): Promise<Session | null> {
  const token = cookies().get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as Session;
  } catch {
    return null;
  }
}

export function setSessionCookie(res: NextResponse, token: string) {
  res.cookies.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
}

/** Returns the session or a 401/403 response. Tenant id ALWAYS comes from the session, never from the request body. */
export async function requireAdmin(): Promise<
  { ok: true; session: Session & { restaurantId: string } } | { ok: false; res: NextResponse }
> {
  const s = await getSession();
  if (!s) return { ok: false, res: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  if (s.role !== "admin" || !s.restaurantId)
    return { ok: false, res: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { ok: true, session: s as Session & { restaurantId: string } };
}

export async function requireSuper(): Promise<{ ok: true; session: Session } | { ok: false; res: NextResponse }> {
  const s = await getSession();
  if (!s) return { ok: false, res: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  if (s.role !== "superadmin") return { ok: false, res: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { ok: true, session: s };
}

// Very small in-memory login throttle (per email+ip). Replace with Redis if you run several servers.
const attempts = new Map<string, { n: number; t: number }>();
export function tooManyAttempts(key: string) {
  const now = Date.now();
  const a = attempts.get(key);
  if (!a || now - a.t > 15 * 60 * 1000) {
    attempts.set(key, { n: 1, t: now });
    return false;
  }
  a.n += 1;
  return a.n > 8;
}
export const clearAttempts = (key: string) => attempts.delete(key);
