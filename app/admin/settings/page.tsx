"use client";
import { useEffect, useState } from "react";
import LangSelect from "@/components/LangSelect";
import { PageLoading } from "@/components/Skeleton";
import { LANG_LABEL } from "@/lib/i18n";
import type { Lang } from "@/lib/models";
import ImageCropModal from "../ImageCropModal";

const LANGS: Lang[] = ["ta", "en", "si"];
const GRADIENTS: [string, string][] = [
  ["#17B26A", "#0B8A78"],
  ["#C0392B", "#F06292"],
  ["#0FA573", "#2fd6a0"],
  ["#4d9778", "#0e9f6e"],
  ["#0e9f6e", "#ff8a1a"],
  ["#2fd6a0", "#0e9f6e"],
  ["#1F4D3A", "#17B26A"],
  ["#222222", "#73857e"],
];

export default function SettingsPage() {
  const [s, setS] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState<"logo" | "cover" | null>(null);
  const [cropPending, setCropPending] = useState<{ file: File; kind: "logo" | "cover" } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.settings) throw new Error(d.error || "Could not load settings");
        setS(d.settings);
      })
      .catch((e: any) => setErr(e.message || "Could not load settings"));
  }, []);

  if (err && !s) {
    return (
      <main className="container stack">
        <div className="err">
          {err}. Try <a href="/login">signing in again</a>.
        </div>
      </main>
    );
  }
  if (!s) return <PageLoading variant="form" />;

  const set = (k: string, v: unknown) => setS({ ...s, [k]: v });

  const toggleLang = (l: Lang) => {
    const on = s.languages.includes(l);
    const next = on ? s.languages.filter((x: string) => x !== l) : [...s.languages, l];
    if (!next.length) return;
    setS({ ...s, languages: next, defaultLang: next.includes(s.defaultLang) ? s.defaultLang : next[0] });
  };

  async function uploadImage(file: File, kind: "logo" | "cover") {
    setUploading(kind);
    setErr("");
    setMsg("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", kind);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(d.error || "Upload failed");
        return;
      }
      const key = kind === "logo" ? "logoUrl" : "coverUrl";
      set(key, d.url);
      // Save the picture straight away so the menu shows it without pressing Save
      const sv = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ [key]: d.url }),
      });
      if (sv.ok) setMsg("Image saved. Your menu is updated.");
      else setErr("Image uploaded but could not be saved. Press Save settings.");
    } finally {
      setUploading(null);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    setErr("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: s.name,
          phone: s.phone,
          address: s.address,
          brandColor: s.brandColor,
          brandColor2: s.brandColor2 || "",
          logoUrl: s.logoUrl,
          coverUrl: s.coverUrl || "",
          tagline: s.tagline || "",
          highlight: s.highlight || "",
          openTime: s.openTime || "",
          closeTime: s.closeTime || "",
          whatsapp: s.whatsapp || "",
          reviewUrl: s.reviewUrl || "",
          prepMinutes: Number(s.prepMinutes) || 10,
          kitchenVideoUrl: s.kitchenVideoUrl || "",
          languages: s.languages,
          defaultLang: s.defaultLang,
          tableCount: s.tableCount,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) setErr(d.error || `Could not save (HTTP ${res.status})`);
      else setMsg("Saved. Your menu is updated.");
    } catch (e: any) {
      setErr(e?.message || "Network error while saving settings");
    } finally {
      setBusy(false);
    }
  }

  async function copyMenuUrl() {
    if (!s.menuUrl) return;
    try {
      await navigator.clipboard.writeText(s.menuUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  const gradBg = `linear-gradient(120deg, ${s.brandColor}, ${
    s.brandColor2 || `color-mix(in srgb, ${s.brandColor} 55%, #147450)`
  })`;

  return (
    <main className="container">
      <form className="set-form" onSubmit={save}>
        <header className="set-header">
          <div>
            <h1>Settings</h1>
            <p className="muted" style={{ margin: 0 }}>
              Customize your shop profile, branding, opening hours and table setup.
            </p>
          </div>
          <div className="row" style={{ gap: 10 }}>
            {s.menuUrl && (
              <a className="btn ghost small" href={s.menuUrl} target="_blank" rel="noreferrer">
                View live menu ↗
              </a>
            )}
            <button className="btn" disabled={busy || !!uploading}>
              {busy ? "Saving..." : "Save settings"}
            </button>
          </div>
        </header>

        <nav className="set-tabs" aria-label="Settings sections">
          {[
            ["sec-profile", "Shop profile"],
            ["sec-branding", "Branding & appearance"],
            ["sec-hours", "Menu header & contact"],
            ["sec-wait", "Order wait experience"],
            ["sec-plan", "Languages, tables & plan"],
          ].map(([id, label]) => (
            <a
              key={id}
              href="/admin/settings"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              {label}
            </a>
          ))}
        </nav>

        {msg && <div className="ok">{msg}</div>}
        {err && <div className="err">{err}</div>}

        <div className="set-shell">
          {/* 1. Shop profile */}
          <section id="sec-profile" className="set-section">
            <div className="set-aside">
              <div className="set-icon" aria-hidden>
                <svg viewBox="0 0 24 24">
                  <path d="M3 9l1-5h16l1 5" />
                  <path d="M4 9v11h16V9" />
                  <path d="M9 20v-6h6v6" />
                </svg>
              </div>
              <h2>Shop profile</h2>
              <p>Basic business information, contact details, and your restaurant logo shown on the menu header.</p>
            </div>

            <div className="card set-panel">
              <label className="field">
                Shop name
                <input
                  className="input"
                  placeholder="e.g. Rasa Tea Kadai"
                  value={s.name}
                  onChange={(e) => set("name", e.target.value)}
                  required
                />
              </label>

              <div className="grid2">
                <label className="field">
                  Phone
                  <input
                    className="input"
                    placeholder="021 222 3344"
                    value={s.phone}
                    onChange={(e) => set("phone", e.target.value)}
                  />
                </label>
                <label className="field">
                  Address
                  <input
                    className="input"
                    placeholder="e.g. Hospital Road, Jaffna"
                    value={s.address}
                    onChange={(e) => set("address", e.target.value)}
                  />
                </label>
              </div>

              <div className="set-sep" />

              <div className="set-media-box">
                {s.logoUrl ? <img className="set-logo-prev" src={s.logoUrl} alt={s.name || "Shop logo"} /> : <div className="thumb" />}
                <div className="set-media-info">
                  <div className="set-subhead">Shop logo</div>
                  <div className="muted set-media-hint">
                    Square image works best for your menu header.
                  </div>
                  <div className="set-media-actions">
                    <label className="btn small" style={{ cursor: uploading === "logo" ? "wait" : "pointer" }}>
                      {uploading === "logo" ? "Uploading..." : s.logoUrl ? "Change logo" : "Upload logo"}
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        disabled={!!uploading}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (file) setCropPending({ file, kind: "logo" });
                        }}
                      />
                    </label>
                    {s.logoUrl && (
                      <button type="button" className="btn small danger" onClick={() => set("logoUrl", "")}>
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Branding & appearance */}
          <section id="sec-branding" className="set-section">
            <div className="set-aside">
              <div className="set-icon" aria-hidden>
                <svg viewBox="0 0 24 24">
                  <circle cx="13.5" cy="6.5" r="0.5" fill="currentColor" />
                  <circle cx="17.5" cy="10.5" r="0.5" fill="currentColor" />
                  <circle cx="8.5" cy="7.5" r="0.5" fill="currentColor" />
                  <circle cx="6.5" cy="12.5" r="0.5" fill="currentColor" />
                  <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
                </svg>
              </div>
              <h2>Branding &amp; appearance</h2>
              <p>Upload a cover photo and choose your brand colour gradient to match your restaurant&apos;s style.</p>
            </div>

            <div className="card set-panel">
              <div className="stack" style={{ gap: 10 }}>
                <div className="row spread">
                  <div>
                    <div className="set-subhead">Cover image</div>
                    <div className="muted" style={{ fontSize: ".8rem" }}>
                      The big photo at the top of your menu. Use a wide photo of your food or shop.
                    </div>
                  </div>
                </div>

                <div className="set-cover-prev" style={{ background: gradBg }}>
                  {s.coverUrl && <img src={s.coverUrl} alt="" className="set-cover-img" />}
                  <div
                    className="set-cover-bar"
                    style={{
                      background: `linear-gradient(120deg, color-mix(in srgb, ${s.brandColor} 62%, rgba(8,18,14,.55)), color-mix(in srgb, ${s.brandColor2 || s.brandColor} 62%, rgba(8,18,14,.55)))`,
                    }}
                  >
                    {s.logoUrl ? (
                      <img src={s.logoUrl} alt="" className="set-cover-avatar" />
                    ) : (
                      <span className="set-cover-avatar set-cover-initial" style={{ color: s.brandColor }}>
                        {(s.name || "S").slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <div className="grow" style={{ minWidth: 0 }}>
                      <div className="set-cover-title">{s.name || "Your Shop"}</div>
                      {s.tagline && <div className="set-cover-tag">{s.tagline}</div>}
                    </div>
                    {s.highlight && <span className="set-cover-chip">{s.highlight}</span>}
                  </div>
                </div>

                <div className="row" style={{ gap: 8 }}>
                  <label className="btn small" style={{ cursor: uploading === "cover" ? "wait" : "pointer" }}>
                    {uploading === "cover" ? "Uploading..." : s.coverUrl ? "Change cover image" : "Upload cover image"}
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      disabled={!!uploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (file) setCropPending({ file, kind: "cover" });
                      }}
                    />
                  </label>
                  {s.coverUrl && (
                    <button
                      type="button"
                      className="btn small danger"
                      onClick={() => {
                        set("coverUrl", "");
                        setMsg("Cover removed. Press Save settings.");
                      }}
                    >
                      Remove (use colour only)
                    </button>
                  )}
                </div>
              </div>

              <div className="set-sep" />

              <div className="stack" style={{ gap: 12 }}>
                <div>
                  <div className="set-subhead">Menu colour</div>
                  <div className="muted" style={{ fontSize: ".8rem" }}>
                    Pick a ready gradient, or choose your own start and end colours.
                  </div>
                </div>

                <div className="set-swatches">
                  {GRADIENTS.map(([a, b]) => {
                    const on =
                      s.brandColor.toLowerCase() === a.toLowerCase() &&
                      (s.brandColor2 || "").toLowerCase() === b.toLowerCase();
                    return (
                      <button
                        type="button"
                        key={a + b}
                        className={`set-swatch${on ? " on" : ""}`}
                        onClick={() => setS({ ...s, brandColor: a, brandColor2: b })}
                        aria-label={`${a} to ${b}`}
                        style={{ background: `linear-gradient(120deg, ${a}, ${b})` }}
                      />
                    );
                  })}
                </div>

                <div className="row" style={{ gap: 10 }}>
                  <label className="set-color-chip">
                    <input
                      type="color"
                      value={s.brandColor}
                      onChange={(e) => set("brandColor", e.target.value)}
                      aria-label="Start colour"
                    />
                    <span>Start</span>
                    <code>{s.brandColor}</code>
                  </label>
                  <label className="set-color-chip">
                    <input
                      type="color"
                      value={s.brandColor2 || s.brandColor}
                      onChange={(e) => set("brandColor2", e.target.value)}
                      aria-label="End colour"
                    />
                    <span>End</span>
                    <code>{s.brandColor2 || s.brandColor}</code>
                  </label>
                  {s.brandColor2 && (
                    <button type="button" className="btn small ghost" onClick={() => set("brandColor2", "")}>
                      Use single colour
                    </button>
                  )}
                </div>

                <div className="set-grad-bar" style={{ background: gradBg }}>
                  <span>{s.name} - preview</span>
                  <span className="set-grad-pill">Sample button</span>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Menu header, hours & contact */}
          <section id="sec-hours" className="set-section">
            <div className="set-aside">
              <div className="set-icon" aria-hidden>
                <svg viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <h2>Menu header, hours &amp; contact</h2>
              <p>Tagline, highlight badge, opening hours, WhatsApp ordering contact, and customer review link.</p>
            </div>

            <div className="card set-panel">
              <div className="grid2">
                <label className="field">
                  Short line under your name
                  <input
                    className="input"
                    maxLength={80}
                    placeholder="Fresh seafood by the sea"
                    value={s.tagline || ""}
                    onChange={(e) => set("tagline", e.target.value)}
                  />
                </label>
                <label className="field">
                  Small green badge (optional)
                  <input
                    className="input"
                    maxLength={30}
                    placeholder="100% Vegetarian"
                    value={s.highlight || ""}
                    onChange={(e) => set("highlight", e.target.value)}
                  />
                </label>
              </div>

              <div className="set-sep" />

              <div className="stack" style={{ gap: 10 }}>
                <div className="muted" style={{ fontSize: ".82rem" }}>
                  Customers see Open or Closed on the menu. Leave the hours empty to hide it.
                </div>
                <div className="grid2">
                  <label className="field">
                    Opens at
                    <input
                      className="input"
                      type="time"
                      value={s.openTime || ""}
                      onChange={(e) => set("openTime", e.target.value)}
                    />
                  </label>
                  <label className="field">
                    Closes at
                    <input
                      className="input"
                      type="time"
                      value={s.closeTime || ""}
                      onChange={(e) => set("closeTime", e.target.value)}
                    />
                  </label>
                </div>
              </div>

              <div className="set-sep" />

              <div className="grid2">
                <label className="field">
                  WhatsApp number (with country code)
                  <input
                    className="input"
                    placeholder="94771234567"
                    value={s.whatsapp || ""}
                    onChange={(e) => set("whatsapp", e.target.value)}
                  />
                </label>
                <label className="field">
                  Review link (Google Maps, Facebook...)
                  <input
                    className="input"
                    placeholder="https://"
                    value={s.reviewUrl || ""}
                    onChange={(e) => set("reviewUrl", e.target.value)}
                  />
                </label>
              </div>
            </div>
          </section>

          {/* 4. Order waiting experience */}
          <section id="sec-wait" className="set-section">
            <div className="set-aside">
              <div className="set-icon" aria-hidden>
                <svg viewBox="0 0 24 24">
                  <polygon points="23 7 16 12 23 17 23 7" />
                  <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                </svg>
              </div>
              <h2>Order wait experience</h2>
              <p>Configure what customers see on the order tracking screen while their food is being prepared.</p>
            </div>

            <div className="card set-panel">
              <div className="grid2">
                <label className="field">
                  Usual preparation time (minutes)
                  <input
                    className="input"
                    type="number"
                    min={1}
                    max={120}
                    value={s.prepMinutes ?? 10}
                    onChange={(e) => set("prepMinutes", Number(e.target.value))}
                  />
                </label>
                <label className="field">
                  Kitchen video link (optional .mp4)
                  <input
                    className="input"
                    placeholder="https://.../kitchen.mp4"
                    value={s.kitchenVideoUrl || ""}
                    onChange={(e) => set("kitchenVideoUrl", e.target.value)}
                  />
                </label>
              </div>
              <div className="muted" style={{ fontSize: ".82rem" }}>
                Customers see a countdown and this short looping video while they wait for their order.
              </div>
            </div>
          </section>

          {/* 5. Languages, Tables & Plan */}
          <section id="sec-plan" className="set-section">
            <div className="set-aside">
              <div className="set-icon" aria-hidden>
                <svg viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="2" y1="12" x2="22" y2="12" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
              </div>
              <h2>Languages, tables &amp; plan</h2>
              <p>Select supported menu languages, table QR capacity, and review your public menu address and subscription.</p>
            </div>

            <div className="card set-panel">
              <div className="stack" style={{ gap: 8 }}>
                <div className="set-subhead">Menu languages</div>
                <div className="set-lang-grid">
                  {LANGS.map((l) => {
                    const checked = s.languages.includes(l);
                    return (
                      <label className={`set-lang-pill${checked ? " on" : ""}`} key={l}>
                        <input type="checkbox" checked={checked} onChange={() => toggleLang(l)} />
                        <span>{LANG_LABEL[l]}</span>
                        <small>{l.toUpperCase()}</small>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid2">
                <div className="field">
                  Default language
                  <LangSelect
                    langs={s.languages}
                    value={s.defaultLang}
                    onChange={(l) => set("defaultLang", l)}
                    className="input set-lang-btn"
                    wrapClassName="set-lang-wrap"
                    showSingle
                    ariaLabel="Default language"
                  />
                </div>
                <label className="field">
                  Number of tables (QR)
                  <input
                    className="input"
                    type="number"
                    min={0}
                    max={200}
                    placeholder="e.g. 10"
                    value={s.tableCount}
                    onChange={(e) => set("tableCount", Number(e.target.value))}
                  />
                </label>
              </div>

              <div className="set-sep" />

              <div className="set-meta-box">
                <div className="grow stack" style={{ gap: 4, minWidth: 0 }}>
                  <div className="set-subhead">Menu address &amp; Plan</div>
                  <a className="tbl-link set-url" href={s.menuUrl} target="_blank" rel="noreferrer">
                    {s.menuUrl}
                  </a>
                </div>
                <div className="row" style={{ gap: 8 }}>
                  <button type="button" className="btn small ghost" onClick={copyMenuUrl}>
                    {copied ? "Copied!" : "Copy link"}
                  </button>
                  <span className="badge" style={{ textTransform: "capitalize" }}>
                    {s.plan}
                  </span>
                  <span className={`badge ${s.status}`} style={{ textTransform: "capitalize" }}>
                    {s.status}
                  </span>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="set-footer-bar">
          <span className="muted" style={{ fontSize: ".84rem" }}>
            Remember to save after updating text, hours, colours or table count.
          </span>
          <button className="btn" disabled={busy || !!uploading}>
            {busy ? "Saving..." : "Save settings"}
          </button>
        </div>
      </form>
      {cropPending && (
        <ImageCropModal
          file={cropPending.file}
          aspect={cropPending.kind === "cover" ? 8 / 3 : 1}
          outputWidth={cropPending.kind === "cover" ? 1600 : 800}
          outputHeight={cropPending.kind === "cover" ? 600 : 800}
          title={cropPending.kind === "cover" ? "Crop cover image" : "Crop shop logo"}
          onCancel={() => setCropPending(null)}
          onConfirm={(cropped) => {
            const kind = cropPending.kind;
            setCropPending(null);
            uploadImage(cropped, kind);
          }}
        />
      )}
    </main>
  );
}
