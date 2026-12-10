"use client";
import { useEffect, useState } from "react";
import { SkelList } from "@/components/Skeleton";
import { LANG_LABEL, pick, rs } from "@/lib/i18n";
import type { Lang } from "@/lib/models";

type I18n = Record<Lang, string>;
type Cat = { _id: string; name: I18n; order: number };
type Item = {
  _id: string; categoryId: string; name: I18n; description: I18n; price: number;
  imageUrl: string; available: boolean; hidden: boolean;
};
const LANGS: Lang[] = ["ta", "en", "si"];
const blank = (): I18n => ({ ta: "", en: "", si: "" });

async function api(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
}

export default function MenuManager() {
  const [cats, setCats] = useState<Cat[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [catEdit, setCatEdit] = useState<{ id?: string; name: I18n } | null>(null);
  const [itemEdit, setItemEdit] = useState<Partial<Item> & { name: I18n; description: I18n } | null>(null);
  const [q, setQ] = useState("");

  async function load() {
    try {
      const [c, i] = await Promise.all([api("/api/admin/categories", "GET"), api("/api/admin/items", "GET")]);
      setCats(c.categories); setItems(i.items);
    } catch (e: any) { setError(e.message); }
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function saveCat(e: React.FormEvent) {
    e.preventDefault(); if (!catEdit) return; setError("");
    try {
      if (catEdit.id) await api(`/api/admin/categories/${catEdit.id}`, "PATCH", { name: catEdit.name });
      else await api("/api/admin/categories", "POST", { name: catEdit.name });
      setCatEdit(null); load();
    } catch (e: any) { setError(e.message); }
  }
  async function delCat(c: Cat) {
    const n = items.filter((i) => i.categoryId === c._id).length;
    if (!confirm(`Delete category "${pick(c.name, "en") || pick(c.name, "ta")}"${n ? ` and its ${n} item(s)` : ""}?`)) return;
    try { await api(`/api/admin/categories/${c._id}`, "DELETE"); load(); } catch (e: any) { setError(e.message); }
  }
  async function delItem(i: Item) {
    if (!confirm(`Delete "${pick(i.name, "en") || pick(i.name, "ta")}"?`)) return;
    try { await api(`/api/admin/items/${i._id}`, "DELETE"); load(); } catch (e: any) { setError(e.message); }
  }
  async function toggle(i: Item, field: "available" | "hidden") {
    try { await api(`/api/admin/items/${i._id}`, "PATCH", { [field]: !i[field] }); load(); } catch (e: any) { setError(e.message); }
  }

  return (
    <main className="container stack">
      <div className="row spread">
        <div><h1>Menu</h1><div className="muted">Add, edit or delete categories and items. Changes show on the customer menu straight away.</div></div>
        <div className="row">
          <button className="btn ghost" onClick={() => setCatEdit({ name: blank() })}>+ Category</button>
          <button className="btn" disabled={!cats.length} onClick={() => setItemEdit({ categoryId: cats[0]?._id, name: blank(), description: blank(), available: true, hidden: false, price: undefined })}>+ Item</button>
        </div>
      </div>
      {error && <div className="err" onClick={() => setError("")}>{error}</div>}
      {!loading && cats.length > 0 && (
        <div className="mn-bar">
          <div className="mn-search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
            <input className="input" placeholder="Search items..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="mn-stats">
            <span className="mn-stat"><b>{cats.length}</b> {cats.length === 1 ? "category" : "categories"}</span>
            <span className="mn-stat"><b>{items.length}</b> {items.length === 1 ? "item" : "items"}</span>
            <span className="mn-stat"><b>{items.filter((i) => i.available && !i.hidden).length}</b> live</span>
          </div>
        </div>
      )}
      {loading && <SkelList />}
      {!loading && cats.length === 0 && <div className="card"><p>Start by adding a category, like "Tea", "Short eats" or "Rice".</p></div>}

      {cats.map((c) => {
        const query = q.trim().toLowerCase();
        const all = items.filter((i) => i.categoryId === c._id);
        const list = query
          ? all.filter((i) => LANGS.some((l) => i.name[l]?.toLowerCase().includes(query)))
          : all;
        if (query && list.length === 0) return null;
        return (
          <section className="card mn-cat" key={c._id}>
            <div className="mn-cat-head">
              <div className="mn-cat-title">
                <h2>{pick(c.name, "en") || pick(c.name, "ta") || pick(c.name, "si")}</h2>
                <span className="mn-count">{all.length} {all.length === 1 ? "item" : "items"}</span>
              </div>
            </div>
            {list.length === 0 ? (
              <div className="mn-empty">No items in this category yet.</div>
            ) : (
              <div className="mn-list">
                {list.map((i) => {
                  const desc = pick(i.description, "en") || pick(i.description, "ta") || pick(i.description, "si");
                  return (
                    <div className={`mn-item${i.hidden ? " is-hidden" : ""}`} key={i._id}>
                      <div className="mn-item-main">
                        {i.imageUrl ? <img className="thumb" src={i.imageUrl} alt="" /> : <div className="thumb" />}
                        <div className="grow">
                          <div className="mn-item-name">{pick(i.name, "en") || pick(i.name, "ta") || pick(i.name, "si")}</div>
                          {desc && <div className="mn-item-desc">{desc}</div>}
                          <div className="mn-langs">
                            {LANGS.filter((l) => i.name[l]).map((l) => (
                              <span className="mn-lang" key={l}>{l}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="mn-item-meta">
                        <div className="mn-price">{rs(i.price)}</div>
                        <button className={`mn-pill ${i.available ? "on" : "warn"}`} onClick={() => toggle(i, "available")} title="Toggle availability">
                          {i.available ? "Available" : "Sold out"}
                        </button>
                        <button className={`mn-pill ${i.hidden ? "" : "on"}`} onClick={() => toggle(i, "hidden")} title="Toggle visibility">
                          {i.hidden ? "Hidden" : "Shown"}
                        </button>
                        <div className="mn-actions">
                          <button className="btn small ghost" onClick={() => setItemEdit(i)}>Edit</button>
                          <button className="mn-icon-btn danger" onClick={() => delItem(i)} title="Delete item" aria-label="Delete item">
                            <svg viewBox="0 0 24 24"><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /></svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}

      {catEdit && (
        <div className="modal-back" onClick={() => setCatEdit(null)}>
          <form className="modal stack" onClick={(e) => e.stopPropagation()} onSubmit={saveCat}>
            <h2>{catEdit.id ? "Edit category" : "New category"}</h2>
            {LANGS.map((l) => (
              <label className="field" key={l}>Name ({LANG_LABEL[l]})
                <input className="input" placeholder={l === "ta" ? "எ.கா. தேநீர்" : l === "si" ? "උදා. තේ" : "e.g. Tea"} value={catEdit.name[l]} onChange={(e) => setCatEdit({ ...catEdit, name: { ...catEdit.name, [l]: e.target.value } })} />
              </label>
            ))}
            <p className="muted">Fill at least one language. Empty languages fall back to English.</p>
            <div className="row" style={{ justifyContent: "flex-end" }}>
              <button type="button" className="btn ghost" onClick={() => setCatEdit(null)}>Cancel</button>
              <button className="btn">Save</button>
            </div>
          </form>
        </div>
      )}

      {itemEdit && <ItemForm cats={cats} item={itemEdit} onClose={() => setItemEdit(null)} onSaved={() => { setItemEdit(null); load(); }} />}
    </main>
  );
}

function ItemForm({ cats, item, onClose, onSaved }: {
  cats: Cat[]; item: Partial<Item> & { name: I18n; description: I18n }; onClose: () => void; onSaved: () => void;
}) {
  const [f, setF] = useState({
    categoryId: item.categoryId || cats[0]?._id || "",
    name: { ...blank(), ...item.name },
    description: { ...blank(), ...item.description },
    price: item.price === undefined ? "" : String(item.price),
    imageUrl: item.imageUrl || "",
    available: item.available !== false,
    hidden: item.hidden === true,
  });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  async function upload(file: File) {
    setUploading(true); setErr("");
    const fd = new FormData(); fd.append("file", file); fd.append("kind", "item");
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const d = await res.json().catch(() => ({}));
    setUploading(false);
    if (!res.ok) return setErr(d.error || "Upload failed");
    setF((x) => ({ ...x, imageUrl: d.url }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const body = { ...f, price: Number(f.price) };
      if (item._id) await api(`/api/admin/items/${item._id}`, "PATCH", body);
      else await api("/api/admin/items", "POST", body);
      onSaved();
    } catch (e: any) { setErr(e.message); setBusy(false); }
  }

  return (
    <div className="modal-back" onClick={onClose}>
      <form className="modal stack" onClick={(e) => e.stopPropagation()} onSubmit={save}>
        <h2>{item._id ? "Edit item" : "New item"}</h2>
        {err && <div className="err">{err}</div>}
        <label className="field">Category
          <select className="input" value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })}>
            {cats.map((c) => <option key={c._id} value={c._id}>{pick(c.name, "en") || pick(c.name, "ta") || pick(c.name, "si")}</option>)}
          </select>
        </label>
        {LANGS.map((l) => (
          <label className="field" key={l}>Name ({LANG_LABEL[l]})
            <input className="input" placeholder={l === "ta" ? "எ.கா. பால் தேநீர்" : l === "si" ? "උදා. කිරි තේ" : "e.g. Milk tea"} value={f.name[l]} onChange={(e) => setF({ ...f, name: { ...f.name, [l]: e.target.value } })} />
          </label>
        ))}
        <label className="field">Price (Rs.)
          <input className="input" type="number" min="0" step="any" placeholder="e.g. 120" required value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
        </label>
        <label className="field">Description (optional, English)
          <input className="input" placeholder="e.g. Freshly brewed Ceylon milk tea" value={f.description.en} onChange={(e) => setF({ ...f, description: { ...f.description, en: e.target.value } })} />
        </label>
        <div className="row">
          {f.imageUrl ? <img className="thumb" style={{ width: 80, height: 80 }} src={f.imageUrl} alt="" /> : <div className="thumb" style={{ width: 80, height: 80 }} />}
          <div className="stack grow">
            <label className="btn ghost small" style={{ cursor: "pointer" }}>
              {uploading ? "Uploading..." : f.imageUrl ? "Change photo" : "Upload photo"}
              <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            </label>
            {f.imageUrl && <button type="button" className="btn small ghost" onClick={() => setF({ ...f, imageUrl: "" })}>Remove photo</button>}
          </div>
        </div>
        <div className="row">
          <label className="row"><input type="checkbox" checked={f.available} onChange={(e) => setF({ ...f, available: e.target.checked })} /> Available</label>
          <label className="row"><input type="checkbox" checked={!f.hidden} onChange={(e) => setF({ ...f, hidden: !e.target.checked })} /> Show on menu</label>
        </div>
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn" disabled={busy || uploading}>{busy ? "Saving..." : "Save"}</button>
        </div>
      </form>
    </div>
  );
}
