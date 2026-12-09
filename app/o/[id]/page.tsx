"use client";
import { useEffect, useRef, useState } from "react";
import { SkelMenu } from "@/components/Skeleton";
import { UI, LANG_LABEL, pick, rs } from "@/lib/i18n";
import type { Lang } from "@/lib/models";

type Data = {
  order: { createdAt: string; publicId: string; status: string; rejectReason: string; paymentStatus: string; tableNumber: number; total: number; items: { name: Record<string, string>; price: number; qty: number }[] };
  restaurant: { name: string; slug: string; brandColor: string; brandColor2?: string; logoUrl: string; defaultLang: string; languages: string[]; phone: string; prepMinutes: number; kitchenVideoUrl: string } | null;
};
const ICON: Record<string, string> = { pending: "⏳", confirmed: "✅", preparing: "👨‍🍳", ready: "🛎️", served: "🍽️", rejected: "✖", cancelled: "✖" };
const SHORT: Record<Lang, string[]> = {
  en: ["Sent", "Confirmed", "Preparing", "Ready", "Served", "Paid"],
  ta: ["அனுப்பியது", "உறுதி", "தயாராகிறது", "தயார்", "பரிமாறப்பட்டது", "பணம் செலுத்தியது"],
  si: ["යැවුවා", "තහවුරු", "සූදානම් කරමින්", "සූදානම්", "පිළිගන්වා", "ගෙවා ඇත"],
};
const STEPS = ["pending", "confirmed", "preparing", "ready", "served", "paid"];

export default function OrderStatus({ params }: { params: { id: string } }) {
  const [data, setData] = useState<Data | null>(null);
  const [missing, setMissing] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  const langInit = useRef(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);

  useEffect(() => {
    let stop = false;
    async function load() {
      const res = await fetch(`/api/public/orders/${params.id}`, { cache: "no-store" });
      if (stop) return;
      if (res.status === 404) return setMissing(true);
      if (res.ok) {
        const d: Data = await res.json();
        setData(d);
        if (!langInit.current) {
          langInit.current = true;
          let l = (d.restaurant?.defaultLang || "en") as Lang;
          try { const s = localStorage.getItem(`sm-lang-${d.restaurant?.slug}`) as Lang | null; if (s) l = s; } catch {}
          setLang(l);
        }
      }
    }
    load();
    const t = setInterval(load, 4000);
    return () => { stop = true; clearInterval(t); };
  }, [params.id]);

  if (missing) return <main className="container" style={{ textAlign: "center", paddingTop: 80 }}><h1>Order not found</h1></main>;
  if (!data) return <SkelMenu />;

  const { order: o, restaurant: r } = data;
  const t = UI[lang];
  const idx = o.status === "served" && o.paymentStatus === "paid_cash" ? 5 : STEPS.indexOf(o.status);
  const bad = o.status === "rejected" || o.status === "cancelled";
  const total = Math.max(1, (r?.prepMinutes || 10)) * 60;
  const left = Math.max(0, total - Math.floor((now - +new Date(o.createdAt)) / 1000));
  const pct = idx >= 3 ? 1 : Math.min(1, 1 - left / total);
  const mm = String(Math.floor(left / 60)).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");
  const live = !bad && idx < 3;
  const code = (o.publicId || "").slice(-4).toUpperCase();
  const R = 54, C = 2 * Math.PI * R;
  const langs = (r?.languages || ["en"]) as Lang[];

  return (
    <div className="m-wrap" style={{ ["--brand" as any]: r?.brandColor || "#0E9F6E", ...(r?.brandColor2 ? { ["--brand2" as any]: r.brandColor2 } : {}) }}>
      <header className="m-head">
        <div className="row">
          {r?.logoUrl && <img className="m-logo" src={r.logoUrl} alt="" />}
          <div>
            <h1 className="m-name">{r?.name}</h1>
            <div className="m-sub">{t.table} {o.tableNumber}</div>
          </div>
        </div>
        {langs.length > 1 && (
          <div className="langs">
            {langs.map((l) => <button key={l} className={l === lang ? "on" : ""} onClick={() => { setLang(l); try { localStorage.setItem(`sm-lang-${r?.slug}`, l); } catch {} }}>{LANG_LABEL[l]}</button>)}
          </div>
        )}
      </header>

      <div className="o-body">
        <div className="o-left">
          <div className={`card o-status ${bad ? "bad" : ""}`}>
            {!bad && r?.kitchenVideoUrl && idx < 3 && (
              <video className="o-video" src={r.kitchenVideoUrl} autoPlay loop muted playsInline />
            )}
            {!bad && code && <div className="o-code">#{code}</div>}
            {!bad ? (
              <div className={`o-ring ${live ? "live" : "done"}`}>
                <svg viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r={R} className="bg" />
                  <circle cx="60" cy="60" r={R} className="fg" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} />
                </svg>
                <div className="o-ring-in">
                  <span className="o-emoji">{ICON[o.status] || "•"}</span>
                  {live && <b>{left > 0 ? `${mm}:${ss}` : "…"}</b>}
                </div>
              </div>
            ) : <div className="o-icon">{ICON[o.status] || "•"}</div>}
            <div className="o-title">{t["s_" + o.status]}</div>
            {o.status === "rejected" && o.rejectReason && <div className="muted">{t.reason}: {o.rejectReason}</div>}
            {!bad && (
              <div className="o-steps">
                {STEPS.map((st, i) => (
                  <div key={st} className={`o-step ${i < idx ? "done" : ""} ${i === idx ? "now" : ""}`}>
                    <i />
                    <span>{SHORT[lang][i]}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="muted o-live"><span className="live-dot" /> {t.updating}</div>
          </div>
          {r && <a className="btn lg" href={`/m/${r.slug}`} onClick={(e) => { e.preventDefault(); history.length > 1 ? history.back() : (window.location.href = `/m/${r.slug}`); }}>{t.orderMore}</a>}
        </div>

        <div className="card o-receipt">
          <div className="row spread" style={{ marginBottom: 6 }}>
            <h2 style={{ margin: 0 }}>{t.yourOrder}</h2>
            <span className="badge">{t.table} {o.tableNumber}</span>
          </div>
          <div className="o-lines">
            {o.items.map((i, k) => (
              <div className="row spread" key={k} style={{ flexWrap: "nowrap" }}>
                <span><b className="o-qty">{i.qty}×</b> {pick(i.name, lang)}</span><b>{rs(i.price * i.qty)}</b>
              </div>
            ))}
          </div>
          <div className="row spread o-total">
            <b>{t.total}</b><b className="price">{rs(o.total)}</b>
          </div>
          {!bad && (
            <div className={o.paymentStatus === "paid_cash" ? "ok" : "err"} style={o.paymentStatus === "paid_cash" ? {} : { background: "#fff1d6", color: "#8a5a00" }}>
              {o.paymentStatus === "paid_cash" ? t.paid : t.unpaid}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
