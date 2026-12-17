"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { SkelMenu } from "@/components/Skeleton";
import { UI, pick, rs } from "@/lib/i18n";
import LangSelect from "@/components/LangSelect";
import { findOrdersContext, removeOrderEverywhere } from "@/lib/clientOrders";
import type { Lang } from "@/lib/models";

type Data = {
  order: {
    createdAt: string;
    publicId: string;
    status: string;
    rejectReason: string;
    paymentStatus: string;
    tableNumber: number;
    total: number;
    items: { name: Record<string, string>; price: number; qty: number; status?: string }[];
  };
  restaurant: { name: string; slug: string; brandColor: string; brandColor2?: string; logoUrl: string; defaultLang: string; languages: string[]; phone: string; prepMinutes: number; kitchenVideoUrl: string } | null;
};
const ICON: Record<string, string> = { pending: "⏳", confirmed: "✅", preparing: "👨‍🍳", ready: "🛎️", served: "🍽️", rejected: "✖", cancelled: "✖" };
const SHORT: Record<Lang, string[]> = {
  en: ["Processing", "Confirmed", "Preparing", "Served"],
  ta: ["செயல்பாட்டில்", "உறுதி", "தயாராகிறது", "பரிமாறப்பட்டது"],
  si: ["සැකසෙමින්", "තහවුරු", "සූදානම් කරමින්", "පිළිගන්වා"],
};
const STEPS = ["pending", "confirmed", "preparing", "served"];

export default function OrderStatus({ params }: { params: { id: string } }) {
  const [data, setData] = useState<Data | null>(null);
  const [missing, setMissing] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  const langInit = useRef(false);
  const [now, setNow] = useState(Date.now());
  const [cancelling, setCancelling] = useState(false);
  const [cancelErr, setCancelErr] = useState("");
  const [tableToken, setTableToken] = useState("");
  const [siblingIds, setSiblingIds] = useState<string[]>([]);
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);

  useEffect(() => {
    const ctx = findOrdersContext(params.id);
    setTableToken(ctx.token);
    setSiblingIds(ctx.ids);
  }, [params.id]);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await fetch(`/api/public/orders/${params.id}`, { cache: "no-store" });
      if (res.status === 404) { setMissing(true); return null; }
      if (!res.ok) return null;
      const d: Data = await res.json();
      setData(d);
      if (d.order.status !== "pending") setCancelErr("");
      if (d.order.status === "cancelled" || d.order.status === "rejected" || d.order.paymentStatus === "paid_cash") {
        removeOrderEverywhere(params.id);
      }
      if (!langInit.current) {
        langInit.current = true;
        let l = (d.restaurant?.defaultLang || "en") as Lang;
        try { const s = localStorage.getItem(`sm-lang-${d.restaurant?.slug}`) as Lang | null; if (s) l = s; } catch {}
        setLang(l);
      }
      return d;
    } catch {
      return null;
    }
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
  const normalizedStatus = o.status === "ready" ? "preparing" : o.status;
  const idx = STEPS.indexOf(normalizedStatus);
  const bad = o.status === "rejected" || o.status === "cancelled";
  const total = Math.max(1, (r?.prepMinutes || 10)) * 60;
  const left = Math.max(0, total - Math.floor((now - +new Date(o.createdAt)) / 1000));
  const pct = idx >= 3 ? 1 : Math.min(1, 1 - left / total);
  const mm = String(Math.floor(left / 60)).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");
  const live = !bad && idx < 3;
  const R = 54, C = 2 * Math.PI * R;
  const langs = (r?.languages || ["en"]) as Lang[];

  return (
    <div className="m-wrap o-wrap" style={{ ["--brand" as any]: r?.brandColor || "#0E9F6E", ...(r?.brandColor2 ? { ["--brand2" as any]: r.brandColor2 } : {}) }}>
      <header className="m-head o-head">
        <div className="o-head-brand">
          {r?.logoUrl && <img className="m-logo" src={r.logoUrl} alt="" />}
          <div className="grow">
            <h1 className="m-name">{r?.name}</h1>
            <div className="m-sub">{t.table} {o.tableNumber}</div>
          </div>
        </div>
        <div className="o-head-right">
          <LangSelect
            className="rf-lang o-lang"
            langs={langs}
            value={lang}
            onChange={(l) => {
              setLang(l);
              try {
                localStorage.setItem(`sm-lang-${r?.slug}`, l);
              } catch {}
            }}
          />
        </div>
      </header>

      <div className="o-body">
        {siblingIds.length > 1 && (
          <div className="o-switcher" aria-label="Your active orders">
            {siblingIds.map((oid, i) => (
              <a
                key={oid}
                href={`/o/${oid}`}
                className={`o-switch-pill ${oid === params.id ? "on" : ""}`}
              >
                Order #{i + 1}
              </a>
            ))}
          </div>
        )}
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
          {r && (
            <a
              className="btn lg"
              href={tableToken ? `/t/${tableToken}` : `/m/${r.slug}`}
              onClick={(e) => {
                if (tableToken) return;
                e.preventDefault();
                history.length > 1 ? history.back() : (window.location.href = `/m/${r.slug}`);
              }}
            >
              {t.orderMore}
            </a>
          )}
          {o.status === "pending" && (
            <button type="button" className="o-cancel-btn" onClick={handleCancel} disabled={cancelling}>
              {cancelling ? t.cancelling : t.cancelOrder}
            </button>
          )}
          {cancelErr && <div className="err">{cancelErr}</div>}
        </div>

        <div className="card o-receipt">
          <div className="o-rec-head">
            <h2 className="o-rec-heading">{t.yourOrder}</h2>
            <span className="o-rec-table">
              {t.table} {o.tableNumber}
            </span>
          </div>

          <div className="o-lines">
            {o.items.map((i, k) => {
              const itemStatus = i.status || (o.status === "pending" ? "pending" : o.status);
              const itemLabel =
                itemStatus === "confirmed"
                  ? SHORT[lang][1]
                  : itemStatus === "preparing" || itemStatus === "ready"
                  ? SHORT[lang][2]
                  : itemStatus === "served"
                  ? SHORT[lang][3]
                  : SHORT[lang][0];
              const itemTone =
                itemStatus === "confirmed" || itemStatus === "ready" || itemStatus === "served"
                  ? "ok"
                  : itemStatus === "preparing"
                  ? "prep"
                  : "pend";

              return (
                <div className="o-line" key={k}>
                  <div className="o-line-left">
                    <span className="o-qty-pill">{i.qty}×</span>
                    <div className="o-line-info">
                      <span className="o-line-name">{pick(i.name, lang)}</span>
                      {!bad && <span className={`o-item-tag ${itemTone}`}>{itemLabel}</span>}
                    </div>
                  </div>
                  <b className="o-line-price">{rs(i.price * i.qty)}</b>
                </div>
              );
            })}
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
