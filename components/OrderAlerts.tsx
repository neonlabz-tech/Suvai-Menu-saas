"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { playOrderBeep } from "@/lib/sound";

type O = { id: string; status: string; tableNumber: number; total: number };

/** Bell in the dashboard top bar: polls for new orders on every admin page. */
export default function OrderAlerts() {
  const path = usePathname();
  const [pending, setPending] = useState(0);
  const [toasts, setToasts] = useState<{ key: string; text: string }[]>([]);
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

  return (
    <>
      <a className={`oa-bell ${pending ? "on" : ""}`} href="/admin/orders" aria-label="Orders">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.700 21a2 2 0 0 1-3.400 0" /></svg>
        {pending > 0 && <em>{pending}</em>}
      </a>
      {perm === "default" && <button className="oa-enable" onClick={enable}>Enable alerts</button>}
      <div className="oa-toasts">
        {toasts.map((t) => (
          <a key={t.key} className="oa-toast" href="/admin/orders">
            <span>🔔</span><div><b>{t.text}</b><small>Tap to open orders</small></div>
          </a>
        ))}
      </div>
    </>
  );
}
