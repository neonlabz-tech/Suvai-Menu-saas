"use client";
import { useState } from "react";
import { Sk } from "@/components/Skeleton";
import { hasDuplicateCategoryName, LANG_LABEL } from "@/lib/i18n";
import type { Lang } from "@/lib/models";
import ImageCropModal from "./ImageCropModal";

export type I18n = Record<Lang, string>;
export type Cat = { _id: string; name: I18n; imageUrl?: string; order: number };
export type Item = {
  _id: string;
  categoryId: string;
  name: I18n;
  description: I18n;
  price: number;
  imageUrl: string;
  available: boolean;
  hidden: boolean;
};

export const LANGS: Lang[] = ["ta", "en", "si"];
export const blank = (): I18n => ({ ta: "", en: "", si: "" });

export async function api(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
}

async function uploadImage(file: File, kind: "item" | "cover"): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("kind", kind);
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || "Upload failed");
  return d.url;
}

export function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    </svg>
  );
}

export function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

export function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

export function DishGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 11h18M5 11a7 7 0 0 0 14 0" />
      <path d="M12 4v2M7.5 6l1 1.5M16.5 6l-1 1.5" />
    </svg>
  );
}

export function SkelCardGrid({ label = "Loading" }: { label?: string }) {
  return (
    <div className="mn-cat-grid" aria-busy="true" aria-label={label}>
      {[0, 1, 2, 3].map((i) => (
        <div className="mn-cat-card" key={i}>
          <Sk c="sq" />
          <div style={{ display: "grid", placeItems: "center", gap: 8, paddingTop: 14 }}>
            <Sk c="line md" />
            <Sk c="line sm" />
            <Sk c="btn-sk" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CategoryModal({
  catEdit,
  cats,
  onClose,
  onSaved,
}: {
  catEdit: { id?: string; name: I18n; imageUrl?: string };
  cats: Cat[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState<I18n>({ ...blank(), ...catEdit.name });
  const [imageUrl, setImageUrl] = useState(catEdit.imageUrl || "");
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    setCropFile(null);
    setUploading(true);
    setErr("");
    try {
      setImageUrl(await uploadImage(file, "item"));
    } catch (e: any) {
      setErr(e.message);
    }
    setUploading(false);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setErr("");
    if (!name.ta.trim() && !name.en.trim() && !name.si.trim()) {
      setErr("Enter a category name in at least one language");
      return;
    }
    if (hasDuplicateCategoryName(cats, name, catEdit.id)) {
      setErr("This category already exists");
      return;
    }
    setBusy(true);
    try {
      const body = { name, imageUrl };
      if (catEdit.id) await api(`/api/admin/categories/${catEdit.id}`, "PATCH", body);
      else await api("/api/admin/categories", "POST", body);
      onSaved();
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="modal-back" onClick={() => !busy && onClose()}>
      <form className="modal stack" onClick={(e) => e.stopPropagation()} onSubmit={save}>
        <h2>{catEdit.id ? "Edit category" : "New category"}</h2>
        {err && <div className="err">{err}</div>}
        {LANGS.map((l) => (
          <label className="field" key={l}>
            Name ({LANG_LABEL[l]})
            <input
              className="input"
              placeholder={l === "ta" ? "எ.கா. தேநீர்" : l === "si" ? "උදා. තේ" : "e.g. Tea"}
              value={name[l]}
              onChange={(e) => setName({ ...name, [l]: e.target.value })}
            />
          </label>
        ))}
        <div className="row">
          {imageUrl ? (
            <img className="thumb" style={{ width: 72, height: 72 }} src={imageUrl} alt="" />
          ) : (
            <div className="thumb" style={{ width: 72, height: 72 }} />
          )}
          <div className="stack grow">
            <label className="btn ghost small" style={{ cursor: "pointer" }}>
              {uploading ? "Uploading..." : imageUrl ? "Change image" : "Upload image (optional)"}
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) setCropFile(file);
                }}
              />
            </label>
            {imageUrl && (
              <button type="button" className="btn small ghost" onClick={() => setImageUrl("")}>
                Remove image
              </button>
            )}
          </div>
        </div>
        <p className="muted">Fill at least one language. Empty languages fall back to English.</p>
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="btn ghost" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button className="btn" disabled={busy || uploading}>
            {busy ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
      {cropFile && <ImageCropModal file={cropFile} onCancel={() => setCropFile(null)} onConfirm={upload} />}
    </div>
  );
}

export function ItemForm({
  cats,
  item,
  onClose,
  onSaved,
}: {
  cats: Cat[];
  item: Partial<Item> & { name: I18n; description: I18n };
  onClose: () => void;
  onSaved: () => void;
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
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  async function upload(file: File) {
    setCropFile(null);
    setUploading(true);
    setErr("");
    try {
      const url = await uploadImage(file, "item");
      setF((x) => ({ ...x, imageUrl: url }));
    } catch (e: any) {
      setErr(e.message);
    }
    setUploading(false);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr("");
    try {
      const body = { ...f, price: Number(f.price) };
      if (item._id) await api(`/api/admin/items/${item._id}`, "PATCH", body);
      else await api("/api/admin/items", "POST", body);
      onSaved();
    } catch (e: any) {
      setErr(e.message);
      setBusy(false);
    }
  }

  return (
    <div className="modal-back" onClick={() => !busy && onClose()}>
      <form className="modal stack" onClick={(e) => e.stopPropagation()} onSubmit={save}>
        <h2>{item._id ? "Edit item" : "New item"}</h2>
        {err && <div className="err">{err}</div>}
        <label className="field">
          Category
          <select className="input" value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })}>
            {cats.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name.en || c.name.ta || c.name.si}
              </option>
            ))}
          </select>
        </label>
        {LANGS.map((l) => (
          <label className="field" key={l}>
            Name ({LANG_LABEL[l]})
            <input
              className="input"
              placeholder={l === "ta" ? "எ.கா. பால் தேநீர்" : l === "si" ? "උදා. කිරි තේ" : "e.g. Milk tea"}
              value={f.name[l]}
              onChange={(e) => setF({ ...f, name: { ...f.name, [l]: e.target.value } })}
            />
          </label>
        ))}
        <label className="field">
          Price (Rs.)
          <input
            className="input"
            type="number"
            min="0"
            step="any"
            placeholder="e.g. 120"
            required
            value={f.price}
            onChange={(e) => setF({ ...f, price: e.target.value })}
          />
        </label>
        <label className="field">
          Description (optional, English)
          <input
            className="input"
            placeholder="e.g. Freshly brewed Ceylon milk tea"
            value={f.description.en}
            onChange={(e) => setF({ ...f, description: { ...f.description, en: e.target.value } })}
          />
        </label>
        <div className="row">
          {f.imageUrl ? (
            <img className="thumb" style={{ width: 80, height: 80 }} src={f.imageUrl} alt="" />
          ) : (
            <div className="thumb" style={{ width: 80, height: 80 }} />
          )}
          <div className="stack grow">
            <label className="btn ghost small" style={{ cursor: "pointer" }}>
              {uploading ? "Uploading..." : f.imageUrl ? "Change photo" : "Upload photo"}
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) setCropFile(file);
                }}
              />
            </label>
            {f.imageUrl && (
              <button type="button" className="btn small ghost" onClick={() => setF({ ...f, imageUrl: "" })}>
                Remove photo
              </button>
            )}
          </div>
        </div>
        <div className="row">
          <label className="row">
            <input type="checkbox" checked={f.available} onChange={(e) => setF({ ...f, available: e.target.checked })} /> Available
          </label>
          <label className="row">
            <input type="checkbox" checked={!f.hidden} onChange={(e) => setF({ ...f, hidden: !e.target.checked })} /> Show on menu
          </label>
        </div>
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="btn ghost" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button className="btn" disabled={busy || uploading}>
            {busy ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
      {cropFile && <ImageCropModal file={cropFile} onCancel={() => setCropFile(null)} onConfirm={upload} />}
    </div>
  );
}
