import { getSession } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { Restaurant } from "@/lib/models";
import { ensureTables } from "@/lib/tables";
import { menuBaseUrl } from "@/lib/util";
import PrintButton from "./PrintButton";
import RegenerateButton from "./RegenerateButton";

export const dynamic = "force-dynamic";

export default async function QrPage() {
  const s = await getSession();
  await connectDB();
  const r = await Restaurant.findById(s!.restaurantId).lean<{ name: string; slug: string; tableCount: number; brandColor: string; orderingEnabled: boolean }>();
  if (!r) return null;
  const tables = await ensureTables(s!.restaurantId!, r.tableCount);
  const nonce = Date.now(); // QR images are never cached, so a regenerated code shows up at once

  return (
    <main className="container stack">
      <div className="row spread no-print">
        <div>
          <h1>QR codes</h1>
          <div className="muted">
            Every table has its own secret QR code. {r.orderingEnabled ? "Customers can order from it." : "Ordering is off, so customers can only view the menu."}
            {" "}Menu address: {menuBaseUrl(r.slug)}
          </div>
        </div>
        <PrintButton />
      </div>
      <style>{`@media print { .topbar, .no-print { display: none !important; } body { background: #fff; } .qr-grid { gap: 8px !important; } .qr-card { break-inside: avoid; } }`}</style>
      <div className="qr-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16 }}>
        <QrCard r={r} label="Menu (view only)" n={0} nonce={nonce} />
        {tables.map((t) => <QrCard key={String(t._id)} r={r} label={`Table ${t.number}`} n={t.number} id={String(t._id)} nonce={nonce} />)}
      </div>
    </main>
  );
}

function QrCard({ r, label, n, id, nonce }: { r: { name: string; slug: string; brandColor: string }; label: string; n: number; id?: string; nonce: number }) {
  return (
    <div className="card qr-card" style={{ textAlign: "center", borderColor: r.brandColor, borderWidth: 2 }}>
      <div style={{ fontWeight: 800, color: r.brandColor }}>{r.name}</div>
      <img src={`/api/admin/qr?table=${n}&v=${nonce}`} alt={label} style={{ width: "100%", maxWidth: 200, margin: "8px auto" }} />
      <div style={{ fontWeight: 800, fontSize: "1.1rem" }}>{label}</div>
      <div className="muted">Scan to see the menu · மெனுவைப் பார்க்க ஸ்கேன் செய்க</div>
      <div className="no-print row" style={{ justifyContent: "center", gap: 8, marginTop: 6 }}>
        <a className="muted" href={`/api/admin/qr?table=${n}&format=png`} download={`${r.slug}-${n || "menu"}.png`}>Download PNG</a>
        {id && <RegenerateButton id={id} />}
      </div>
    </div>
  );
}
