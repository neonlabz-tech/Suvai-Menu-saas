"use client";
import { useCallback, useEffect, useRef, useState } from "react";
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
  const [cancelling, setCancelling] = useState(false);
  const [cancelErr, setCancelErr] = useState("");
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);

  const fetchOrder = useCallback(async () => {
    const res = await fetch(`/api/public/orders/${params.id}`, { cache: "no-store" });
    if (res.status === 404) { setMissing(true); return null; }
    if (!res.ok) return null;
    const d: Data = await res.json();
    setData(d);
    if (d.order.status !== "pending") setCancelErr("");
    if (d.order.status === "cancelled" || d.order.status === "rejected") {
      try {
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const k = localStorage.key(i);
          if (k && k.startsWith("sm-order-") && localStorage.getItem(k) === params.id) {
            localStorage.removeItem(k);
          }
        }
      } catch {}
    }
    if (!langInit.current) {
      langInit.current = true;
      let l = (d.restaurant?.defaultLang || "en") as Lang;
      try { const s = localStorage.getItem(`sm-lang-${d.restaurant?.slug}`) as Lang | null; if (s) l = s; } catch {}
      setLang(l);
    }
    return d;
  }, [params.id]);

  useEffect(() => {
    let stop = false;
    async function load() {
      const d = await fetchOrder();
      if (stop || !d) return;
    }
    load();
    const t = setInterval(load, 4000);
    return () => { stop = true; clearInterval(t); };
  }, [fetchOrder]);

  async function handleCancel() {
    if (cancelling || !confirm(UI[lang].cancelConfirm)) return;
    setCancelling(true);
    setCancelErr("");
    try {
      const res = await fetch(`/api/public/orders/${params.id}`, { method: "PATCH" });
      if (res.status === 409) {
        setCancelErr(UI[lang].cancelTooLate);
      } else if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setCancelErr(d.error || "Could not cancel order");
      }
      await fetchOrder();
    } catch {
      setCancelErr("Could not cancel order");
    }
    setCancelling(false);
  }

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
  const R = 54, C = 2 * Math.PI * R;
  const langs = (r?.languages || ["en"]) as Lang[];

  return (
    <div className="m-wrap" style={{ ["--brand" as any]: r?.brandColor || "#0E9F6E", ...(r?.brandColor2 ? { ["--brand2" as any]: r.brandColor2 } : {}) }}>
      <header className="m-head o-head">
        <div className="o-head-brand">
          {r?.logoUrl && <img className="m-logo" src={r.logoUrl} alt="" />}
          <div className="grow">
            <h1 className="m-name">{r?.name}</h1>
            <div className="m-sub">{t.table} {o.tableNumber}</div>
          </div>
        </div>
        <div className="o-head-right">
          {langs.length > 1 && (
            <select
              className="rf-lang o-lang"
              value={lang}
              onChange={(e) => {
                const l = e.target.value as Lang;
                setLang(l);
                try {
                  localStorage.setItem(`sm-lang-${r?.slug}`, l);
                } catch {}
              }}
              aria-label="Language"
            >
              {langs.map((l) => (
                <option key={l} value={l}>
                  {LANG_LABEL[l]}
                </option>
              ))}
            </select>
          )}
        </div>
      </header>

      <div className="o-body">
        <div className="o-left">
          <div className={`card o-status ${bad ? "bad" : ""}`}>
            {!bad && r?.kitchenVideoUrl && idx < 3 && (
              <video className="o-video" src={r.kitchenVideoUrl} autoPlay loop muted playsInline />
            )}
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
          {o.status === "pending" && (
            <button type="button" className="o-cancel-btn" onClick={handleCancel} disabled={cancelling}>
              {cancelling ? t.cancelling : t.cancelOrder}
            </button>
          )}
          {cancelErr && <div className="err">{cancelErr}</div>}
        </div>

        <div className="card o-receipt">
          <div className="o-rec-head">
            <div className="o-rec-title">
              <div className="o-rec-ic" aria-hidden>
                <svg viewBox="0 0 24 24">
                  <path d="M6 2h12v20l-3-2-3 2-3-2-3 2z" />
                  <path d="M9 8h6M9 12h6M9 16h4" />
                </svg>
              </div>
              <div>
                <h2>{t.yourOrder}</h2>
                <small>
                  {o.items.reduce((s, it) => s + it.qty, 0)} {t.dishes}
                </small>
              </div>
            </div>
            <span className="o-rec-table">
              {t.table} {o.tableNumber}
            </span>
          </div>

          <div className="o-lines">
            {o.items.map((i, k) => (
              <div className="o-line" key={k}>
                <div className="o-line-left">
                  <span className="o-qty-pill">{i.qty}×</span>
                  <span className="o-line-name">{pick(i.name, lang)}</span>
                </div>
                <b className="o-line-price">{rs(i.price * i.qty)}</b>
              </div>
            ))}
          </div>

          <div className="o-total-box">
            <span>{t.total}</span>
            <b className="price">{rs(o.total)}</b>
          </div>

          {!bad && (
            <div className={`o-pay-banner ${o.paymentStatus === "paid_cash" ? "paid" : "unpaid"}`}>
              <svg viewBox="0 0 24 24" aria-hidden>
                {o.paymentStatus === "paid_cash" ? (
                  <>
                    <circle cx="12" cy="12" r="9" />
                    <path d="M8.5 12.2l2.3 2.3 4.7-4.8" />
                  </>
                ) : (
                  <>
                    <rect x="2" y="6" width="20" height="12" rx="2" />
                    <circle cx="12" cy="12" r="2.2" />
                    <path d="M6 12h.01M18 12h.01" />
                  </>
                )}
              </svg>
              <span>{o.paymentStatus === "paid_cash" ? t.paid : t.unpaid}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
