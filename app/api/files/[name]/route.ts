import { NextResponse } from "next/server";

export const runtime = "nodejs";

/** Redirects any legacy /api/files/<name> URLs to Cloudflare R2. */
export async function GET(_req: Request, { params }: { params: { name: string } }) {
  const name = params.name;
  const base = process.env.R2_PUBLIC_URL?.replace(/\/$/, "");
  if (!base || !/^[a-zA-Z0-9]+-[a-f0-9]{16}\.webp$/.test(name)) {
    return new NextResponse("Not found", { status: 404 });
  }
  return NextResponse.redirect(`${base}/${name}`, 301);
}
