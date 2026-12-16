import type { CSSProperties } from "react";
import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Restaurant } from "@/lib/models";
import { ensureTables } from "@/lib/tables";
import { menuBaseUrl } from "@/lib/util";
import PrintButton from "./PrintButton";
import PrintCardButton from "./PrintCardButton";
import RegenerateButton from "./RegenerateButton";

export const dynamic = "force-dynamic";

export default async function QrPage() {
  const s = await getSession();
  await connectDB();
  const r = await Restaurant.findById(s!.restaurantId).lean<{
    name: string;
    slug: string;
    tableCount: number;
    brandColor: string;
    brandColor2?: string;
    orderingEnabled: boolean;
  }>();
  if (!r) return null;
  const tables = await ensureTables(s!.restaurantId!, r.tableCount);
  const nonce = Date.now(); // QR images are never cached, so a regenerated code shows up at once

  return (
    <main className="container stack">
      <div className="row spread no-print">
        <div>
          <h1>QR codes</h1>
          <div className="muted">
            Every table has its own secret QR code.{" "}
            {r.orderingEnabled ? "Customers can order from it." : "Ordering is off, so customers can only view the menu."}
            {" "}Menu address: {menuBaseUrl(r.slug)}
          </div>
        </div>
        <PrintButton />
      </div>
      <div className="qr-grid">
        <QrCard r={r} label="Menu (view only)" n={0} nonce={nonce} />
        {tables.map((t) => (
          <QrCard key={String(t._id)} r={r} label={`Table ${t.number}`} n={t.number} id={String(t._id)} nonce={nonce} />
        ))}
      </div>
    </main>
  );
}

function QrCard({
  r,
  label,
  n,
  id,
  nonce,
}: {
  r: { name: string; slug: string; brandColor: string; brandColor2?: string; orderingEnabled: boolean };
  label: string;
  n: number;
  id?: string;
  nonce: number;
}) {
  const gradId = `qrWave-${n}`;
  const cardStyle = { "--qr-accent": "#0e9f6e", "--qr-accent-2": "#0d2a1e" } as CSSProperties;

  return (
    <article className="qr-card" style={cardStyle}>
      <div className="qr-head">
        <svg className="qr-wave" viewBox="0 0 320 68" preserveAspectRatio="none" aria-hidden>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#17b26a" />
              <stop offset="100%" stopColor="#0d2a1e" />
            </linearGradient>
          </defs>
          <path d="M0,0 L320,0 L320,38 C255,66 190,62 120,54 C58,47 22,50 0,58 Z" fill={`url(#${gradId})`} />
        </svg>
        <div className="qr-head-in">
          {n > 0 ? (
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M7 3v10h10" />
              <path d="M7 11h9a2 2 0 0 1 2 2v8" />
              <path d="M7 13v8" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
          )}
          <span>{label}</span>
        </div>
      </div>

      <div className="qr-body">
        <div className="qr-frame">
          <span className="qr-c tl" aria-hidden />
          <span className="qr-c tr" aria-hidden />
          <span className="qr-c bl" aria-hidden />
          <span className="qr-c br" aria-hidden />
          <img src={`/api/admin/qr?table=${n}&v=${nonce}`} alt={label} />
        </div>

        <h2 className="qr-title">{label}</h2>
        <p className="qr-sub">
          {n > 0 && r.orderingEnabled ? `Scan to order from ${label}` : "Scan to view the menu"}
        </p>

        <div className="qr-actions no-print">
          <div className="qr-btns">
            <PrintCardButton />
            {id && <RegenerateButton id={id} />}
          </div>
          <a className="qr-dl" href={`/api/admin/qr?table=${n}&format=png`} download={`${r.slug}-${n || "menu"}.png`}>
            Download PNG
          </a>
        </div>
      </div>
    </article>
  );
}
