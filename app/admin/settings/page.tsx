"use client";
import { useEffect, useState } from "react";
import { SkelForm } from "@/components/Skeleton";
import { LANG_LABEL } from "@/lib/i18n";
import type { Lang } from "@/lib/models";

const LANGS: Lang[] = ["ta", "en", "si"];
const GRADIENTS: [string, string][] = [["#17B26A", "#0B8A78"], ["#C0392B", "#F06292"], ["#0FA573", "#2fd6a0"], ["#4d9778", "#0e9f6e"], ["#0e9f6e", "#ff8a1a"], ["#2fd6a0", "#0e9f6e"], ["#1F4D3A", "#17B26A"], ["#222222", "#73857e"]];

export default function SettingsPage() {
  const [s, setS] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.settings) throw new Error(d.error || "Could not load settings");
        setS(d.settings);
      })
      .catch((e: any) => setErr(e.message || "Could not load settings"));
  }, []);
  if (err && !s) return <main className="container stack"><div className="err">{err}. Try <a href="/login">signing in again</a>.</div></main>;
  if (!s) return <main className="container"><SkelForm /></main>;

  const set = (k: string, v: unknown) => setS({ ...s, [k]: v });
  const toggleLang = (l: Lang) => {
    const on = s.languages.includes(l);
    const next = on ? s.languages.filter((x: string) => x !== l) : [...s.languages, l];
    if (!next.length) return;
    setS({ ...s, languages: next, defaultLang: next.includes(s.defaultLang) ? s.defaultLang : next[0] });
  };

  async function uploadImage(file: File, kind: "logo" | "cover") {
    const fd = new FormData(); fd.append("file", file); fd.append("kind", kind);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return setErr(d.error || "Upload failed");
    const key = kind === "logo" ? "logoUrl" : "coverUrl";
    set(key, d.url);
    // save the picture straight away so the menu shows it without pressing Save
    const sv = await fetch("/api/admin/settings", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ [key]: d.url }) });
    if (sv.ok) setMsg("Image saved. Your menu is updated."); else setErr("Image uploaded but could not be saved. Press Save settings.");
  }

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(""); setErr("");
    const res = await fetch("/api/admin/settings", {
      method: "PATCH", headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: s.name, phone: s.phone, address: s.address, brandColor: s.brandColor, brandColor2: s.brandColor2 || "", logoUrl: s.logoUrl,
        coverUrl: s.coverUrl || "", tagline: s.tagline || "", highlight: s.highlight || "", openTime: s.openTime || "", closeTime: s.closeTime || "", whatsapp: s.whatsapp || "", reviewUrl: s.reviewUrl || "", prepMinutes: Number(s.prepMinutes) || 10, kitchenVideoUrl: s.kitchenVideoUrl || "",
        languages: s.languages, defaultLang: s.defaultLang, tableCount: s.tableCount,
      }),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) setErr(d.error || "Could not save"); else setMsg("Saved. Your menu is updated.");
  }

  return (
    <main className="container">
      <form className="stack" onSubmit={save}>
        <div className="row spread">
          <div>
            <h1>Settings</h1>
            <div className="muted">Customize your shop profile, branding, opening hours and table setup.</div>
          </div>
          <button className="btn" disabled={busy}>{busy ? "Saving..." : "Save settings"}</button>
        </div>
        {msg && <div className="ok">{msg}</div>}
        {err && <div className="err">{err}</div>}

        <div className="set-grid">
          <div className="card stack set-card">
              <h2>Shop details</h2>
              <label className="field">Shop name<input className="input" placeholder="e.g. Rasa Tea Kadai" value={s.name} onChange={(e) => set("name", e.target.value)} required /></label>
              <div className="grid2">
                <label className="field">Phone<input className="input" placeholder="021 222 3344" value={s.phone} onChange={(e) => set("phone", e.target.value)} /></label>
                <label className="field">Address<input className="input" placeholder="e.g. Hospital Road, Jaffna" value={s.address} onChange={(e) => set("address", e.target.value)} /></label>
              </div>
              <div className="row">
                {s.logoUrl ? <img className="thumb" src={s.logoUrl} alt="" /> : <div className="thumb" />}
                <div className="stack" style={{ gap: 6 }}>
                  <div className="row" style={{ gap: 8 }}>
                    <label className="btn ghost small" style={{ cursor: "pointer" }}>
                      {s.logoUrl ? "Change logo" : "Upload logo"}
                      <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0], "logo")} />
                    </label>
                    {s.logoUrl && <button type="button" className="btn small ghost" onClick={() => set("logoUrl", "")}>Remove</button>}
                  </div>
                  <div className="muted" style={{ fontSize: ".78rem" }}>Square image works best for your menu header.</div>
                </div>
              </div>
              <div className="stack" style={{ gap: 10, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
                <div style={{ fontWeight: 700, fontSize: ".88rem" }}>Cover image</div>
                <div className="muted" style={{ fontSize: ".82rem" }}>The big photo at the top of your menu. Use a wide photo of your food or shop.</div>
                <div style={{ position: "relative", height: 130, borderRadius: 14, overflow: "hidden", color: "#fff", background: `linear-gradient(120deg, ${s.brandColor}, ${s.brandColor2 || `color-mix(in srgb, ${s.brandColor} 55%, #147450)`})` }}>
                  {s.coverUrl && <img src={s.coverUrl} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />}
                  <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "10px 14px", display: "flex", alignItems: "center", gap: 10, fontWeight: 800, background: `linear-gradient(120deg, color-mix(in srgb, ${s.brandColor} 62%, rgba(8,18,14,.55)), color-mix(in srgb, ${s.brandColor2 || s.brandColor} 62%, rgba(8,18,14,.55)))` }}>
                    {s.logoUrl ? <img src={s.logoUrl} alt="" style={{ width: 34, height: 34, borderRadius: "50%", objectFit: "cover", background: "#fff", border: "2px solid #fff" }} /> : <span style={{ width: 34, height: 34, borderRadius: "50%", background: "#fff", color: s.brandColor, display: "grid", placeItems: "center" }}>{(s.name || "S").slice(0, 1).toUpperCase()}</span>}
                    {s.name}
                  </div>
                </div>
                <div className="row">
                  <label className="btn ghost small" style={{ cursor: "pointer" }}>
                    {s.coverUrl ? "Change cover image" : "Upload cover image"}
                    <input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0], "cover")} />
                  </label>
                  {s.coverUrl && <button type="button" className="btn small ghost" onClick={() => { set("coverUrl", ""); setMsg("Cover removed. Press Save settings."); }}>Remove (use colour only)</button>}
                </div>
              </div>
            </div>

            <div className="card stack set-card">
              <h2>Menu header, hours and contact</h2>
              <div className="grid2">
                <label className="field">Short line under your name<input className="input" maxLength={80} placeholder="Fresh seafood by the sea" value={s.tagline || ""} onChange={(e) => set("tagline", e.target.value)} /></label>
                <label className="field">Small green badge (optional)<input className="input" maxLength={30} placeholder="100% Vegetarian" value={s.highlight || ""} onChange={(e) => set("highlight", e.target.value)} /></label>
              </div>
              <div className="muted">Customers see Open or Closed on the menu. Leave the hours empty to hide it.</div>
              <div className="grid2">
                <label className="field">Opens at<input className="input" type="time" value={s.openTime || ""} onChange={(e) => set("openTime", e.target.value)} /></label>
                <label className="field">Closes at<input className="input" type="time" value={s.closeTime || ""} onChange={(e) => set("closeTime", e.target.value)} /></label>
              </div>
              <div className="grid2">
                <label className="field">WhatsApp number (with country code)<input className="input" placeholder="94771234567" value={s.whatsapp || ""} onChange={(e) => set("whatsapp", e.target.value)} /></label>
                <label className="field">Review link (Google Maps, Facebook...)<input className="input" placeholder="https://" value={s.reviewUrl || ""} onChange={(e) => set("reviewUrl", e.target.value)} /></label>
              </div>
              <div className="grid2">
                <label className="field">Usual preparation time (minutes)<input className="input" type="number" min={1} max={120} value={s.prepMinutes ?? 10} onChange={(e) => set("prepMinutes", Number(e.target.value))} /></label>
                <label className="field">Kitchen video link (optional .mp4)<input className="input" placeholder="https://.../kitchen.mp4" value={s.kitchenVideoUrl || ""} onChange={(e) => set("kitchenVideoUrl", e.target.value)} /></label>
              </div>
              <div className="muted">Customers see a countdown and this short looping video while they wait for their order.</div>
            </div>

            <div className="card stack set-card">
              <h2>Menu colour</h2>
              <div className="muted">Pick a ready gradient, or choose your own start and end colours.</div>
              <div className="row">
                {GRADIENTS.map(([a, b]) => {
                  const on = s.brandColor.toLowerCase() === a.toLowerCase() && (s.brandColor2 || "").toLowerCase() === b.toLowerCase();
                  return (
                    <button type="button" key={a + b} onClick={() => setS({ ...s, brandColor: a, brandColor2: b })} aria-label={`${a} to ${b}`}
                      style={{ width: 48, height: 34, borderRadius: 10, background: `linear-gradient(120deg, ${a}, ${b})`, border: on ? "3px solid #182a23" : "2px solid #fff", boxShadow: "0 0 0 1px #ccc", cursor: "pointer" }} />
                  );
                })}
              </div>
              <div className="row">
                <label className="row" style={{ gap: 8 }}>Start <input type="color" value={s.brandColor} onChange={(e) => set("brandColor", e.target.value)} aria-label="Start colour" /></label>
                <label className="row" style={{ gap: 8 }}>End <input type="color" value={s.brandColor2 || s.brandColor} onChange={(e) => set("brandColor2", e.target.value)} aria-label="End colour" /></label>
                {s.brandColor2 && <button type="button" className="btn small ghost" onClick={() => set("brandColor2", "")}>Use single colour</button>}
              </div>
              <div style={{ background: `linear-gradient(120deg, ${s.brandColor}, ${s.brandColor2 || `color-mix(in srgb, ${s.brandColor} 55%, #147450)`})`, color: "#fff", borderRadius: 14, padding: 16, fontWeight: 800, transition: "background .4s" }}>{s.name} - preview</div>
            </div>

            <div className="card stack set-card">
              <h2>Languages, Tables &amp; Plan</h2>
              <div className="row">
                {LANGS.map((l) => (
                  <label className="row" key={l}><input type="checkbox" checked={s.languages.includes(l)} onChange={() => toggleLang(l)} /> {LANG_LABEL[l]}</label>
                ))}
              </div>
              <div className="grid2">
                <label className="field">Default language
                  <select className="input" value={s.defaultLang} onChange={(e) => set("defaultLang", e.target.value)}>
                    {s.languages.map((l: Lang) => <option key={l} value={l}>{LANG_LABEL[l]}</option>)}
                  </select>
                </label>
                <label className="field">Number of tables (QR)
                  <input className="input" type="number" min={0} max={200} placeholder="e.g. 10" value={s.tableCount} onChange={(e) => set("tableCount", Number(e.target.value))} />
                </label>
              </div>
              <div className="stack" style={{ gap: 8, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
                <div style={{ fontWeight: 700, fontSize: ".88rem" }}>Menu address &amp; Plan</div>
                <a className="tbl-link" href={s.menuUrl} target="_blank" rel="noreferrer">{s.menuUrl}</a>
                <div className="row" style={{ gap: 8 }}>
                  <span className="badge">{s.plan}</span>
                  <span className={`badge ${s.status}`}>{s.status}</span>
                </div>
              </div>
            </div>
        </div>
      </form>
    </main>
  );
}
