import { NextResponse } from "next/server";
import { getPublicMenu } from "@/lib/publicMenu";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  const data = await getPublicMenu(params.slug);
  if (!data) return NextResponse.json({ error: "Menu not found" }, { status: 404 });
  return NextResponse.json(data, { headers: { "cache-control": "public, max-age=30, stale-while-revalidate=120" } });
}
