import { LANGS, type Lang } from "./models";

export const RESERVED_SLUGS = new Set([
  "www", "app", "admin", "api", "super", "login", "m", "mail", "static", "assets", "cdn", "support", "help", "suvai", "menu",
]);

export function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export const validSlug = (s: string) => /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(s) && !RESERVED_SLUGS.has(s);
export const validColor = (s: unknown): s is string => typeof s === "string" && /^#[0-9a-fA-F]{6}$/.test(s);
export const validLang = (s: unknown): s is Lang => typeof s === "string" && (LANGS as readonly string[]).includes(s);

/** Cleans a {ta,en,si} object coming from a form. */
export function cleanI18n(v: unknown, max = 120): Record<Lang, string> {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const out = { ta: "", en: "", si: "" } as Record<Lang, string>;
  for (const l of LANGS) out[l] = typeof o[l] === "string" ? (o[l] as string).trim().slice(0, max) : "";
  return out;
}

/** Public URL of a restaurant's menu, e.g. http://rasa-tea.localhost:3000 or https://rasa-tea.suvaimenu.lk */
export function menuBaseUrl(slug: string) {
  const domain = process.env.APP_DOMAIN || "localhost";
  const scheme = process.env.APP_SCHEME || "http";
  const port = process.env.APP_PORT ? `:${process.env.APP_PORT}` : "";
  return `${scheme}://${slug}.${domain}${port}`;
}

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
