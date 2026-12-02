import { NextResponse } from "next/server";
import path from "path";
import { promises as fs } from "fs";
import { uploadDir } from "@/lib/storage";

export const runtime = "nodejs";

/** Serves locally stored images (STORAGE=local). With STORAGE=r2 images come straight from Cloudflare. */
export async function GET(_req: Request, { params }: { params: { name: string } }) {
  const name = params.name;
  if (!/^[a-zA-Z0-9]+-[a-f0-9]{16}\.webp$/.test(name)) return new NextResponse("Not found", { status: 404 });
  try {
    const buf = await fs.readFile(path.join(uploadDir(), name));
    return new NextResponse(new Uint8Array(buf), {
      headers: { "content-type": "image/webp", "cache-control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
