import { NextResponse, type NextRequest } from "next/server";

/**
 * Subdomain routing.
 *   rasa-tea.suvaimenu.lk/        -> /m/rasa-tea   (customer menu)
 *   app.suvaimenu.lk/             -> restaurant admin login/app
 *   admin.suvaimenu.lk/           -> super admin
 * Local dev: http://rasa-tea.localhost:3000 works in Chrome/Edge/Firefox.
 */
const SYSTEM = new Set(["www", "app", "admin"]);

export function middleware(req: NextRequest) {
  const root = (process.env.APP_DOMAIN || "localhost").toLowerCase();
  const host = (req.headers.get("host") || "").split(":")[0].toLowerCase();
  const url = req.nextUrl.clone();

  if (host === root || !host.endsWith("." + root)) return NextResponse.next();

  const sub = host.slice(0, -(root.length + 1));
  if (sub.includes(".")) return NextResponse.next();

  if (sub === "admin") {
    if (url.pathname === "/") {
      url.pathname = "/super";
      return NextResponse.rewrite(url);
    }
    return NextResponse.next();
  }
  if (sub === "app") {
    if (url.pathname === "/") {
      url.pathname = "/admin";
      return NextResponse.rewrite(url);
    }
    return NextResponse.next();
  }
  if (SYSTEM.has(sub)) return NextResponse.next();

  // Restaurant subdomain: only the root path is the menu; assets and /api/files pass through.
  if (url.pathname === "/") {
    url.pathname = `/m/${sub}`;
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
