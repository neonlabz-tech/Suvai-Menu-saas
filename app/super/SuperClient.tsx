"use client";
import { useEffect, useState } from "react";
import { SkelTable } from "@/components/Skeleton";

type R = {
  id: string; name: string; slug: string; status: "trial" | "active" | "suspended"; plan: string; city: string;
  phone: string; address?: string; trialEndsAt?: string; paidUntil?: string; orderingEnabled: boolean; items: number; adminEmail: string; url: string;
};

const fmt = (d?: string) => (d ? new Date(d).toLocaleDateString("en-GB") : "-");
const empty = { name: "", slug: "", adminEmail: "", adminPassword: "", phone: "", address: "", city: "Jaffna", plan: "starter" };

export default function SuperClient() {
  const [list, setList] = useState<R[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ ...empty });
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<(R & { adminEmail: string }) | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/super/restaurants");
    if (res.ok) setList((await res.json()).restaurants);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const res = await fetch("/api/super/restaurants", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setErr(d.error || "Could not create");
    setMsg(`Created. Menu address: ${d.url}  |  Admin login: ${form.adminEmail}`);
    setForm({ ...empty }); setShowNew(false); load();
  }

  async function patch(id: string, body: object) {
    setMsg(""); setErr("");
    const res = await fetch(`/api/super/restaurants/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) setErr(d.error || "Update failed"); else load();
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!edit) return;
    setBusy(true); setErr("");
    const res = await fetch(`/api/super/restaurants/${edit.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: edit.name, phone: edit.phone, city: edit.city, address: edit.address || "", adminEmail: edit.adminEmail }) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setErr(d.error || "Update failed");
    setEdit(null); setMsg("Saved."); load();
  }

  async function remove(r: R) {
    if (!confirm(`Delete "${r.name}" and ALL its menu data? This cannot be undone.`)) return;
    const res = await fetch(`/api/super/restaurants/${r.id}`, { method: "DELETE" });
    if (res.ok) load(); else setErr("Delete failed");
  }

  const f = (k: keyof typeof empty) => ({ value: form[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value }) });

  const counts = {
    total: list.length,
    trial: list.filter((r) => r.status === "trial").length,
    active: list.filter((r) => r.status === "active").length,
    suspended: list.filter((r) => r.status === "suspended").length,
  };

  return (
    <main className="container stack">
      <div className="row spread">
        <h1>Restaurants</h1>
        <button className="btn" onClick={() => setShowNew(true)}>+ Onboard restaurant</button>
      </div>

      <div className="grid3 stats4">
        {([["Total", counts.total], ["On trial", counts.trial], ["Paying", counts.active], ["Suspended", counts.suspended]] as const).map(([k, v]) => (
          <div className="card stat" key={k}><div className="muted">{k}</div><div className="num">{v}</div></div>
        ))}
      </div>

      {msg && <div className="ok">{msg}</div>}
      {err && <div className="err">{err}</div>}

      <div className="card scroll-x">
        {loading ? <SkelTable /> : list.length === 0 ? (
          <p className="muted">No restaurants yet. Click "Onboard restaurant" after meeting the owner.</p>
        ) : (
          <table className="tbl">
            <thead><tr><th>Restaurant</th><th>Menu address</th><th>Status</th><th>Plan</th><th>Ordering</th><th>Trial ends</th><th>Paid until</th><th>Items</th><th>Actions</th></tr></thead>
            <tbody>
              {list.map((r) => (
                <tr key={r.id}>
                  <td><b>{r.name}</b><div className="muted" style={{ fontSize: ".8rem", marginTop: 2 }}>{r.adminEmail}</div></td>
                  <td style={{ whiteSpace: "nowrap" }}><a className="tbl-link" href={r.url} target="_blank" rel="noreferrer">{r.slug}</a></td>
                  <td style={{ whiteSpace: "nowrap" }}><span className={`badge ${r.status}`}>{r.status}</span></td>
                  <td>
                    <select className="input tbl-select" value={r.plan} onChange={(e) => patch(r.id, { plan: e.target.value })}>
                      <option value="starter">Starter</option><option value="growth">Growth</option><option value="pro">Pro</option>
                    </select>
                  </td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <label className="row" style={{ gap: 6, flexWrap: "nowrap", fontSize: ".85rem", cursor: "pointer" }}>
                      <input type="checkbox" checked={r.orderingEnabled} onChange={(e) => patch(r.id, { orderingEnabled: e.target.checked })} />
                      {r.orderingEnabled ? "On" : "Off"}
                    </label>
                  </td>
                  <td style={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{fmt(r.trialEndsAt)}</td>
                  <td style={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{fmt(r.paidUntil)}</td>
                  <td style={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{r.items}</td>
                  <td>
                    <div className="act-wrap">
                      {r.status !== "active" ? (
                        <button className="btn small" onClick={() => {
                          const d = new Date(); d.setMonth(d.getMonth() + 1);
                          patch(r.id, { status: "active", paidUntil: d.toISOString() });
                        }}>Mark paid</button>
                      ) : (
                        <button className="btn small ghost" onClick={() => {
                          const base = r.paidUntil && new Date(r.paidUntil) > new Date() ? new Date(r.paidUntil) : new Date();
                          base.setMonth(base.getMonth() + 1);
                          patch(r.id, { paidUntil: base.toISOString() });
                        }}>+1 month</button>
                      )}
                      <button className="btn small ghost" onClick={() => { setErr(""); setEdit({ ...r }); }}>Edit</button>
                      <button type="button" className="act-trigger" aria-label="More actions" onClick={() => setMenuId(menuId === r.id ? null : r.id)}>⋯</button>
                      {menuId === r.id && (
                        <>
                          <div style={{ position: "fixed", inset: 0, zIndex: 35 }} onClick={() => setMenuId(null)} />
                          <div className="act-menu">
                            <button className="act-item" onClick={() => { setMenuId(null); patch(r.id, { extendTrialDays: 14 }); }}>+14 days trial</button>
                            {r.status !== "suspended"
                              ? <button className="act-item" onClick={() => { setMenuId(null); patch(r.id, { status: "suspended" }); }}>Suspend</button>
                              : <button className="act-item" onClick={() => { setMenuId(null); patch(r.id, { status: "trial" }); }}>Reactivate</button>}
                            <button className="act-item" onClick={() => {
                              setMenuId(null);
                              const p = prompt("New password for this restaurant admin (min 8 characters):");
                              if (p) patch(r.id, { resetPassword: p });
                            }}>Reset password</button>
                            <div className="act-sep" />
                            <button className="act-item danger" onClick={() => { setMenuId(null); remove(r); }}>Delete restaurant</button>
                          </div>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {edit && (
        <div className="modal-back" onClick={() => setEdit(null)}>
          <form className="modal stack" onClick={(e) => e.stopPropagation()} onSubmit={saveEdit}>
            <h2>Edit restaurant</h2>
            {err && <div className="err">{err}</div>}
            <label className="field">Restaurant name<input className="input" placeholder="e.g. Rasa Tea Kadai" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
            <label className="field">Admin email<input className="input" type="email" placeholder="owner@restaurant.lk" required value={edit.adminEmail} onChange={(e) => setEdit({ ...edit, adminEmail: e.target.value })} /></label>
            <div className="grid2">
              <label className="field">Phone<input className="input" placeholder="021 222 3344" value={edit.phone || ""} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></label>
              <label className="field">City<input className="input" placeholder="e.g. Jaffna" value={edit.city || ""} onChange={(e) => setEdit({ ...edit, city: e.target.value })} /></label>
            </div>
            <label className="field">Address<input className="input" placeholder="e.g. Hospital Road, Jaffna" value={edit.address || ""} onChange={(e) => setEdit({ ...edit, address: e.target.value })} /></label>
            <p className="modal-note">Menu address (<b>{edit.slug}</b>) can&apos;t be changed, because printed QR codes use it.</p>
            <div className="row" style={{ justifyContent: "flex-end" }}>
              <button type="button" className="btn ghost" onClick={() => setEdit(null)}>Cancel</button>
              <button className="btn" disabled={busy}>{busy ? "Saving..." : "Save"}</button>
            </div>
          </form>
        </div>
      )}

      {showNew && (
        <div className="modal-back" onClick={() => setShowNew(false)}>
          <form className="modal stack" onClick={(e) => e.stopPropagation()} onSubmit={create}>
            <h2>Onboard a restaurant</h2>
            <p className="muted">Creates the restaurant, its admin login and a 30-day free trial.</p>
            {err && <div className="err">{err}</div>}
            <label className="field">Restaurant name<input className="input" placeholder="e.g. Rasa Tea Kadai" required {...f("name")} /></label>
            <label className="field">Subdomain (lowercase, e.g. rasa-tea)
              <input className="input" placeholder="auto from name" {...f("slug")} />
            </label>
            <div className="grid2">
              <label className="field">Admin email<input className="input" type="email" placeholder="owner@restaurant.lk" required {...f("adminEmail")} /></label>
              <label className="field">Admin password (min 8)<input className="input" type="text" placeholder="At least 8 characters" required minLength={8} {...f("adminPassword")} /></label>
            </div>
            <div className="grid2">
              <label className="field">Phone<input className="input" placeholder="021 222 3344" {...f("phone")} /></label>
              <label className="field">City<input className="input" placeholder="e.g. Jaffna" {...f("city")} /></label>
            </div>
            <label className="field">Address<input className="input" placeholder="e.g. Hospital Road, Jaffna" {...f("address")} /></label>
            <label className="field">Plan
              <select className="input" {...f("plan")}><option value="starter">Starter</option><option value="growth">Growth</option><option value="pro">Pro</option></select>
            </label>
            <div className="row" style={{ justifyContent: "flex-end" }}>
              <button type="button" className="btn ghost" onClick={() => setShowNew(false)}>Cancel</button>
              <button className="btn" disabled={busy}>{busy ? "Creating..." : "Create"}</button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
