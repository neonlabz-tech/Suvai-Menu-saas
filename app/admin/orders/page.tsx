"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SkelOrders, SkelTable } from "@/components/Skeleton";
import { pick, rs } from "@/lib/i18n";
import { playOrderBeep } from "@/lib/sound";

type OrderItem = {
  name: Record<string, string>;
  imageUrl?: string;
  price: number;
  qty: number;
  status?: string;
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

type GroupedItem = {
  orderId: string;
  itemIndex: number;
  orderStatus: string;
  paymentStatus: string;
  itemStatus: string;
  item: OrderItem;
};

type TableGroup = {
  key: string;
  tableNumber: number;
  orders: O[];
  items: GroupedItem[];
  latestAt: string;
  total: number;
  pendingOrderIds: string[];
  confirmedOrderIds: string[];
  preparingOrderIds: string[];
  unpaidAcceptedIds: string[];
  activeProgressIds: string[];
  notes: string[];
  rejectReasons: string[];
  isPaid: boolean;
  isClosed: boolean;
  primaryStatus: string;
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

function groupOrdersByTable(orders: O[]): TableGroup[] {
  const groups = new Map<string, O[]>();

  for (const o of orders) {
    const isClosed = ["rejected", "cancelled"].includes(o.status) || o.paymentStatus === "paid_cash";
    const key = isClosed ? `closed-${o.id}` : `table-${o.tableNumber}`;
    const list = groups.get(key);
    if (list) list.push(o);
    else groups.set(key, [o]);
  }

  return Array.from(groups.entries()).map(([key, list]) => {
    const sorted = [...list].sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
    const latestAt = list.reduce((max, o) => (+new Date(o.createdAt) > +new Date(max) ? o.createdAt : max), list[0].createdAt);

    const items: GroupedItem[] = [];
    const notes: string[] = [];
    const rejectReasons: string[] = [];

    for (const o of sorted) {
      if (o.customerName || o.note) {
        const line = o.customerName ? `${o.customerName}: ${o.note}`.trim() : o.note;
        if (line && !notes.includes(line)) notes.push(line);
      }
      if (o.rejectReason && !rejectReasons.includes(o.rejectReason)) {
        rejectReasons.push(o.rejectReason);
      }
      o.items.forEach((item, itemIndex) => {
        const itemStatus =
          o.status === "pending" ? (item.status === "confirmed" ? "confirmed" : "pending") : o.status;
        items.push({
          orderId: o.id,
          itemIndex,
          orderStatus: o.status,
          paymentStatus: o.paymentStatus,
          itemStatus,
          item,
        });
      });
    }

    const pendingOrderIds = sorted.filter((o) => o.status === "pending").map((o) => o.id);
    const confirmedOrderIds = sorted.filter((o) => o.status === "confirmed").map((o) => o.id);
    const preparingOrderIds = sorted.filter((o) => ["preparing", "ready"].includes(o.status)).map((o) => o.id);
    const activeProgressIds = sorted
      .filter((o) => ["confirmed", "preparing", "ready"].includes(o.status))
      .map((o) => o.id);
    const unpaidAcceptedIds = sorted
      .filter((o) => ["confirmed", "preparing", "ready", "served"].includes(o.status) && o.paymentStatus === "unpaid")
      .map((o) => o.id);

    const isPaid = sorted.every((o) => o.paymentStatus === "paid_cash");
    const isClosed = sorted.every((o) => ["rejected", "cancelled"].includes(o.status));
    const total = sorted.reduce((sum, o) => sum + o.total, 0);

    let primaryStatus = sorted[0].status;
    if (pendingOrderIds.length > 0) primaryStatus = "pending";
    else if (preparingOrderIds.length > 0) primaryStatus = "preparing";
    else if (confirmedOrderIds.length > 0) primaryStatus = "confirmed";
    else if (sorted.some((o) => o.status === "served")) primaryStatus = "served";

    return {
      key,
      tableNumber: sorted[0].tableNumber,
      orders: sorted,
      items,
      latestAt,
      total,
      pendingOrderIds,
      confirmedOrderIds,
      preparingOrderIds,
      unpaidAcceptedIds,
      activeProgressIds,
      notes,
      rejectReasons,
      isPaid,
      isClosed,
      primaryStatus,
    };
  });
}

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
  const [pendingAction, setPendingAction] = useState<{ ids: string[]; tableNumber: number; type: "reject" | "cancel" } | null>(null);
  const [reason, setReason] = useState("");
  const [busyKey, setBusyKey] = useState("");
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

  async function patchOrder(id: string, body: Record<string, unknown>) {
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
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
      throw new Error(msg || `Failed (${res.status})`);
    }
  }

  async function actBatch(ids: string[], action: string, busyToken: string, reasonText?: string) {
    if (!ids.length) return;
    setErr("");
    setBusyKey(busyToken);
    try {
      for (const id of ids) {
        await patchOrder(id, { action, reason: reasonText });
      }
      await load();
    } catch (e: any) {
      setErr(e?.message || "Network error while updating order");
      await load();
    } finally {
      setBusyKey("");
    }
  }

  async function actItem(orderId: string, itemIndex: number, action: "confirm_item") {
    const key = `${orderId}:${itemIndex}:${action}`;
    setErr("");
    setBusyKey(key);
    try {
      await patchOrder(orderId, { action, itemIndex });
      await load();
    } catch (e: any) {
      setErr(e?.message || "Network error while updating item");
      await load();
    } finally {
      setBusyKey("");
    }
  }

  async function confirmPendingAction(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingAction) return;
    const { ids, type } = pendingAction;
    const note = type === "reject" ? reason.trim() : undefined;
    setPendingAction(null);
    await actBatch(ids, type, `modal-${ids[0]}`, note);
  }

  function switchView(next: "active" | "today" | "history") {
    if (next === view) return;
    setLoaded(false);
    setView(next);
  }

  const pending = orders.filter((o) => o.status === "pending").length;
  const tableGroups = useMemo(() => groupOrdersByTable(orders), [orders]);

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
        <div className="ord-list ord-grid">
          {tableGroups.map((g) => {
            const hasPending = g.pendingOrderIds.length > 0;
            const hasProgress = g.activeProgressIds.length > 0;
            const canPay = g.unpaidAcceptedIds.length > 0;
            const totalUnits = g.items.reduce((s, it) => s + it.item.qty, 0);
            const accent = g.isClosed
              ? "off"
              : hasPending || g.preparingOrderIds.length > 0
              ? "active"
              : "done";

            return (
              <div className={`ord-card ord-grid-card ${accent} ${hasPending ? "is-new" : ""}`} key={g.key}>
                <div className="ord-card-top">
                  <div className="ord-meta">
                    <span className={`ord-table ${accent}`}>
                      <svg viewBox="0 0 24 24" aria-hidden>
                        <path d="M6 10l3-6h6l3 6" />
                        <path d="M3 10h18l-1.5 9h-15z" />
                        <path d="M9 14v2M12 14v2M15 14v2" />
                      </svg>
                      Table {g.tableNumber}
                    </span>
                    <span className="ord-sep" aria-hidden />
                    <span className="ord-time">
                      <svg viewBox="0 0 24 24" aria-hidden>
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                      {ago(g.latestAt)}
                    </span>
                  </div>
                  <span className={`ord-status ${STATUS_TONE[g.primaryStatus] || "ok"}`}>
                    {["served", "confirmed", "ready"].includes(g.primaryStatus) ? (
                      <svg viewBox="0 0 24 24" aria-hidden>
                        <circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" />
                        <path d="M8 12.2l2.5 2.5 5.5-5.5" stroke="#fff" strokeWidth="2.4" fill="none" />
                      </svg>
                    ) : (
                      <i />
                    )}
                    {LABEL[g.primaryStatus] || g.primaryStatus}
                  </span>
                </div>

                <div className="ord-grid-body">
                  <div className="ord-items">
                    {g.items.map((entry) => {
                      const title =
                        pick(entry.item.name, "en") || pick(entry.item.name, "ta") || pick(entry.item.name, "si");
                      const isItemPending = entry.itemStatus === "pending";
                      const isItemBusy = busyKey === `${entry.orderId}:${entry.itemIndex}:confirm_item`;

                      return (
                        <div className="ord-item ord-grid-item" key={`${entry.orderId}-${entry.itemIndex}`}>
                          <div className="ord-item-main">
                            <div className="ord-thumb">
                              {entry.item.imageUrl ? (
                                <img src={entry.item.imageUrl} alt={title} />
                              ) : (
                                <svg viewBox="0 0 24 24" aria-hidden>
                                  <path d="M3 16h18M5 16a7 7 0 0 1 14 0M12 9V6M9 6h6" />
                                </svg>
                              )}
                            </div>
                            <div className="ord-item-info">
                              <div className="ord-item-name">
                                <span className="ord-qty">{entry.item.qty}×</span>
                                <span>{title}</span>
                              </div>
                              <div className="ord-item-sub">
                                <span className="ord-item-price">{rs(entry.item.price * entry.item.qty)}</span>
                                {!isItemPending && !g.isClosed && (
                                  <span className={`ord-item-tag ${STATUS_TONE[entry.itemStatus] || "ok"}`}>
                                    {LABEL[entry.itemStatus] || entry.itemStatus}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {isItemPending && (
                            <div className="ord-item-acts">
                              <button
                                type="button"
                                className="ord-item-btn confirm"
                                disabled={isItemBusy || !!busyKey}
                                onClick={() => actItem(entry.orderId, entry.itemIndex, "confirm_item")}
                                title="Confirm item"
                              >
                                Confirm
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {g.notes.map((n, idx) => (
                    <div className="ord-note" key={idx}>
                      {n}
                    </div>
                  ))}
                  {g.rejectReasons.map((r, idx) => (
                    <div className="ord-note" key={`r-${idx}`}>
                      Reason: {r}
                    </div>
                  ))}
                </div>

                <div className="ord-grid-foot">
                  <div className="ord-total-row">
                    <span>
                      Total ({totalUnits} {totalUnits === 1 ? "item" : "items"})
                      {g.isPaid && <span className="ord-paid-pill">Paid</span>}
                    </span>
                    <b>{rs(g.total)}</b>
                  </div>

                  {(hasPending || hasProgress || canPay || g.isPaid) && (
                    <div className="ord-grid-actions">
                      {hasPending && (
                        <div className="ord-pending-row">
                          <button
                            type="button"
                            className="ord-confirm-btn"
                            disabled={!!busyKey}
                            onClick={() => actBatch(g.pendingOrderIds, "confirm", `${g.key}-confirm`)}
                          >
                            {g.pendingOrderIds.length > 1 ? "Confirm all" : "Confirm"}
                          </button>
                          <button
                            type="button"
                            className="ord-reject-btn"
                            disabled={!!busyKey}
                            onClick={() => {
                              setReason("");
                              setPendingAction({
                                ids: g.pendingOrderIds,
                                tableNumber: g.tableNumber,
                                type: "reject",
                              });
                            }}
                          >
                            Reject
                          </button>
                        </div>
                      )}

                      {hasProgress && (
                        <div className="ord-steps-row">
                          <button
                            type="button"
                            className={`ord-step-btn ${g.confirmedOrderIds.length > 0 && !g.isPaid ? "next" : g.confirmedOrderIds.length === 0 ? "done" : ""}`}
                            disabled={g.confirmedOrderIds.length === 0 || !!busyKey}
                            onClick={() => actBatch(g.confirmedOrderIds, "preparing", `${g.key}-prep`)}
                          >
                            <svg viewBox="0 0 24 24" aria-hidden>
                              <path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6z" />
                              <path d="M6 17h12" />
                            </svg>
                            Preparing
                          </button>
                          <button
                            type="button"
                            className={`ord-step-btn ${g.preparingOrderIds.length > 0 || (g.isPaid && hasProgress) ? "next" : ""}`}
                            disabled={g.activeProgressIds.length === 0 || !!busyKey}
                            onClick={() => actBatch(g.activeProgressIds, "served", `${g.key}-served`)}
                          >
                            <svg viewBox="0 0 24 24" aria-hidden>
                              <path d="M3 17h18M5 17a7 7 0 0 1 14 0M12 10V7M10 7h4" />
                            </svg>
                            Served
                          </button>
                        </div>
                      )}

                      {canPay && (
                        <button
                          type="button"
                          className="ord-cash-btn"
                          disabled={!!busyKey}
                          onClick={() => actBatch(g.unpaidAcceptedIds, "cash_paid", `${g.key}-cash`)}
                        >
                          <svg viewBox="0 0 24 24" aria-hidden>
                            <rect x="2" y="6" width="20" height="12" rx="2" />
                            <circle cx="12" cy="12" r="2.2" />
                            <path d="M6 12h.01M18 12h.01" />
                          </svg>
                          <span>{busyKey === `${g.key}-cash` ? "Saving..." : "Mark cash received"}</span>
                        </button>
                      )}

                      {!canPay && g.isPaid && (
                        <div className="ord-cash-done" role="status">
                          <svg viewBox="0 0 24 24" aria-hidden>
                            <circle cx="12" cy="12" r="9" fill="#0e9f6e" stroke="none" />
                            <path d="M8.5 12.2l2.3 2.3 4.7-4.8" stroke="#fff" strokeWidth="2.2" fill="none" />
                          </svg>
                          <span>
                            Paid in cash
                            {hasProgress && <small> · Tap Served to finish</small>}
                          </span>
                        </div>
                      )}

                      {hasProgress && !g.isPaid && (
                        <button
                          type="button"
                          className="ord-cancel-btn"
                          disabled={!!busyKey}
                          onClick={() => {
                            setReason("");
                            setPendingAction({
                              ids: g.activeProgressIds,
                              tableNumber: g.tableNumber,
                              type: "cancel",
                            });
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
              <button type="submit" className="btn danger" disabled={!!busyKey}>
                {pendingAction.type === "reject" ? "Reject order" : "Cancel order"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
