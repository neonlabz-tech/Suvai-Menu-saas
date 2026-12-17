"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { playOrderBeep } from "@/lib/sound";

type O = { id: string; status: string; tableNumber: number; total: number };
type Toast = { key: string; text: string };
type AlertsCtx = {
  pending: number;
  perm: string;
  toasts: Toast[];
  enable: () => Promise<void>;
};

const OrderAlertsContext = createContext<AlertsCtx | null>(null);

function useOrderAlertsState(): AlertsCtx {
  const path = usePathname();
  const [pending, setPending] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [perm, setPerm] = useState<string>("default");
  const seen = useRef<Set<string> | null>(null);
  const baseTitle = useRef("");
  const pathRef = useRef(path);
  pathRef.current = path;

  useEffect(() => {
    baseTitle.current = document.title.replace(/^\(\d+\)\s*/, "");
    try { setPerm("Notification" in window ? Notification.permission : "unsupported"); } catch {}
  }, []);

  useEffect(() => {
    let stop = false;
    async function poll() {
      try {
        const res = await fetch("/api/admin/orders?view=active", { cache: "no-store" });
        if (!res.ok || stop) return;
        const list: O[] = (await res.json()).orders || [];
        const waiting = list.filter((o) => o.status === "pending");
        setPending(waiting.length);
        document.title = (waiting.length ? `(${waiting.length}) ` : "") + baseTitle.current;
        if (seen.current) {
          const fresh = waiting.filter((o) => !seen.current!.has(o.id));
          if (fresh.length) {
            if (!pathRef.current.startsWith("/admin/orders")) playOrderBeep();
            fresh.forEach((o) => {
              const text = `New order · Table ${o.tableNumber} · Rs. ${o.total}`;
              setToasts((t) => [...t, { key: o.id, text }]);
              setTimeout(() => setToasts((t) => t.filter((x) => x.key !== o.id)), 9000);
              try { if ("Notification" in window && Notification.permission === "granted") new Notification("New order", { body: text }); } catch {}
            });
          }
        }
        seen.current = new Set(waiting.map((o) => o.id).concat(Array.from(seen.current || [])));
      } catch {}
    }
    poll();
    const id = setInterval(poll, 5000);
    return () => { stop = true; clearInterval(id); };
  }, []);

  async function enable() {
    try { setPerm(await Notification.requestPermission()); } catch {}
    playOrderBeep();
  }

  return { pending, perm, toasts, enable };
}

/** Shared polling provider so desktop and mobile bells stay in sync with one poller. */
export function OrderAlertsProvider({ children }: { children: React.ReactNode }) {
  const value = useOrderAlertsState();
  return <OrderAlertsContext.Provider value={value}>{children}</OrderAlertsContext.Provider>;
}

/** Notification bell link showing pending order count. */
export function OrderAlertsBell({ className = "" }: { className?: string }) {
  const ctx = useContext(OrderAlertsContext);
  const pending = ctx?.pending ?? 0;
  return (
    <Link className={`oa-bell ${pending ? "on" : ""} ${className}`.trim()} href="/admin/orders" aria-label="Orders">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.700 21a2 2 0 0 1-3.400 0" /></svg>
      {pending > 0 && <em>{pending}</em>}
    </Link>
  );
}

/** Browser notification permission button shown on desktop when permission is default. */
export function OrderAlertsEnable() {
  const ctx = useContext(OrderAlertsContext);
  if (!ctx || ctx.perm !== "default") return null;
  return <button className="oa-enable" onClick={ctx.enable}>Enable alerts</button>;
}

/** Floating new-order toast stack. */
export function OrderAlertsToasts() {
  const ctx = useContext(OrderAlertsContext);
  if (!ctx) return null;
  return (
    <div className="oa-toasts">
      {ctx.toasts.map((t) => (
        <Link key={t.key} className="oa-toast" href="/admin/orders">
          <span>🔔</span><div><b>{t.text}</b><small>Tap to open orders</small></div>
        </Link>
      ))}
    </div>
  );
}

/** Bell in the dashboard top bar: polls for new orders on every admin page. */
export default function OrderAlerts() {
  return (
    <OrderAlertsProvider>
      <OrderAlertsBell />
      <OrderAlertsEnable />
      <OrderAlertsToasts />
    </OrderAlertsProvider>
  );
}
