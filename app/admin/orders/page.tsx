"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { SkelOrders, SkelTable } from "@/components/Skeleton";
import { pick, rs } from "@/lib/i18n";
import { playOrderBeep } from "@/lib/sound";

type OrderItem = {
  name: Record<string, string>;
  imageUrl?: string;
  price: number;
  qty: number;
};

type O = {
  id: string;
  tableNumber: number;
  items: OrderItem[];
  total: number;
  customerName: string;
  note: string;
  status: string;
  rejectReason: string;
  paymentStatus: string;
  createdAt: string;
};

const LABEL: Record<string, string> = {
  pending: "Processing",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready",
  served: "Served",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: true });

const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - +new Date(iso)) / 60000));
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ${m % 60} min ago`;
};

const STATUS_TONE: Record<string, string> = {
  pending: "new",
  confirmed: "ok",
  preparing: "prep",
  ready: "ok",
  served: "ok",
  rejected: "off",
  cancelled: "off",
};

export default function OrdersPage() {
  const [view, setView] = useState<"active" | "today" | "history">("active");
  const [date, setDate] = useState("");
  const [histTotal, setHistTotal] = useState(0);
  const [orders, setOrders] = useState<O[]>([]);
  const [openCount, setOpenCount] = useState(0);
  const [cash, setCash] = useState({ total: 0, count: 0 });
  const [sound, setSound] = useState(false);
  const [err, setErr] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [pendingAction, setPendingAction] = useState<{ id: string; tableNumber: number; type: "reject" | "cancel" } | null>(null);
  const [reason, setReason] = useState("");
  const [busyId, setBusyId] = useState("");
  const seen = useRef<Set<string> | null>(null);
  const soundRef = useRef(false);
  const reqRef = useRef(0);
  soundRef.current = sound;

  useEffect(() => {
    try {
      if (localStorage.getItem("sm-order-sound") === "1") setSound(true);
    } catch {}
  }, []);

  const load = useCallback(async () => {
    const reqId = ++reqRef.current;
    try {
      const res = await fetch(`/api/admin/orders?view=${view}${view === "history" && date ? `&date=${date}` : ""}`, {
        cache: "no-store",
      });
      if (!res.ok || reqRef.current !== reqId) return;
      const d = await res.json();
      if (reqRef.current !== reqId) return;
      const pendingIds: string[] = d.orders.filter((o: O) => o.status === "pending").map((o: O) => o.id);
      if (seen.current && pendingIds.some((id) => !seen.current!.has(id)) && soundRef.current) playOrderBeep();
      seen.current = new Set(pendingIds.concat([...(seen.current || [])]));
      setOrders(d.orders);
      setOpenCount(typeof d.openCount === "number" ? d.openCount : d.orders.length);
      setCash(d.cashToday);
      setHistTotal(d.historyTotal || 0);
      setLoaded(true);
    } catch {
      // Ignore transient network errors during background polling; next interval retries.
    }
  }, [view, date]);

  useEffect(() => {
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [load]);

  async function act(id: string, action: string, reasonText?: string) {
    setErr("");
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, reason: reasonText }),
      });
      if (!res.ok) {
        const raw = await res.text().catch(() => "");
        let msg = "";
        try {
          msg = JSON.parse(raw)?.error || "";
        } catch {
          const clean = raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
          if (clean) msg = clean.slice(0, 140);
        }
        setErr(msg || `Failed (${res.status})`);
      }
      await load();
    } catch {
      setErr("Network error while updating order");
    } finally {
      setBusyId("");
    }
  }

  async function confirmPendingAction(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingAction) return;
    const { id, type } = pendingAction;
    const note = type === "reject" ? reason.trim() : undefined;
    setPendingAction(null);
    await act(id, type, note);
  }

  function switchView(next: "active" | "today" | "history") {
    if (next === view) return;
    setLoaded(false);
    setView(next);
  }

  const pending = orders.filter((o) => o.status === "pending").length;

  return (
    <main className="container stack">
      <div className="ord-head">
        <div className="ord-title-block">
          <div className="ord-banner-title">
            <span className="live-dot" />
            <h1>Live Orders</h1>
            {pending > 0 && <span className="ord-new-pill">{pending} new</span>}
          </div>
          <div className="ord-banner-sub">
            Updates every 4 seconds · Cash today: <b>{rs(cash.total)}</b> ({cash.count}{" "}
            {cash.count === 1 ? "order" : "orders"})
          </div>
        </div>

        <div className="ord-head-right">
          <div className="ord-tabs" role="tablist" aria-label="Order views">
            <button
              type="button"
              className={`ord-tab ${view === "active" ? "on" : ""}`}
              onClick={() => switchView("active")}
            >
              <span>Open</span>
              {openCount > 0 && <span className="ord-count">{openCount}</span>}
            </button>
            <button
              type="button"
              className={`ord-tab ${view === "today" ? "on" : ""}`}
              onClick={() => switchView("today")}
            >
              Today
            </button>
            <button
              type="button"
              className={`ord-tab ${view === "history" ? "on" : ""}`}
              onClick={() => switchView("history")}
            >
              History
            </button>
          </div>
          <button
            type="button"
            className={`ord-sound ${sound ? "sound-on" : ""}`}
            aria-label={sound ? "Sound on (click to mute)" : "Turn sound on"}
            title={sound ? "Sound on" : "Turn sound on"}
            aria-pressed={sound}
            onClick={() => {
              const next = !sound;
              setSound(next);
              try {
                localStorage.setItem("sm-order-sound", next ? "1" : "0");
              } catch {}
              if (next) playOrderBeep();
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden>
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              {sound ? (
                <>
                  <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                  <path d="M19 5a9 9 0 0 1 0 14" />
                </>
              ) : (
                <path d="M22 9l-6 6M16 9l6 6" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {view === "history" && (
        <div className="ord-hist-bar">
          <div className="ord-hist-left">
            <label className="ord-date-label">
              <svg viewBox="0 0 24 24" aria-hidden>
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
              <span>Select Date:</span>
              <input
                className="ord-date-input"
                type="date"
                value={date}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => {
                  setLoaded(false);
                  setDate(e.target.value);
                }}
              />
            </label>
            {date && (
              <button
                type="button"
                className="btn small ghost"
                onClick={() => {
                  setLoaded(false);
                  setDate("");
                }}
              >
                All days
              </button>
            )}
          </div>
          <div className="ord-hist-summary">
            <svg viewBox="0 0 24 24" aria-hidden>
              <rect x="5" y="4" width="14" height="17" rx="2" />
              <path d="M9 2h6v4H9zM9 11h6M9 15h4" />
            </svg>
            <span>
              {orders.length} {orders.length === 1 ? "order" : "orders"} · Total: <b>{rs(histTotal)}</b>
              {orders.length >= 200 ? " (latest 200)" : ""}
            </span>
          </div>
        </div>
      )}

      {err && <div className="err">{err}</div>}
      {!loaded && (view === "history" ? <div className="card"><SkelTable rows={6} /></div> : <SkelOrders />)}
      {loaded && orders.length === 0 && (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>
            {view === "history" ? "No past orders found." : `No ${view === "active" ? "open " : ""}orders right now.`}
          </p>
        </div>
      )}

      {loaded && orders.length > 0 && view === "history" ? (
        <div className="card scroll-x">
          <table className="tbl ord-hist-tbl">
            <thead>
              <tr>
                <th>Date &amp; time</th>
                <th>Table</th>
                <th>Items</th>
                <th>Status</th>
                <th>Payment</th>
                <th style={{ textAlign: "right" }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => {
                const isPaid = o.paymentStatus === "paid_cash";
                return (
                  <tr key={o.id}>
                    <td style={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{when(o.createdAt)}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <b>Table {o.tableNumber}</b>
                      {o.customerName && <div className="muted" style={{ fontSize: ".78rem" }}>{o.customerName}</div>}
                    </td>
                    <td>
                      <div className="ord-hist-items">
                        {o.items.map((i, k) => {
                          const title = pick(i.name, "en") || pick(i.name, "ta") || pick(i.name, "si");
                          return (
                            <span key={k}>
                              {k > 0 ? ", " : ""}
                              {i.qty} × {title}
                            </span>
                          );
                        })}
                      </div>
                      {o.note && <div className="muted" style={{ fontSize: ".78rem", marginTop: 2 }}>Note: {o.note}</div>}
                      {o.rejectReason && <div className="muted" style={{ fontSize: ".78rem", marginTop: 2 }}>Reason: {o.rejectReason}</div>}
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <span className={`ord-status ${STATUS_TONE[o.status] || "ok"}`}>
                        <i />
                        {LABEL[o.status] || o.status}
                      </span>
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <span className={`badge ${isPaid ? "active" : "off"}`}>{isPaid ? "Cash paid" : "Unpaid"}</span>
                    </td>
                    <td
                      style={{
                        textAlign: "right",
                        whiteSpace: "nowrap",
                        fontWeight: 800,
                        fontVariantNumeric: "tabular-nums",
                        color: isPaid ? "#0e9f6e" : "var(--ink)",
                      }}
                    >
                      {rs(o.total)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="ord-list">
        {orders.map((o) => {
          const isPending = o.status === "pending";
          const isProgress = ["confirmed", "preparing", "ready"].includes(o.status);
          const canPay = ["confirmed", "preparing", "ready", "served"].includes(o.status) && o.paymentStatus === "unpaid";
          const isPaid = o.paymentStatus === "paid_cash";
          const hasRightCol = isPending || isProgress || canPay || isPaid;
          const accent =
            o.status === "rejected" || o.status === "cancelled"
              ? "off"
              : o.status === "pending" || o.status === "preparing"
              ? "active"
              : "done";

          return (
            <div className={`ord-card ${accent} ${isPending ? "is-new" : ""}`} key={o.id}>
              <div className="ord-card-top">
                <div className="ord-meta">
                  <span className={`ord-table ${accent}`}>
                    <svg viewBox="0 0 24 24" aria-hidden>
                      <path d="M6 10l3-6h6l3 6" />
                      <path d="M3 10h18l-1.5 9h-15z" />
                      <path d="M9 14v2M12 14v2M15 14v2" />
                    </svg>
                    Table {o.tableNumber}
                  </span>
                  <span className="ord-sep" aria-hidden />
                  <span className="ord-time">
                    <svg viewBox="0 0 24 24" aria-hidden>
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7v5l3 2" />
                    </svg>
                    {view === "history" ? when(o.createdAt) : ago(o.createdAt)}
                  </span>
                </div>
                <span className={`ord-status ${STATUS_TONE[o.status] || "ok"}`}>
                  {o.status === "served" || o.status === "confirmed" || o.status === "ready" ? (
                    <svg viewBox="0 0 24 24" aria-hidden>
                      <circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" />
                      <path d="M8 12.2l2.5 2.5 5.5-5.5" stroke="#fff" strokeWidth="2.4" fill="none" />
                    </svg>
                  ) : (
                    <i />
                  )}
                  {LABEL[o.status] || o.status}
                </span>
              </div>

              <div className={`ord-card-body ${hasRightCol ? "" : "single"}`}>
                <div className="ord-items-col">
                  <div className="ord-items">
                    {o.items.map((i, k) => {
                      const title = pick(i.name, "en") || pick(i.name, "ta") || pick(i.name, "si");
                      return (
                        <div className="ord-item" key={k}>
                          <div className="ord-item-main">
                            <div className="ord-thumb">
                              {i.imageUrl ? (
                                <img src={i.imageUrl} alt={title} />
                              ) : (
                                <svg viewBox="0 0 24 24" aria-hidden>
                                  <path d="M3 16h18M5 16a7 7 0 0 1 14 0M12 9V6M9 6h6" />
                                </svg>
                              )}
                            </div>
                            <div className="ord-item-info">
                              <div className="ord-item-name">
                                <span className="ord-qty">{i.qty}×</span>
                                <span>{title}</span>
                              </div>
                            </div>
                          </div>
                          <div className="ord-item-price">{rs(i.price * i.qty)}</div>
                        </div>
                      );
                    })}
                  </div>

                  {(o.customerName || o.note) && (
                    <div className="ord-note">
                      {o.customerName && <b>{o.customerName}: </b>}
                      {o.note}
                    </div>
                  )}
                  {o.rejectReason && <div className="ord-note">Reason: {o.rejectReason}</div>}

                  {o.paymentStatus === "unpaid" && o.items.length > 1 && (
                    <div className="ord-total-row">
                      <span>Total:</span>
                      <b>{rs(o.total)}</b>
                    </div>
                  )}
                </div>

                {hasRightCol && (
                  <div className="ord-actions-col">
                    {isPending && (
                      <div className="ord-pending-row">
                        <button type="button" className="ord-confirm-btn" onClick={() => act(o.id, "confirm")}>
                          Confirm
                        </button>
                        <button
                          type="button"
                          className="ord-reject-btn"
                          disabled={busyId === o.id}
                          onClick={() => {
                            setReason("");
                            setPendingAction({ id: o.id, tableNumber: o.tableNumber, type: "reject" });
                          }}
                        >
                          Reject
                        </button>
                      </div>
                    )}

                    {isProgress && (
                      <div className="ord-steps-row">
                        <button
                          type="button"
                          className={`ord-step-btn ${o.status === "confirmed" ? "next" : "done"}`}
                          disabled={o.status !== "confirmed"}
                          onClick={() => act(o.id, "preparing")}
                        >
                          <svg viewBox="0 0 24 24" aria-hidden>
                            <path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6z" />
                            <path d="M6 17h12" />
                          </svg>
                          Preparing
                        </button>
                        <button
                          type="button"
                          className={`ord-step-btn ${o.status === "preparing" || o.status === "ready" ? "next" : ""}`}
                          disabled={!["preparing", "ready"].includes(o.status)}
                          onClick={() => act(o.id, "served")}
                        >
                          <svg viewBox="0 0 24 24" aria-hidden>
                            <path d="M3 17h18M5 17a7 7 0 0 1 14 0M12 10V7M10 7h4" />
                          </svg>
                          Served
                        </button>
                      </div>
                    )}

                    {canPay && (
                      <button type="button" className="ord-cash-btn" onClick={() => act(o.id, "cash_paid")}>
                        <svg viewBox="0 0 24 24" aria-hidden>
                          <rect x="2" y="6" width="20" height="12" rx="2" />
                          <circle cx="12" cy="12" r="2.2" />
                          <path d="M6 12h.01M18 12h.01" />
                        </svg>
                        <span>Cash received</span>
                        <svg className="ord-check-ic" viewBox="0 0 24 24" aria-hidden>
                          <circle cx="12" cy="12" r="9" fill="#0e9f6e" stroke="none" />
                          <path d="M8.5 12.2l2.3 2.3 4.7-4.8" stroke="#fff" strokeWidth="2.2" fill="none" />
                        </svg>
                      </button>
                    )}

                    {!canPay && isPaid && (
                      <div className="ord-cash-done">
                        <svg viewBox="0 0 24 24" aria-hidden>
                          <circle cx="12" cy="12" r="9" fill="#0e9f6e" stroke="none" />
                          <path d="M8.5 12.2l2.3 2.3 4.7-4.8" stroke="#fff" strokeWidth="2.2" fill="none" />
                        </svg>
                        <span>Cash received</span>
                      </div>
                    )}

                    {isProgress && (
                      <button
                        type="button"
                        className="ord-cancel-btn"
                        disabled={busyId === o.id}
                        onClick={() => {
                          setReason("");
                          setPendingAction({ id: o.id, tableNumber: o.tableNumber, type: "cancel" });
                        }}
                      >
                        <svg viewBox="0 0 24 24" aria-hidden>
                          <circle cx="12" cy="12" r="9" fill="#6b7280" stroke="none" />
                          <path d="M9.5 9.5l5 5M14.5 9.5l-5 5" stroke="#fff" strokeWidth="2" />
                        </svg>
                        <span>Cancel Order</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        </div>
      )}

      {pendingAction && (
        <div className="modal-back" onClick={() => setPendingAction(null)}>
          <form className="modal stack" onSubmit={confirmPendingAction} onClick={(e) => e.stopPropagation()}>
            <h2>{pendingAction.type === "reject" ? "Reject order" : "Cancel order"}</h2>
            <p className="muted">
              Table {pendingAction.tableNumber} ·{" "}
              {pendingAction.type === "reject"
                ? "Add an optional reason for the customer (for example: item finished)."
                : "This will cancel the active order."}
            </p>

            {pendingAction.type === "reject" && (
              <>
                <label className="field">
                  Reason (optional)
                  <input
                    className="input"
                    placeholder="e.g. Item finished"
                    maxLength={120}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    autoFocus
                  />
                </label>
                <div className="row" style={{ gap: 6 }}>
                  {["Item finished", "Kitchen busy", "Closing soon"].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className="btn small ghost"
                      onClick={() => setReason(preset)}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="row" style={{ justifyContent: "flex-end" }}>
              <button type="button" className="btn ghost" onClick={() => setPendingAction(null)}>
                Keep order
              </button>
              <button type="submit" className="btn danger" disabled={busyId === pendingAction.id}>
                {pendingAction.type === "reject" ? "Reject order" : "Cancel order"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
