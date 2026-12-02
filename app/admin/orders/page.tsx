"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { SkelOrders } from "@/components/Skeleton";
import { pick, rs } from "@/lib/i18n";

type O = {
  id: string; tableNumber: number; items: { name: Record<string, string>; price: number; qty: number }[]; total: number;
  customerName: string; note: string; status: string; rejectReason: string; paymentStatus: string; createdAt: string;
};
const LABEL: Record<string, string> = { pending: "New", confirmed: "Confirmed", preparing: "Preparing", ready: "Ready", served: "Served", rejected: "Rejected", cancelled: "Cancelled" };

function beep() {
  try {
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.25, 0.5].forEach((d) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination); o.frequency.value = 880; g.gain.value = 0.2;
      o.start(ctx.currentTime + d); o.stop(ctx.currentTime + d + 0.15);
    });
  } catch {}
}
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: true });
const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - +new Date(iso)) / 60000));
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ${m % 60} min ago`;
};

export default function OrdersPage() {
  const [view, setView] = useState<"active" | "today" | "history">("active")
  const [date, setDate] = useState("");
  const [histTotal, setHistTotal] = useState(0);
  const [orders, setOrders] = useState<O[]>([]);
  const [cash, setCash] = useState({ total: 0, count: 0 });
  const [sound, setSound] = useState(false);
  const [err, setErr] = useState("");
  const [loaded, setLoaded] = useState(false);
  const seen = useRef<Set<string> | null>(null);
  const soundRef = useRef(false);
  soundRef.current = sound;

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/orders?view=${view}${view === "history" && date ? `&date=${date}` : ""}`, { cache: "no-store" });
    if (!res.ok) return;
    const d = await res.json();
    const pendingIds: string[] = d.orders.filter((o: O) => o.status === "pending").map((o: O) => o.id);
    if (seen.current && pendingIds.some((id) => !seen.current!.has(id)) && soundRef.current) beep();
    seen.current = new Set(pendingIds.concat([...(seen.current || [])]));
    setOrders(d.orders); setCash(d.cashToday); setHistTotal(d.historyTotal || 0); setLoaded(true);
  }, [view, date]);

  useEffect(() => { load(); const t = setInterval(load, 4000); return () => clearInterval(t); }, [load]);

  async function act(id: string, action: string, reason?: string) {
    setErr("");
    const res = await fetch(`/api/admin/orders/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, reason }) });
    if (!res.ok) setErr((await res.json().catch(() => ({}))).error || "Failed");
    load();
  }

  const pending = orders.filter((o) => o.status === "pending").length;

  return (
    <main className="container stack">
      <div className="row spread">
        <div>
          <h1><span className="live-dot" style={{ marginRight: 10 }} />Live orders {pending > 0 && <span className="badge trial">{pending} new</span>}</h1>
          <div className="muted">Updates every 4 seconds. Cash received today: <b>{rs(cash.total)}</b> ({cash.count} orders)</div>
        </div>
        <div className="row">
          <button className={`btn small ${view === "active" ? "" : "ghost"}`} onClick={() => setView("active")}>Open</button>
          <button className={`btn small ${view === "today" ? "" : "ghost"}`} onClick={() => setView("today")}>Today</button>
          <button className={`btn small ${view === "history" ? "" : "ghost"}`} onClick={() => { setLoaded(false); setView("history"); }}>History</button>
          <button className={`btn small ${sound ? "" : "ghost"}`} onClick={() => { setSound(!sound); if (!sound) beep(); }}>
            {sound ? "Sound on" : "Turn sound on"}
          </button>
        </div>
      </div>
      {view === "history" && (
        <div className="card row spread">
          <div className="row">
            <label className="row" style={{ gap: 8 }}>Day <input className="input" type="date" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => { setLoaded(false); setDate(e.target.value); }} style={{ width: "auto" }} /></label>
            {date && <button className="btn small ghost" onClick={() => { setLoaded(false); setDate(""); }}>All days</button>}
          </div>
          <div className="muted">{orders.length} orders · Cash received: <b>{rs(histTotal)}</b>{orders.length >= 200 ? " (latest 200)" : ""}</div>
        </div>
      )}
      {err && <div className="err">{err}</div>}
      {!loaded && <SkelOrders />}
      {loaded && orders.length === 0 && <div className="card"><p className="muted">{view === "history" ? "No past orders found." : `No ${view === "active" ? "open " : ""}orders right now.`}</p></div>}

      <div className="grid2" style={{ alignItems: "start" }}>
        {orders.map((o) => (
          <div className={`card stack ${o.status === "pending" ? "pending-glow" : ""}`} key={o.id}>
            <div className="row spread">
              <div><b style={{ fontSize: "1.2rem" }}>Table {o.tableNumber}</b> <span className="muted">· {view === "history" ? when(o.createdAt) : ago(o.createdAt)}</span></div>
              <span className={`badge ${o.status === "pending" ? "trial" : o.status === "rejected" || o.status === "cancelled" ? "off" : "active"}`}>{LABEL[o.status]}</span>
            </div>
            <div>
              {o.items.map((i, k) => (
                <div className="row spread" key={k} style={{ flexWrap: "nowrap" }}>
                  <span>{i.qty} x {pick(i.name, "en") || pick(i.name, "ta")} {i.name.ta && i.name.en ? <span className="muted">({i.name.ta})</span> : null}</span>
                  <span>{rs(i.price * i.qty)}</span>
                </div>
              ))}
            </div>
            {(o.customerName || o.note) && <div className="muted">{o.customerName && <b>{o.customerName}. </b>}{o.note}</div>}
            <div className="row spread" style={{ borderTop: "1px solid var(--line)", paddingTop: 8 }}>
              <b>Total {rs(o.total)}</b>
              <span className={`badge ${o.paymentStatus === "paid_cash" ? "active" : "trial"}`}>{o.paymentStatus === "paid_cash" ? "Cash paid" : "Unpaid"}</span>
            </div>
            {o.rejectReason && <div className="muted">Reason: {o.rejectReason}</div>}

            <div className="row" style={{ gap: 6 }}>
              {o.status === "pending" && <>
                <button className="btn" onClick={() => act(o.id, "confirm")}>Confirm</button>
                <button className="btn danger" onClick={() => { const r = prompt("Reason (optional), for example: item finished"); if (r !== null) act(o.id, "reject", r); }}>Reject</button>
              </>}
              {o.status === "confirmed" && <button className="btn small" onClick={() => act(o.id, "preparing")}>Preparing</button>}
              {["confirmed", "preparing"].includes(o.status) && <button className="btn small" onClick={() => act(o.id, "ready")}>Ready</button>}
              {["confirmed", "preparing", "ready"].includes(o.status) && <button className="btn small" onClick={() => act(o.id, "served")}>Served</button>}
              {["confirmed", "preparing", "ready", "served"].includes(o.status) && o.paymentStatus === "unpaid" &&
                <button className="btn small" style={{ background: "var(--green)" }} onClick={() => act(o.id, "cash_paid")}>Cash received</button>}
              {["confirmed", "preparing", "ready"].includes(o.status) && <button className="btn small ghost" onClick={() => confirm("Cancel this order?") && act(o.id, "cancel")}>Cancel</button>}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
