"use client";
import { useEffect, useMemo, useState } from "react";
import { LANG_LABEL, UI, pick, rs } from "@/lib/i18n";
import type { Lang } from "@/lib/models";
import type { PublicMenu } from "@/lib/publicMenu";

const ICONS: [RegExp, string][] = [
  [/tea|chai|coffee|brew|cafe|latte|தேநீர்|தேனீர்|கோப்பி|තේ|කෝපි/i, "☕"],
  [/snack|short|bite|vadai|samosa|roll|பலகாரம்|சிற்றுண்டி|කෑම/i, "🧁"],
  [/meal|rice|kottu|biryani|curry|lunch|dinner|சாப்பாடு|கொத்து|බත්/i, "🍛"],
  [/burger|sandwich|bun/i, "🍔"],
  [/pizza/i, "🍕"],
  [/juice|drink|beverage|shake|soda|பானம்|ஜூஸ்|බීම/i, "🥤"],
  [/dessert|cake|sweet|ice|pudding|இனிப்பு|කේක්/i, "🍰"],
  [/noodle|pasta|fried/i, "🍜"],
  [/breakfast|egg|hopper|string|dosa|இடியப்பம்|தோசை/i, "🍳"],
];
const iconFor = (name: string) => ICONS.find(([re]) => re.test(name))?.[1] || "🍽️";

// Item "flies" into the cart (panel on desktop, bar/icon on phones)
function flyToCart(from: HTMLElement, img?: string) {
  try {
    const targets = [".rf-order-h svg", ".rf-bar span svg", ".rf-cart"];
    const to = targets.map((s) => document.querySelector<HTMLElement>(s)).find((el) => el && el.getClientRects().length > 0);
    if (!to) return;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    const dot = document.createElement(img ? "img" : "div");
    if (img) (dot as HTMLImageElement).src = img;
    Object.assign(dot.style, { position: "fixed", zIndex: "9999", left: a.left + a.width / 2 - 28 + "px", top: a.top + a.height / 2 - 28 + "px", width: "56px", height: "56px", borderRadius: "50%", objectFit: "cover", background: "var(--brand, #0e9f6e)", boxShadow: "0 10px 24px rgba(0,0,0,.3)", pointerEvents: "none" });
    document.body.appendChild(dot);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const anim = dot.animate([
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 70}px) scale(.8)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(.2)`, opacity: .3 },
    ], { duration: 650, easing: "cubic-bezier(.5,0,.7,.4)" });
    anim.onfinish = () => dot.remove();
  } catch {}
}

export default function MenuView({ menu, table, orderToken }: { menu: PublicMenu; table: number; orderToken?: string }) {
  const r = menu.restaurant;
  const langs = r.languages as Lang[];
  const [lang, setLang] = useState<Lang>(r.defaultLang as Lang);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [open, setOpen] = useState(false);
  const [custName, setCustName] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [orderErr, setOrderErr] = useState("");
  const [lastOrder, setLastOrder] = useState("");
  const [sort, setSort] = useState("menu");
  const [hideSold, setHideSold] = useState(false);
  const [filt, setFilt] = useState(false);
  const [fav, setFav] = useState<string[]>([]);
  const [openState, setOpenState] = useState<boolean | null>(null);

  // Open / Closed from the shop's opening hours (Sri Lanka time)
  useEffect(() => {
    if (!r.openTime || !r.closeTime) return setOpenState(null);
    const calc = () => {
      const now = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Colombo", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
      const [o, c] = [r.openTime, r.closeTime];
      setOpenState(o <= c ? now >= o && now < c : now >= o || now < c); // handles late-night closing (e.g. 18:00-02:00)
    };
    calc();
    const id = setInterval(calc, 60000);
    return () => clearInterval(id);
  }, [r.openTime, r.closeTime]);

  // Remember the customer's language on this phone
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`sm-lang-${r.slug}`) as Lang | null;
      if (saved && langs.includes(saved)) setLang(saved);
    } catch {}
  }, [r.slug]);
  useEffect(() => {
    if (!orderToken) return;
    try { setLastOrder(localStorage.getItem(`sm-order-${orderToken}`) || ""); } catch {}
  }, [orderToken]);
  useEffect(() => { try { setFav(JSON.parse(localStorage.getItem(`sm-fav-${r.slug}`) || "[]")); } catch {} }, [r.slug]);
  const toggleFav = (id: string) => setFav((f) => {
    const n = f.includes(id) ? f.filter((x) => x !== id) : [...f, id];
    try { localStorage.setItem(`sm-fav-${r.slug}`, JSON.stringify(n)); } catch {}
    return n;
  });
  const chooseLang = (l: Lang) => {
    setLang(l);
    try { localStorage.setItem(`sm-lang-${r.slug}`, l); } catch {}
  };

  const t = UI[lang];
  const needle = q.trim().toLowerCase();

  const visible = useMemo(
    () =>
      menu.categories
        .filter((c) => cat === "all" || c.id === cat)
        .map((c) => ({
          ...c,
          items: c.items.filter((i) => {
            if (!needle) return true;
            const hay = [i.name.ta, i.name.en, i.name.si, i.description.en].join(" ").toLowerCase();
            return hay.includes(needle);
          }),
        }))
        .filter((c) => c.items.length),
    [menu, cat, needle]
  );

  const popularIds = useMemo(() => new Set(menu.popular.map((p) => p.id)), [menu]);
  const allItems = useMemo(() => menu.categories.flatMap((c) => c.items), [menu]);
  const picked = allItems.filter((i) => picks[i.id] > 0);
  const total = picked.reduce((s, i) => s + i.price * picks[i.id], 0);
  const count = picked.reduce((s, i) => s + picks[i.id], 0);
  const bump = (id: string, d: number) => setPicks((p) => ({ ...p, [id]: Math.max(0, (p[id] || 0) + d) }));

  async function placeOrder() {
    if (!orderToken) return;
    setSending(true); setOrderErr("");
    const res = await fetch("/api/public/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: orderToken, name: custName, note, items: picked.map((i) => ({ id: i.id, qty: picks[i.id] })) }),
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { setSending(false); return setOrderErr(d.error || "Could not place the order"); }
    try { localStorage.setItem(`sm-order-${orderToken}`, d.orderId); } catch {}
    window.location.href = `/o/${d.orderId}`;
  }

  const orderModal = open ? (
<div className="modal-back" onClick={() => setOpen(false)}>
          <div className="modal stack" onClick={(e) => e.stopPropagation()}>
            <div className="row spread">
              <h2 style={{ margin: 0 }}>{orderToken ? t.yourOrder : t.myPicks}{table > 0 ? ` · ${t.table} ${table}` : ""}</h2>
              <button className="btn small ghost" onClick={() => setOpen(false)}>x</button>
            </div>
            {picked.length === 0 ? (
              <div className="rf-empty" style={{ padding: "22px 0" }}>
                <span>🛒</span>
                <b>Cart is empty</b>
                <p style={{ marginTop: 4 }}>{t.pickHint}</p>
              </div>
            ) : (
              <>
                {picked.map((i) => (
                  <div className="row spread" key={i.id} style={{ flexWrap: "nowrap" }}>
                    <span style={{ fontSize: "1.05rem" }}>{picks[i.id]} x {pick(i.name, lang)}</span>
                    <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
                      <b>{rs(i.price * picks[i.id])}</b>
                      <button
                        type="button"
                        className="btn small danger"
                        aria-label={`Remove ${pick(i.name, lang)}`}
                        onClick={() => setPicks((p) => {
                          const n = { ...p };
                          delete n[i.id];
                          return n;
                        })}
                      >✕</button>
                    </div>
                  </div>
                ))}
                <div className="row spread" style={{ borderTop: "1px solid var(--line)", paddingTop: 10, fontSize: "1.2rem" }}>
                  <b>{t.total}</b><b className="price">{rs(total)}</b>
                </div>
                {orderToken && (
                  <>
                    <input className="input" placeholder={t.yourName} value={custName} maxLength={40} onChange={(e) => setCustName(e.target.value)} />
                    <input className="input" placeholder={t.note} value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} />
                    <div className="muted" style={{ textAlign: "center" }}>{t.cashOnly}</div>
                    {orderErr && <div className="err">{orderErr}</div>}
                    <button className="btn" disabled={sending} onClick={placeOrder}>{sending ? t.sending : t.placeOrder}</button>
                  </>
                )}
                <button className="btn ghost" onClick={() => { setPicks({}); setOpen(false); }}>{t.clear}</button>
              </>
            )}
          </div>
        </div>
  ) : null;

  const cartBar = count > 0 && !open && (
    <div className="picks-bar">
      <button className="inner cartbar" onClick={() => setOpen(true)}>
        <span>🛒 {count} {t.inCart}</span>
        <b>{orderToken ? t.viewOrder : t.showStaff} · {rs(total)} →</b>
      </button>
    </div>
  );

  const flat = (() => {
    let l = visible.flatMap((c) => c.items);
    if (hideSold) l = l.filter((i) => i.available);
    if (sort === "low") l = [...l].sort((a, b) => a.price - b.price);
    if (sort === "high") l = [...l].sort((a, b) => b.price - a.price);
    return l;
  })();
  const showPop = cat === "all" && !needle && menu.popular.length > 0;
  const heading = cat === "all" ? t.exploreMenu : pick(menu.categories.find((c) => c.id === cat)?.name || {}, lang);

  const heart = (id: string) => (
    <button className={`rf-heart ${fav.includes(id) ? "on" : ""}`} onClick={() => toggleFav(id)} aria-label="Favourite">
      <svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 21s-7.5-4.6-9.6-9.2C1 8.5 2.8 5 6.2 5c2 0 3.2 1 3.8 2 .6-1 1.8-2 3.8-2 3.4 0 5.2 3.5 3.8 6.8C19.5 16.4 12 21 12 21z" /></svg>
    </button>
  );
  // photo flies from the card into the cart, then the cart bumps
  const fly = (btn: HTMLElement) => {
    try {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const card = btn.closest("article");
      const img = card?.querySelector("img") as HTMLImageElement | null;
      const from = (img || btn).getBoundingClientRect();
      const targets = [".rf-order-h", ".rf-bar button", ".rf-cart"].map((s) => document.querySelector(s) as HTMLElement | null);
      const target = targets.find((el) => el && el.getBoundingClientRect().width > 0);
      if (!target) return;
      const to = target.getBoundingClientRect();
      const size = Math.min(from.width, 84);
      const ghost = document.createElement("div");
      ghost.className = "rf-fly";
      ghost.style.cssText = `left:${from.left + from.width / 2 - size / 2}px;top:${from.top + from.height / 2 - size / 2}px;width:${size}px;height:${size}px;` + (img ? `background-image:url("${img.currentSrc || img.src}")` : "");
      document.body.appendChild(ghost);
      const dx = to.left + Math.min(to.width / 2, 40) - (from.left + from.width / 2);
      const dy = to.top + to.height / 2 - (from.top + from.height / 2);
      const a = ghost.animate(
        [{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 60}px) scale(.7)`, opacity: 1, offset: 0.55 }, { transform: `translate(${dx}px,${dy}px) scale(.15)`, opacity: 0.2 }],
        { duration: 750, easing: "cubic-bezier(.5,0,.3,1)" }
      );
      a.onfinish = () => { ghost.remove(); target.classList.remove("rf-bump"); void target.offsetWidth; target.classList.add("rf-bump"); };
    } catch {}
  };
  const addBtn = (i: { id: string; available: boolean; imageUrl?: string }, round = false) => !i.available ? null : picks[i.id] > 0 ? (
    <span className="qty">
      <button onClick={() => bump(i.id, -1)} aria-label="less">-</button><b>{picks[i.id]}</b><button onClick={() => bump(i.id, 1)} aria-label="more">+</button>
    </span>
  ) : <button className={`rf-add ${round ? "round" : ""}`} onClick={(e) => { fly(e.currentTarget); bump(i.id, 1); }}>{round ? "+" : <>+ {t.add}</>}</button>;

  return (
    <div className="m-wrap rf" style={{ ["--brand" as any]: r.brandColor, ...(r.brandColor2 ? { ["--brand2" as any]: r.brandColor2 } : {}) }}>
      <header className="rf-top">
        <div className="rf-top-in">
          <div className="rf-id">
            {r.logoUrl && <img className="rf-logo" src={r.logoUrl} alt="" />}
            <div>
              <h1>{r.name}</h1>
              {r.tagline && <p>{r.tagline}</p>}
            </div>
          </div>
          {openState !== null && (
            <div className="rf-open">
              <span className={`rf-pill ${openState ? "on" : "off"}`}><i />{openState ? t.openNow : t.closedNow}</span>
              <span className="rf-hours"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>{r.openTime} – {r.closeTime}</span>
            </div>
          )}
          <div className="rf-actions">
            {orderToken && lastOrder && <a className="rf-track hd" href={`/o/${lastOrder}`}><i />{t.trackOrder}<span>→</span></a>}
            {r.whatsapp && <a className="rf-ic wa" href={`https://wa.me/${r.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" aria-label="WhatsApp"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.100L2 22l5-1.300A10 10 0 1 0 12 2zm5.2 14.200c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.800s.7-2 1-2.300c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.500l.8 1.900c.1.2.1.4 0 .600l-.4.600c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.600-.1l.9-1.100c.2-.3.4-.2.6-.1l1.8.9c.3.1.5.2.5.3.1.2.1.8-.1 1.300z" /></svg></a>}
            {r.phone && <a className="rf-ic" href={`tel:${r.phone.replace(/\s/g, "")}`} aria-label="Call"><svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M6.6 10.800a15 15 0 0 0 6.6 6.600l2.2-2.200a1 1 0 0 1 1-.2c1.1.4 2.3.6 3.6.6a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.500a1 1 0 0 1 1 1c0 1.3.2 2.5.6 3.600a1 1 0 0 1-.2 1z" /></svg></a>}
            {langs.length > 1 && (
              <select className="rf-lang" value={lang} onChange={(e) => chooseLang(e.target.value as Lang)} aria-label="Language">
                {langs.map((l) => <option key={l} value={l}>{LANG_LABEL[l]}</option>)}
              </select>
            )}
            <button className="rf-cart" onClick={() => setOpen(true)} aria-label="Cart">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M2 3h3l2.6 12.400a2 2 0 0 0 2 1.600h7.800a2 2 0 0 0 2-1.500L21 7H6" /></svg>
              {count > 0 && <em key={count}>{count}</em>}
            </button>
          </div>
        </div>
      </header>

      <div className="rf-body">
        <div className={`rf-banner ${r.coverUrl ? "" : "plain"}`}>
          {r.coverUrl ? <img src={r.coverUrl} alt="" /> : <div><b>{r.highlight || r.name}</b>{r.tagline && <span>{r.tagline}</span>}</div>}
        </div>

        {orderToken && lastOrder && <a className="rf-track mb" href={`/o/${lastOrder}`}><i />{t.trackOrder}<span>→</span></a>}
        {(r.whatsapp || r.reviewUrl) && (
          <div className="rf-quick">
            {r.whatsapp && <a className="wa" href={`https://wa.me/${r.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">WhatsApp</a>}
            {r.reviewUrl && <a href={r.reviewUrl} target="_blank" rel="noreferrer">⭐ {t.review}</a>}
          </div>
        )}

        <div className="rf-grid">
          <main className="rf-main">
            <div className="rf-searchrow">
            <div className="rf-search">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>
              <input type="search" placeholder={t.search} value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div className="rf-filter">
              <button className={`rf-filter-btn ${filt || sort !== "menu" || hideSold ? "on" : ""}`} onClick={() => setFilt(!filt)} aria-label="Filter">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></svg>
              </button>
              {filt && (
                <div className="rf-pop-menu">
                  {([["menu", "Menu order"], ["low", "Price: low to high"], ["high", "Price: high to low"]] as const).map(([k, l]) => (
                    <button key={k} className={sort === k ? "on" : ""} onClick={() => { setSort(k); setFilt(false); }}>{l}</button>
                  ))}
                  <label><input type="checkbox" checked={hideSold} onChange={(e) => setHideSold(e.target.checked)} /> Hide sold out</label>
                </div>
              )}
            </div>
            {r.phone && r.phone.replace(/[^\d+]/g, "") && (
              <a className="rf-call-btn" href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} aria-label={`Call ${r.name}`} title={`Call ${r.phone}`}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
              </a>
            )}
            </div>

            <div className="rf-cats">
              <button className={`rf-cat ${cat === "all" ? "on" : ""}`} onClick={() => setCat("all")}><span><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></svg></span>{t.all}</button>
              {menu.categories.map((c) => (
                <button key={c.id} className={`rf-cat ${cat === c.id ? "on" : ""}`} onClick={() => setCat(c.id)}><span>{iconFor(`${c.name.en} ${pick(c.name, lang)}`)}</span>{pick(c.name, lang)}</button>
              ))}
            </div>

            {showPop && (
              <section className="rf-sec">
                <h2 className="rf-h"><span>🔥</span>{t.mostOrdered}</h2>
                <div className="rf-pops">
                  {menu.popular.map((i, n) => (
                    <article className={`rf-pop ${i.available ? "" : "sold"}`} key={i.id} style={{ ["--d" as any]: `${n * 70}ms` }}>
                      <div className="rf-pop-img">
                        {i.imageUrl ? <img src={i.imageUrl} alt={pick(i.name, lang)} loading="lazy" /> : <span>🍽️</span>}
                        {n === 0 && <em className="rf-tag">🔥 {t.popularTag}</em>}
                      </div>
                      <div className="rf-pop-body">
                        <h3>{pick(i.name, lang)}</h3>
                        {pick(i.description, lang) && <p>{pick(i.description, lang)}</p>}
                        <div className="rf-row"><span className="rf-price">{rs(i.price)}</span>{addBtn(i, true)}</div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            <section className="rf-sec">
              <h2 className="rf-h bar">{showPop ? "All Items" : heading}<small>{flat.length} {t.dishes}</small></h2>
              {menu.categories.length === 0 && <p className="m-foot">{t.empty}</p>}
              {menu.categories.length > 0 && flat.length === 0 && <p className="m-foot">{t.noResults}</p>}
              <div className="rf-items">
                {flat.map((i, n) => (
                  <article className={`rf-card ${i.available ? "" : "sold"}`} key={i.id} style={{ ["--d" as any]: `${Math.min(n, 12) * 45}ms` }}>
                    <div className="rf-card-img">
                      {i.imageUrl ? <img src={i.imageUrl} alt={pick(i.name, lang)} loading="lazy" /> : <span>🍽️</span>}
                      {!i.available && <em className="rf-tag dark">{t.soldOut}</em>}
                    </div>
                    <div className="rf-card-body">
                      <h3>{pick(i.name, lang)}</h3>
                      {pick(i.description, lang) && <p>{pick(i.description, lang)}</p>}
                      <div className="rf-row"><span className="rf-price">{rs(i.price)}</span>{addBtn(i)}</div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </main>

          <aside className="rf-side">
            <div className="rf-order">
              <div className="rf-order-h"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M2 3h3l2.6 12.400a2 2 0 0 0 2 1.600h7.800a2 2 0 0 0 2-1.500L21 7H6" /></svg>{orderToken ? t.yourOrder : t.myPicks} ({count})</div>
              <div className="rf-order-b">
                {picked.length === 0 && <div className="rf-empty"><span>🍽️</span><p>{t.pickHint}</p></div>}
                {picked.map((i) => (
                  <div className="rf-line" key={i.id}>
                    {i.imageUrl ? <img src={i.imageUrl} alt="" /> : <span className="ph">🍽️</span>}
                    <div className="grow"><b>{pick(i.name, lang)}</b><span className="rf-price">{rs(i.price)}</span></div>
                    <span className="rf-stepper"><button onClick={() => bump(i.id, -1)} aria-label="less">−</button><b>{picks[i.id]}</b><button onClick={() => bump(i.id, 1)} aria-label="more">+</button></span>
                    <button className="rf-trash" onClick={() => setPicks((p) => ({ ...p, [i.id]: 0 }))} aria-label="Remove"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" /></svg></button>
                  </div>
                ))}
                <div className="rf-sum"><span>{t.total}</span><b key={total}>{rs(total)}</b></div>
                <button className="rf-place" disabled={count === 0} onClick={() => setOpen(true)}>{orderToken ? t.placeOrder : t.showStaff} →</button>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <footer className="rf-powered">{t.poweredBy} <img src="/suvai-logo-dark.png" alt="Suvai Menu" /></footer>

      {count > 0 && !open && (
        <div className="rf-bar">
          <button onClick={() => setOpen(true)}>
            <span><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M2 3h3l2.6 12.400a2 2 0 0 0 2 1.600h7.800a2 2 0 0 0 2-1.500L21 7H6" /></svg>{orderToken ? t.viewOrder : t.myPicks} ({count})</span>
            <b>{rs(total)} →</b>
          </button>
        </div>
      )}

      {orderModal}
    </div>
  );
}
