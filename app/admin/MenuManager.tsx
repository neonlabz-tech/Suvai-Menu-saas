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
      {loading && <SkelList />}
      {!loading && cats.length === 0 && <div className="card"><p>Start by adding a category, like "Tea", "Short eats" or "Rice".</p></div>}

      {cats.map((c) => {
        const list = items.filter((i) => i.categoryId === c._id);
        return (
          <section className="card" key={c._id}>
            <div className="row spread">
              <h2 style={{ margin: 0 }}>{pick(c.name, "en") || pick(c.name, "ta") || pick(c.name, "si")}
                <span className="muted"> · {list.length} item{list.length === 1 ? "" : "s"}</span></h2>
              <div className="row" style={{ gap: 6 }}>
                <button className="btn small ghost" onClick={() => setItemEdit({ categoryId: c._id, name: blank(), description: blank(), available: true, hidden: false })}>+ Item</button>
                <button className="btn small ghost" onClick={() => setCatEdit({ id: c._id, name: c.name })}>Edit</button>
                <button className="btn small danger" onClick={() => delCat(c)}>Delete</button>
              </div>
            </div>
            {list.length === 0 && <p className="muted">No items yet.</p>}
            {list.map((i) => (
              <div className="item-row" key={i._id} style={{ opacity: i.hidden ? 0.5 : 1 }}>
                {i.imageUrl ? <img className="thumb" src={i.imageUrl} alt="" /> : <div className="thumb" />}
                <div className="grow">
                  <b>{pick(i.name, "en") || pick(i.name, "ta") || pick(i.name, "si")}</b>
                  <div className="muted">{LANGS.filter((l) => i.name[l]).map((l) => LANG_LABEL[l]).join(" · ")}</div>
                </div>
                <div className="price">{rs(i.price)}</div>
                <button className={`badge ${i.available ? "active" : "off"}`} style={{ border: 0, cursor: "pointer" }} onClick={() => toggle(i, "available")} title="Click to change">
                  {i.available ? "Available" : "Sold out"}
                </button>
                <button className={`badge ${i.hidden ? "off" : "active"}`} style={{ border: 0, cursor: "pointer" }} onClick={() => toggle(i, "hidden")} title="Click to change">
                  {i.hidden ? "Hidden" : "Shown"}
                </button>
                <button className="btn small ghost" onClick={() => setItemEdit(i)}>Edit</button>
                <button className="btn small danger" onClick={() => delItem(i)}>Delete</button>
              </div>
            ))}
          </section>
        );
      })}

      {catEdit && (
        <div className="modal-back" onClick={() => setCatEdit(null)}>
          <form className="modal stack" onClick={(e) => e.stopPropagation()} onSubmit={saveCat}>
            <h2>{catEdit.id ? "Edit category" : "New category"}</h2>
            {LANGS.map((l) => (
              <label className="field" key={l}>Name ({LANG_LABEL[l]})
                <input className="input" value={catEdit.name[l]} onChange={(e) => setCatEdit({ ...catEdit, name: { ...catEdit.name, [l]: e.target.value } })} />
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
            <input className="input" value={f.name[l]} onChange={(e) => setF({ ...f, name: { ...f.name, [l]: e.target.value } })} />
          </label>
        ))}
        <label className="field">Price (Rs.)
          <input className="input" type="number" min="0" step="any" required value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
        </label>
        <label className="field">Description (optional, English)
          <input className="input" value={f.description.en} onChange={(e) => setF({ ...f, description: { ...f.description, en: e.target.value } })} />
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
