"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useAnimationFrame, useMotionTemplate, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import Lenis from "lenis";
import { ArrowRight, ChevronDown, Layers, LayoutGrid, MessageCircle, Phone, Search, ShoppingCart, SlidersHorizontal, Tag, Users, UtensilsCrossed, Workflow } from "lucide-react";
import type { LucideIcon } from "lucide-react";

/** Fades + lifts a block into view as it scrolls on screen (Framer Motion). */
export function Reveal({ children, delay = 0, className = "", as: Tag = "div" }: { children: React.ReactNode; delay?: number; className?: string; as?: any }) {
  const M: any = (motion as any)[Tag] || motion.div;
  return (
    <M
      className={className}
      initial={{ opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.75, delay, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {children}
    </M>
  );
}

/** Moves its content a little slower than the page while scrolling (depth effect). */
export function Parallax({ children, offset = 60 }: { children: React.ReactNode; offset?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset]);
  return <div ref={ref}><motion.div style={{ y }}>{children}</motion.div></div>;
}

/** Thin progress bar at the top that fills as you scroll the page. */
export function ScrollBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });
  return <motion.div className="sp-progress" style={{ scaleX }} aria-hidden />;
}

let activeLenis: Lenis | null = null;

function scrollToSection(id: string) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (id === "top") {
    if (activeLenis) activeLenis.scrollTo(0);
    else window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    return;
  }
  const el = document.getElementById(id);
  if (!el) return;
  if (activeLenis) activeLenis.scrollTo(el);
  else el.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
}

/** Navigates to a page section without adding `#...` to the browser URL. */
export function SectionLink({
  to,
  homePrefix = "",
  className,
  onClick,
  children,
}: {
  to: string;
  homePrefix?: string;
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.();
    if (homePrefix) {
      try {
        if (to !== "top") sessionStorage.setItem("sm-scroll-to", to);
        else sessionStorage.removeItem("sm-scroll-to");
      } catch {}
      return;
    }
    e.preventDefault();
    scrollToSection(to);
  };

  if (homePrefix) {
    return (
      <Link href={homePrefix} className={className} onClick={handleClick}>
        {children}
      </Link>
    );
  }
  return (
    <a href="/" className={className} onClick={handleClick}>
      {children}
    </a>
  );
}

/** Lenis smooth scrolling for the whole page (skipped when the visitor prefers reduced motion). */
export function SmoothScroll() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let lenis: Lenis | null = null;
    if (!reduced) {
      lenis = new Lenis({ duration: 1.15 });
      activeLenis = lenis;
      const loop = (t: number) => { lenis!.raf(t); raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
    }

    let pending = "";
    try {
      pending = sessionStorage.getItem("sm-scroll-to") || "";
      if (pending) sessionStorage.removeItem("sm-scroll-to");
    } catch {}
    if (!pending && window.location.hash) {
      pending = window.location.hash.slice(1);
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    if (pending) {
      requestAnimationFrame(() => scrollToSection(pending));
    }

    return () => {
      cancelAnimationFrame(raf);
      if (lenis) {
        if (activeLenis === lenis) activeLenis = null;
        lenis.destroy();
      }
    };
  }, []);
  return null;
}

/** Nav bar visible at the top of the page that smoothly disappears once you scroll down. */
export function StickyNav({ children }: { children: React.ReactNode }) {
  const [stuck, setStuck] = useState(false);
  const [hidden, setHidden] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      setStuck(y > 24);
      const drawerOpen = Boolean(ref.current?.querySelector(".sp-drawer.open"));
      setHidden(!drawerOpen && y > 40);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header ref={ref} className={`sp-nav${stuck ? " stuck" : ""}${hidden ? " hidden" : ""}`}>
      {children}
    </header>
  );
}

/** Shared top navigation bar for the landing, contact, and book-demo pages. */
export function LandingNav({
  homePrefix = "",
  active,
}: {
  homePrefix?: string;
  active?: "contact" | "book-demo";
}) {
  return (
    <StickyNav>
      <div className="bar">
        <SectionLink to="top" homePrefix={homePrefix}>
          <img src="/suvai-nav-logo.png" alt="Suvai Menu" />
        </SectionLink>
        <nav className="links">
          {NAV_LINKS.map(([id, label]) => (
            <SectionLink key={id} to={id} homePrefix={homePrefix}>{label}</SectionLink>
          ))}
          <Link href="/contact" className={active === "contact" ? "on" : undefined}>Contact</Link>
        </nav>
        <div className="right">
          <Link className="sp-btn green" href="/book-demo" aria-current={active === "book-demo" ? "page" : undefined}>Book a demo</Link>
          <MobileMenu homePrefix={homePrefix} active={active} />
        </div>
      </div>
    </StickyNav>
  );
}

/** Counts up to a number when visible. */
export function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [v, setV] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(), dur = 1400;
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / dur);
        setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  return <div className="n" ref={ref}>{v}{suffix}</div>;
}

type L = "en" | "ta" | "si";
const JALANI_DEMO: Record<
  L,
  {
    shop: string;
    sub: string;
    langLabel: string;
    search: string;
    all: string;
    cats: [string, string, string];
    mostOrdered: string;
    allItems: string;
    dishes: string;
    add: string;
    view: string;
    items: { idx: number; name: string; price: number; img: string; desc?: string }[];
  }
> = {
  en: {
    shop: "Jalani's Kitchen",
    sub: "Table 4",
    langLabel: "English",
    search: "Search the menu",
    all: "All",
    cats: ["Short eats", "Mojito", "Milkshakes"],
    mostOrdered: "Most ordered",
    allItems: "All Items",
    dishes: "11 dishes",
    add: "+ Add",
    view: "Place order →",
    items: [
      { idx: 0, name: "Chocolate Milkshake", price: 550, img: "/demo/item-milkshake.jpg" },
      { idx: 1, name: "Special Rose Falooda", price: 500, img: "/demo/item-falooda.jpg" },
      {
        idx: 2,
        name: "Samosas",
        price: 100,
        img: "/demo/item-samosas.jpg",
        desc: "Crispy, golden triangular pastry stuffed with a savory...",
      },
    ],
  },
  ta: {
    shop: "ஜலானிஸ் கிச்சன்",
    sub: "மேசை 4",
    langLabel: "தமிழ்",
    search: "மெனுவில் தேடுங்கள்",
    all: "அனைத்தும்",
    cats: ["சிற்றுண்டி", "மொஜிட்டோ", "மில்க்ஷேக்"],
    mostOrdered: "அதிகம் ஆர்டர்",
    allItems: "அனைத்து உணவுகள்",
    dishes: "11 உணவுகள்",
    add: "+ சேர்",
    view: "ஆர்டர் செய் →",
    items: [
      { idx: 0, name: "சாக்லேட் மில்க்ஷேக்", price: 550, img: "/demo/item-milkshake.jpg" },
      { idx: 1, name: "ஸ்பெஷல் ரோஸ் பலூடா", price: 500, img: "/demo/item-falooda.jpg" },
      {
        idx: 2,
        name: "சமோசா",
        price: 100,
        img: "/demo/item-samosas.jpg",
        desc: "மொறுமொறுப்பான பொன்னிற சமோசா, மசாலா உருளை நிரப்பியது...",
      },
    ],
  },
  si: {
    shop: "ජලානිස් කිචන්",
    sub: "මේසය 4",
    langLabel: "සිංහල",
    search: "මෙනුවේ සොයන්න",
    all: "සියල්ල",
    cats: ["කෙටි කෑම", "මොජිටෝ", "මිල්ක්ෂේක්"],
    mostOrdered: "වැඩිම ඇණවුම්",
    allItems: "සියලුම කෑම",
    dishes: "කෑම 11",
    add: "+ එකතු",
    view: "ඇණවුම් කරන්න →",
    items: [
      { idx: 0, name: "චොකලට් මිල්ක්ෂේක්", price: 550, img: "/demo/item-milkshake.jpg" },
      { idx: 1, name: "ස්පෙෂල් රෝස් ෆලූඩා", price: 500, img: "/demo/item-falooda.jpg" },
      {
        idx: 2,
        name: "සමෝසා",
        price: 100,
        img: "/demo/item-samosas.jpg",
        desc: "රසවත් කුළුබඩු මිශ්‍ර පිරවුමක් සහිත හැපෙනසුළු සමෝසා...",
      },
    ],
  },
};
const COLORS = ["#0c7d56", "#2f6db5", "#1f4d3a", "#e5384f", "#6b5bd6"];
const COLOR_NAMES: Record<string, string> = {
  "#0c7d56": "Emerald",
  "#2f6db5": "Ocean",
  "#1f4d3a": "Forest",
  "#e5384f": "Berry",
  "#6b5bd6": "Violet",
};
const ITEM_PRICES = [550, 500, 100];
const ORDER_STEPS = ["Processing", "Confirmed", "Preparing", "Served"] as const;
const DEPTH_SLICES = [-2, -4, -6, -8, -10];

/** Extruded 3D chassis slices so the phone body shows real thickness from every tilt angle. */
function PhoneDepth() {
  return (
    <>
      {DEPTH_SLICES.map((z) => (
        <span key={z} className="phone-depth" style={{ transform: `translateZ(${z}px)` }} aria-hidden />
      ))}
    </>
  );
}

/** Interactive 3D tilt & hover lift container for the hero phone stage. */
export function HeroStage3D({ children }: { children: React.ReactNode }) {
  const hovered = useMotionValue(0);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const hoverSpring = useSpring(hovered, { stiffness: 170, damping: 22 });
  const rotateX = useSpring(useTransform(rawY, [-0.5, 0.5], [10, -10]), { stiffness: 140, damping: 18 });
  const rotateY = useSpring(useTransform(rawX, [-0.5, 0.5], [-13, 13]), { stiffness: 140, damping: 18 });
  const y = useTransform(hoverSpring, [0, 1], [0, -12]);
  const scale = useTransform(hoverSpring, [0, 1], [1, 1.035]);

  const onEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    hovered.set(1);
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    hovered.set(1);
    const r = e.currentTarget.getBoundingClientRect();
    rawX.set(Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5)));
    rawY.set(Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5)));
  };
  const onLeave = () => {
    hovered.set(0);
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <div className="phone-stage" onPointerEnter={onEnter} onPointerMove={onMove} onPointerLeave={onLeave}>
      <motion.div className="phone-stage-3d" style={{ rotateX, rotateY, y, scale }}>
        {children}
      </motion.div>
    </div>
  );
}

const CAT_IMGS = ["/demo/cat-shorteats.jpg", "/demo/cat-mojito.jpg", "/demo/cat-milkshakes.jpg"];

function JalaniPhoneScreen({
  lang = "en",
  color = COLORS[0],
  counts,
  onBump,
  onOrder,
  orderText,
  totalItems = 0,
  totalPrice = 0,
  cartLabel = "",
  currency = "Rs.",
  glare,
  compact = false,
}: {
  lang?: L;
  color?: string;
  counts?: number[];
  onBump?: (idx: number, delta: number) => void;
  onOrder?: () => void;
  orderText?: string;
  totalItems?: number;
  totalPrice?: number;
  cartLabel?: string;
  currency?: string;
  glare?: React.ReactNode;
  compact?: boolean;
}) {
  const d = JALANI_DEMO[lang];
  const unit = Array.from({ length: Math.ceil(4 / d.items.length) }, () => d.items).flat();
  const loopItems = [...unit, ...unit];
  const samosa = d.items[2];
  const samosaQty = counts?.[2] || 0;
  const interactive = Boolean(onBump);

  return (
    <div className={`phone-screen ph-real${interactive ? " has-cart" : ""}${compact ? " compact" : ""}`} style={{ ["--brand" as any]: color }}>
      {glare}
      <div className="ph-real-top">
        <div className="ph-real-brand">
          <span className="ph-real-logo" aria-hidden="true">
            <UtensilsCrossed size={12} strokeWidth={2.2} />
          </span>
          <b>{d.shop}</b>
        </div>
        <div className="ph-real-actions">
          <span className="ph-real-lang">
            {d.langLabel} <ChevronDown size={9} strokeWidth={2.4} aria-hidden="true" />
          </span>
          <span className="ph-real-cart" aria-hidden="true">
            <ShoppingCart size={11} strokeWidth={2.2} />
            {interactive && totalItems > 0 && <em>{totalItems}</em>}
          </span>
        </div>
      </div>

      <div className="ph-real-body">
        <div className="ph-real-banner">
          <img src="/demo/jalani-banner.jpg" alt="Jalani's Kitchen - Good Food, Good Mood" />
        </div>

        <div className="ph-real-search-row">
          <div className="ph-real-search">
            <Search size={10} strokeWidth={2.2} aria-hidden="true" />
            <span>{d.search}</span>
          </div>
          <span className="ph-real-ic" aria-hidden="true">
            <SlidersHorizontal size={10} strokeWidth={2.1} />
          </span>
          <span className="ph-real-ic" aria-hidden="true">
            <Phone size={10} strokeWidth={2.1} />
          </span>
        </div>

        <div className="ph-real-cats">
          <div className="ph-real-cat on">
            <span className="ph-real-cat-box">
              <LayoutGrid size={12} strokeWidth={2} aria-hidden="true" />
            </span>
            <span>{d.all}</span>
          </div>
          {d.cats.map((label, ci) => (
            <div className="ph-real-cat" key={ci}>
              <img src={CAT_IMGS[ci]} alt={label} />
              <span>{label}</span>
            </div>
          ))}
        </div>

        <div className="ph-real-sec">
          <div className="ph-real-h">{d.mostOrdered}</div>
          <div className="ph-real-pops">
            <div className="ph-real-pops-track">
              {loopItems.map((item, idx) => {
                const qty = counts?.[item.idx] || 0;
                return (
                  <article className="ph-real-pop" key={`${item.idx}-${idx}`} aria-hidden={idx >= unit.length || undefined}>
                    <img src={item.img} alt={item.name} />
                    <b>{item.name}</b>
                    <div className="ph-real-pop-foot">
                      <span>{currency} {item.price}</span>
                      {interactive && onBump ? (
                        qty > 0 ? (
                          <div className="ph-real-qty">
                            <button type="button" onClick={() => onBump(item.idx, -1)} aria-label={`Remove ${item.name}`}>−</button>
                            <span>{qty}</span>
                            <button type="button" onClick={() => onBump(item.idx, 1)} aria-label={`Add ${item.name}`}>+</button>
                          </div>
                        ) : (
                          <button type="button" className="ph-real-add" onClick={() => onBump(item.idx, 1)} aria-label={`Add ${item.name}`}>+</button>
                        )
                      ) : (
                        <i>+</i>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>

        <div className="ph-real-sec">
          <div className="ph-real-h bar">
            <span>{d.allItems}</span>
            <small>{d.dishes}</small>
          </div>
          <article className="ph-real-card">
            <img src={samosa.img} alt={samosa.name} />
            <div className="ph-real-card-info">
              <b>{samosa.name}</b>
              <p>{samosa.desc}</p>
              <div className="ph-real-card-foot">
                <span>{currency} {samosa.price}</span>
                {interactive && onBump ? (
                  samosaQty > 0 ? (
                    <div className="ph-real-qty">
                      <button type="button" onClick={() => onBump(samosa.idx, -1)} aria-label={`Remove ${samosa.name}`}>−</button>
                      <span>{samosaQty}</span>
                      <button type="button" onClick={() => onBump(samosa.idx, 1)} aria-label={`Add ${samosa.name}`}>+</button>
                    </div>
                  ) : (
                    <button type="button" className="ph-real-add-pill" onClick={() => onBump(samosa.idx, 1)}>{d.add}</button>
                  )
                ) : (
                  <em>{d.add}</em>
                )}
              </div>
            </div>
          </article>
        </div>
      </div>

      {interactive && (
        <button type="button" className="ph-real-bar" onClick={onOrder}>
          <span>{totalItems > 0 ? `${cartLabel} · ${currency} ${totalPrice}` : "0 items"}</span>
          <span>{orderText || d.view}</span>
        </button>
      )}
    </div>
  );
}

/** Hero 3D phone displaying Jalani's Kitchen customer menu preview with a green header. */
export function PhoneDemo() {
  return (
    <div className="phone" style={{ ["--brand" as any]: COLORS[0] }}>
      <PhoneDepth />
      <JalaniPhoneScreen />
    </div>
  );
}

const DUST_DOTS: [string, string, number, number][] = [
  ["12%", "22%", 3, 0.35],
  ["24%", "68%", 2, 0.28],
  ["36%", "18%", 4, 0.42],
  ["48%", "44%", 3, 0.32],
  ["55%", "78%", 2.5, 0.38],
  ["64%", "14%", 3.5, 0.44],
  ["72%", "58%", 2, 0.3],
  ["84%", "28%", 4, 0.4],
  ["88%", "74%", 3, 0.34],
  ["18%", "84%", 2.5, 0.28],
];

/** Dark live-demo section with fluted vertical ribs, glowing particles, and mouse-following circular spotlight. */
export function DemoSection({ children }: { children?: React.ReactNode }) {
  const secRef = useRef<HTMLDivElement>(null);
  const [brand, setBrand] = useState(COLORS[0]);
  const rawX = useMotionValue(480);
  const rawY = useMotionValue(260);
  const rawAlpha = useMotionValue(0.35);

  const sx = useSpring(rawX, { stiffness: 200, damping: 28 });
  const sy = useSpring(rawY, { stiffness: 200, damping: 28 });
  const spotAlpha = useSpring(rawAlpha, { stiffness: 160, damping: 24 });

  const spotBg = useMotionTemplate`radial-gradient(380px circle at ${sx}px ${sy}px, color-mix(in srgb, ${brand} 36%, rgba(255,255,255,.16)) 0%, color-mix(in srgb, ${brand} 14%, transparent) 42%, transparent 72%)`;
  const ribMask = useMotionTemplate`radial-gradient(290px circle at ${sx}px ${sy}px, rgba(0,0,0,1) 0%, rgba(0,0,0,.45) 48%, transparent 78%)`;

  useEffect(() => {
    const el = secRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    rawX.set(r.width * 0.52);
    rawY.set(r.height * 0.5);
  }, [rawX, rawY]);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    rawX.set(e.clientX - r.left);
    rawY.set(e.clientY - r.top);
    rawAlpha.set(1);
  };

  const onLeave = () => {
    rawAlpha.set(0.38);
  };

  return (
    <section className="sp-demo-wrap" id="features">
      <div className="sp-demo-mobile-head">
        <div className="sp-wrap">{children}</div>
      </div>

      <div
        ref={secRef}
        className="sp-dark"
        style={{ ["--brand" as any]: brand }}
        onPointerMove={onMove}
        onPointerEnter={onMove}
        onPointerLeave={onLeave}
      >
        <div className="sp-dark-ribs" aria-hidden />
        <motion.div
          className="sp-dark-ribs lit"
          style={{ maskImage: ribMask, WebkitMaskImage: ribMask, opacity: spotAlpha }}
          aria-hidden
        />
        <motion.div
          className="sp-dark-spot"
          style={{ background: spotBg, opacity: spotAlpha }}
          aria-hidden
        />
        <div className="sp-dark-dust" aria-hidden>
          {DUST_DOTS.map(([left, top, size, op], i) => (
            <i key={i} style={{ left, top, width: size, height: size, opacity: op }} />
          ))}
        </div>

        <div className="glow" style={{ width: 420, height: 420, background: "rgba(23,178,106,.38)", left: -100, top: -80 }} />
        <div className="glow" style={{ width: 380, height: 380, background: "rgba(47,214,160,.26)", right: -80, bottom: -90, animationDelay: "-9s" }} />
        <div className="glow" style={{ width: 300, height: 300, background: "rgba(14,159,110,.22)", left: "40%", top: "50%", animationDelay: "-14s" }} />

        <div className="sp-wrap">
          <ShowcasePhone onColorChange={setBrand}>
            <div className="sp-demo-desk-head">{children}</div>
          </ShowcasePhone>
        </div>
      </div>
    </section>
  );
}

export function ShowcasePhone({
  children,
  onColorChange,
}: {
  children?: React.ReactNode;
  onColorChange?: (c: string) => void;
}) {
  const [lang, setLang] = useState<L>("en");
  const [color, setColor] = useState(COLORS[0]);
  const [counts, setCounts] = useState<number[]>([0, 1, 1]);
  const [orderStep, setOrderStep] = useState(2);
  const [ordered, setOrdered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const orderTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const d = JALANI_DEMO[lang];

  useEffect(() => {
    return () => {
      if (orderTimerRef.current) clearInterval(orderTimerRef.current);
    };
  }, []);

  function pickColor(c: string) {
    setColor(c);
    onColorChange?.(c);
  }

  const totalItems = counts.reduce((sum, n) => sum + n, 0);
  const totalPrice = counts.reduce((sum, n, i) => sum + n * ITEM_PRICES[i], 0);
  const currency = lang === "en" ? "Rs." : lang === "ta" ? "ரூ." : "රු.";
  const cartLabel =
    lang === "en"
      ? `${totalItems} ${totalItems === 1 ? "item" : "items"}`
      : lang === "ta"
      ? `${totalItems} பொருள்`
      : `අයිතම ${totalItems}`;
  const orderText = ordered
    ? `${ORDER_STEPS[orderStep]} ✓`
    : d.view;

  function bumpItem(idx: number, delta: number) {
    setOrdered(false);
    setCounts((prev) => prev.map((v, i) => (i === idx ? Math.max(0, Math.min(9, v + delta)) : v)));
  }

  function triggerDemoOrder() {
    if (totalItems === 0) return;
    if (orderTimerRef.current) clearInterval(orderTimerRef.current);
    setOrdered(true);
    setOrderStep(0);
    let step = 0;
    orderTimerRef.current = setInterval(() => {
      step += 1;
      if (step >= ORDER_STEPS.length) {
        if (orderTimerRef.current) clearInterval(orderTimerRef.current);
        orderTimerRef.current = null;
        return;
      }
      setOrderStep(step);
    }, 1100);
  }

  const hovered = useMotionValue(0);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const hoverSpring = useSpring(hovered, { stiffness: 165, damping: 22 });
  const pointerX = useSpring(rawX, { stiffness: 190, damping: 24 });
  const pointerY = useSpring(rawY, { stiffness: 190, damping: 24 });

  const rotateX = useMotionValue(6);
  const rotateY = useMotionValue(-15);
  const rotateZ = useMotionValue(2.5);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);
  const glareX = useMotionValue(26);
  const glareY = useMotionValue(20);
  const glareOpacity = useMotionValue(0.28);

  const glowScale = useTransform(hoverSpring, [0, 1], [1, 1.18]);
  const glowOpacity = useTransform(hoverSpring, [0, 1], [0.75, 1]);
  const shadowScale = useTransform(y, [-20, 4], [1.14, 0.94]);
  const shadowOpacity = useTransform(hoverSpring, [0, 1], [0.58, 0.42]);
  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.08) 32%, transparent 64%)`;

  const phaseRef = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useAnimationFrame((_, delta) => {
    const h = hoverSpring.get();
    const px = pointerX.get();
    const py = pointerY.get();

    if (!reducedMotion) {
      // Slow the idle phase while hovered so resuming on leave stays seamless.
      phaseRef.current += (Math.min(delta, 50) / 1000) * (1 - h * 0.8);
    }
    const t = phaseRef.current;

    const idleRY = reducedMotion ? -14 : -14.5 + Math.sin(t * 0.95) * 6.5;
    const idleRX = reducedMotion ? 6 : 6.5 + Math.cos(t * 0.75) * 3.5;
    const idleRZ = reducedMotion ? 2 : 2.2 + Math.sin(t * 0.6) * 1.8;
    const idleY = reducedMotion ? 0 : -5 + Math.sin(t * 1.2) * -7;

    const hoverRY = px * 26;
    const hoverRX = py * -22 + 2;
    const hoverRZ = px * 2.5;
    const hoverY = -18;

    const ry = idleRY * (1 - h) + hoverRY * h;
    const rx = idleRX * (1 - h) + hoverRX * h;
    const rz = idleRZ * (1 - h) + hoverRZ * h;
    const ty = idleY * (1 - h) + hoverY * h;

    rotateY.set(ry);
    rotateX.set(rx);
    rotateZ.set(rz);
    y.set(ty);
    scale.set(1 + h * (reducedMotion ? 0.03 : 0.055));

    glareX.set(50 + ry * 1.6);
    glareY.set(28 - rx * 2.1);
    glareOpacity.set(0.24 + h * 0.24);
  });

  const onEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    hovered.set(1);
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    hovered.set(1);
    const r = e.currentTarget.getBoundingClientRect();
    rawX.set(Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5)));
    rawY.set(Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5)));
  };
  const onLeave = () => {
    hovered.set(0);
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <>
      <div className="lp-left" style={{ ["--brand" as any]: color }}>
        {children}

        <div className="lp-panel-wrap">
          <div className="lp-panel">
            <div className="lp-panel-sec">
              <span className="lp-panel-lbl">Menu language</span>
              <div className="lp-tabs">
                {(["en", "ta", "si"] as L[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    className={l === lang ? "on" : ""}
                    style={
                      l === lang
                        ? {
                            background: `linear-gradient(120deg, ${color}, color-mix(in srgb, ${color} 65%, #0e9f6e))`,
                            boxShadow: `0 10px 26px color-mix(in srgb, ${color} 45%, transparent)`,
                          }
                        : undefined
                    }
                    onClick={() => setLang(l)}
                  >
                    {l === "en" ? "English" : l === "ta" ? "தமிழ்" : "සිංහල"}
                  </button>
                ))}
              </div>
            </div>

            <div className="lp-panel-sep" aria-hidden />

            <div className="lp-panel-sec">
              <div className="lp-color-head">
                <span className="lp-panel-lbl">Shop colour</span>
                <span className="lp-color-name">{COLOR_NAMES[color] || "Custom"}</span>
              </div>
              <div className="lp-colors">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={c === color ? "on" : ""}
                    style={{ background: c }}
                    onClick={() => pickColor(c)}
                    aria-label={`Use ${COLOR_NAMES[c] || c} theme`}
                    title={COLOR_NAMES[c] || c}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="lp-actions">
            <div className="lp-link-arrow">
              <span className="lp-arrow-note">Change colour &amp; language for customers</span>
              <svg className="lp-arrow-desk" aria-hidden="true" viewBox="0 0 156 76" width="144" height="70" fill="none">
                <path
                  className="lp-sketch-track"
                  d="M 10 20 C 26 6, 40 14, 32 32 C 24 50, 38 58, 66 53 C 84 50, 90 36, 84 26 C 78 18, 64 22, 65 36 C 66 50, 84 60, 122 54"
                />
                <path
                  className="lp-sketch-draw"
                  pathLength={100}
                  d="M 10 20 C 26 6, 40 14, 32 32 C 24 50, 38 58, 66 53 C 84 50, 90 36, 84 26 C 78 18, 64 22, 65 36 C 66 50, 84 60, 122 54"
                />
                <g className="lp-sketch-head desk">
                  <path className="lp-sketch-tip" d="M 118 42 C 126 48, 134 52, 144 53 C 134 57, 125 62, 119 68 C 122 59, 122 50, 118 42 Z" />
                  <path className="lp-sketch-hatch" d="M 121 48 L 128 50 M 122 53 L 136 53 M 122 58 L 131 57 M 121 63 L 126 60" />
                </g>
              </svg>
              <svg className="lp-arrow-mob" aria-hidden="true" viewBox="0 0 84 82" width="70" height="68" fill="none">
                <path
                  className="lp-sketch-track"
                  d="M 68 6 C 82 14, 74 22, 56 18 C 38 14, 30 22, 35 36 C 38 46, 52 49, 62 45 C 70 41, 66 34, 52 34 C 38 35, 29 45, 36 63"
                />
                <path
                  className="lp-sketch-draw"
                  pathLength={100}
                  d="M 68 6 C 82 14, 74 22, 56 18 C 38 14, 30 22, 35 36 C 38 46, 52 49, 62 45 C 70 41, 66 34, 52 34 C 38 35, 29 45, 36 63"
                />
                <g className="lp-sketch-head mob">
                  <path className="lp-sketch-tip" d="M 24 61 C 30 66, 34 71, 36 78 C 40 71, 44 66, 50 61 C 41 64, 32 64, 24 61 Z" />
                  <path className="lp-sketch-hatch" d="M 29 63 L 32 68 M 34 63 L 36 72 M 40 63 L 39 70 M 44 62 L 42 67" />
                </g>
              </svg>
            </div>
          </div>
        </div>

        <div className="lp-order-card">
          <div className="lp-order-head">
            <div>
              <strong>Order from the table</strong>
              <p>A secret QR on every table. Customers order, staff confirm, and the customer sees the live status.</p>
            </div>
            <span className="lp-order-pill" style={{ borderColor: `color-mix(in srgb, ${color} 45%, transparent)`, color }}>
              {ORDER_STEPS[orderStep]}
            </span>
          </div>
          <div className="lp-steps" role="group" aria-label="Live order status">
            {ORDER_STEPS.map((label, idx) => {
              const isDone = idx <= orderStep;
              const isNow = idx === orderStep;
              return (
                <button
                  key={label}
                  type="button"
                  className={`lp-step ${isDone ? "done" : ""} ${isNow ? "now" : ""}`}
                  style={
                    isDone
                      ? ({ ["--step-c" as any]: color } as React.CSSProperties)
                      : undefined
                  }
                  onClick={() => {
                    if (orderTimerRef.current) clearInterval(orderTimerRef.current);
                    setOrdered(true);
                    setOrderStep(idx);
                  }}
                >
                  <i />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="phone-3d" style={{ ["--brand" as any]: color }}>
        <div className="sp-demo-ring" aria-hidden />
        <div className="sp-demo-ring r2" aria-hidden />
        <motion.div className="phone-glow" style={{ scale: glowScale, opacity: glowOpacity }} aria-hidden />

        <div className="sp-demo-chip top" aria-hidden>
          <span className="dot" style={{ background: color }} />
          <div>
            <b>{d.sub} · QR ready</b>
            <small>Scan &amp; order in browser</small>
          </div>
        </div>

        <div className="sp-demo-chip bot" aria-hidden>
          <span className="ic" style={{ background: `color-mix(in srgb, ${color} 22%, transparent)`, color }}>✓</span>
          <div>
            <b>{totalItems > 0 ? `${cartLabel} · ${currency} ${totalPrice}` : "Tap + to test cart"}</b>
            <small>{COLOR_NAMES[color]} theme active</small>
          </div>
        </div>

        <div className="phone-hover-zone" onPointerEnter={onEnter} onPointerMove={onMove} onPointerLeave={onLeave}>
          <motion.div className="phone-3d-rig" style={{ rotateX, rotateY, rotateZ, y, scale }}>
            <div className="phone">
              <PhoneDepth />
              <JalaniPhoneScreen
                lang={lang}
                color={color}
                counts={counts}
                onBump={bumpItem}
                onOrder={triggerDemoOrder}
                orderText={orderText}
                totalItems={totalItems}
                totalPrice={totalPrice}
                cartLabel={cartLabel}
                currency={currency}
                glare={<motion.div className="phone-glare" style={{ background: glareBackground, opacity: glareOpacity }} aria-hidden />}
              />
            </div>
          </motion.div>
          <motion.div className="phone-floor-shadow" style={{ scaleX: shadowScale, opacity: shadowOpacity }} aria-hidden />
        </div>
      </div>
    </>
  );
}

const PRICING_PLANS = [
  {
    name: "Starter",
    monthly: "Rs. 2,500",
    yearly: "Rs. 2,000",
    desc: "Perfect for small tea shops and cosy cafes.",
    features: [
      "Digital QR menu (1 outlet)",
      "Tamil, English & Sinhala",
      "Up to 50 menu items",
      "Custom shop colours & logo",
    ],
    featured: false,
  },
  {
    name: "Growth",
    monthly: "Rs. 4,900",
    yearly: "Rs. 3,900",
    desc: "Built for restaurants taking orders from tables.",
    features: [
      "Everything in Starter",
      "Table QR ordering & live status",
      "Unlimited menu items",
      "Daily income & order history",
    ],
    featured: true,
  },
  {
    name: "Pro",
    monthly: "Rs. 8,500",
    yearly: "Rs. 6,800",
    desc: "Full analytics & multi-outlet restaurant control.",
    features: [
      "Everything in Growth",
      "Multi-outlet & custom domain",
      "Finance & top-item analytics",
      "Priority WhatsApp onboarding",
    ],
    featured: false,
  },
] as const;

/** Plans & Pricing section with dark glassmorphism boxes. */
export function PricingSection() {
  const [mobileLoop, setMobileLoop] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const secRef = useRef<HTMLElement>(null);
  const marqueeRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef(0);
  const scrollIdleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const spotX = useMotionValue(520);
  const spotY = useMotionValue(260);
  const smoothX = useSpring(spotX, { stiffness: 120, damping: 24 });
  const smoothY = useSpring(spotY, { stiffness: 120, damping: 24 });
  const spotBg = useMotionTemplate`radial-gradient(540px circle at ${smoothX}px ${smoothY}px, rgba(47, 214, 160, 0.16), rgba(23, 178, 106, 0.05) 42%, transparent 72%)`;

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 960px)");
    const sync = () => setMobileLoop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = secRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const centeredLeft = (el: HTMLElement, card: HTMLElement) => {
    const er = el.getBoundingClientRect();
    const cr = card.getBoundingClientRect();
    return Math.max(0, el.scrollLeft + (cr.left - er.left) - (el.clientWidth - cr.width) / 2);
  };

  const resetCloneToStart = () => {
    const el = marqueeRef.current;
    if (!el) return;
    const first = el.querySelectorAll<HTMLElement>(".sp-price-glass")[0];
    if (!first) return;
    const targetLeft = centeredLeft(el, first);
    el.style.scrollBehavior = "auto";
    el.style.scrollSnapType = "none";
    el.scrollLeft = targetLeft;
    requestAnimationFrame(() => {
      el.style.scrollBehavior = "";
      el.style.scrollSnapType = "";
    });
    stepRef.current = 0;
    setActiveIdx(0);
  };

  const scrollToPlan = (idx: number) => {
    const el = marqueeRef.current;
    if (!el) return;
    const cards = el.querySelectorAll<HTMLElement>(".sp-price-glass");
    const card = cards[idx];
    if (!card) return;
    el.scrollTo({ left: centeredLeft(el, card), behavior: "smooth" });
    stepRef.current = idx;
    setActiveIdx(idx % PRICING_PLANS.length);
  };

  useEffect(() => {
    if (!mobileLoop || paused || !inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      const next = stepRef.current + 1;
      if (next >= PRICING_PLANS.length + 1) {
        resetCloneToStart();
        requestAnimationFrame(() => scrollToPlan(1));
      } else {
        scrollToPlan(next);
      }
    }, 3200);
    return () => clearInterval(id);
  }, [mobileLoop, paused, inView]);

  useEffect(() => {
    return () => {
      if (scrollIdleTimer.current) clearTimeout(scrollIdleTimer.current);
      if (resumeTimer.current) clearTimeout(resumeTimer.current);
    };
  }, []);

  const onMarqueeScroll = () => {
    const el = marqueeRef.current;
    if (!el) return;
    const cards = Array.from(el.querySelectorAll<HTMLElement>(".sp-price-glass"));
    if (!cards.length) return;
    const er = el.getBoundingClientRect();
    const viewCenter = er.left + el.clientWidth / 2;
    let best = 0;
    let bestDist = Infinity;
    cards.forEach((c, i) => {
      const cr = c.getBoundingClientRect();
      const dist = Math.abs(cr.left + cr.width / 2 - viewCenter);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    stepRef.current = best;
    setActiveIdx(best % PRICING_PLANS.length);

    if (scrollIdleTimer.current) clearTimeout(scrollIdleTimer.current);
    if (mobileLoop && best >= PRICING_PLANS.length) {
      scrollIdleTimer.current = setTimeout(() => {
        if (stepRef.current >= PRICING_PLANS.length) resetCloneToStart();
      }, 140);
    }
  };

  const pauseTemporarily = (ms = 4000) => {
    setPaused(true);
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => setPaused(false), ms);
  };

  const mobilePlans = mobileLoop
    ? [...PRICING_PLANS.map((p) => ({ plan: p, isClone: false })), { plan: PRICING_PLANS[0], isClone: true }]
    : PRICING_PLANS.map((p) => ({ plan: p, isClone: false }));

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    spotX.set(e.clientX - r.left);
    spotY.set(e.clientY - r.top);
  };

  return (
    <section ref={secRef} className="sp-sec sp-price-sec" id="pricing" onPointerMove={onMove}>
      <div className="sp-price-bg" aria-hidden>
        <div className="sp-price-aurora a1" />
        <div className="sp-price-aurora a2" />
        <div className="sp-price-rings">
          <span className="r1" />
          <span className="r2" />
          <span className="r3" />
        </div>
        <div className="sp-price-orb o1" />
        <div className="sp-price-orb o2" />
        <div className="sp-price-orb o3" />
        <div className="sp-price-motes">
          <span /><span /><span /><span /><span /><span />
        </div>
        <motion.div className="sp-price-spotlight" style={{ background: spotBg }} />
      </div>
      <div className="sp-wrap">
        <div className="sp-price-top">
          <div>
            <span className="sp-eyebrow">Pricing</span>
            <h2>Plans &amp; Pricing</h2>
            <p className="sub">
              Pick a simple plan for your shop and switch anytime.
            </p>
            <div className="sp-price-trial-banner">
              <i aria-hidden="true" />
              <span><strong>30 days free trial</strong> on every plan · No credit card required</span>
            </div>
          </div>
        </div>

        <div
          className="sp-price-marquee"
          ref={marqueeRef}
          onScroll={onMarqueeScroll}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={() => {
            if (resumeTimer.current) clearTimeout(resumeTimer.current);
            setPaused(true);
          }}
          onTouchEnd={() => pauseTemporarily(4000)}
        >
          <div className="sp-price-grid">
            {mobilePlans.map(({ plan, isClone }) => (
              <div
                key={`${isClone ? "clone-" : ""}${plan.name}`}
                className={`sp-price-glass ${plan.featured ? "featured" : ""}${isClone ? " sp-price-clone" : ""}`}
                aria-hidden={isClone || undefined}
              >
                <div className="sp-price-head">
                  <h3>{plan.name}</h3>
                  {plan.featured && <span className="sp-price-pop">MOST POPULAR</span>}
                </div>

                <div className="sp-price-amt">
                  <strong>{plan.monthly}</strong>
                  <span>per month</span>
                </div>

                <div className="sp-price-trial-tag">30 days free trial · Rs. 0 today</div>

                <p className="sp-price-desc">{plan.desc}</p>

                <Link
                  href="/contact?topic=trial"
                  className="sp-price-cta"
                  tabIndex={isClone ? -1 : undefined}
                >
                  Start 30-day free trial
                </Link>

                <div className="sp-price-div" aria-hidden />

                <ul className="sp-price-list">
                  {plan.features.map((feat) => (
                    <li key={feat}>
                      <span className="chk" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 6L9 17l-5-5" />
                        </svg>
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="sp-price-dots" role="tablist" aria-label="Select pricing plan">
          {PRICING_PLANS.map((plan, idx) => (
            <button
              key={plan.name}
              type="button"
              role="tab"
              aria-selected={activeIdx === idx}
              aria-label={`Show ${plan.name} plan`}
              className={activeIdx === idx ? "on" : ""}
              onClick={() => {
                pauseTemporarily(5000);
                scrollToPlan(idx);
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

const NAV_LINKS: [string, string][] = [
  // ["pricing", "Pricing"],
  ["for", "Who it is for"],
  ["how", "How it works"],
  ["features", "Features"],
];

const DRAWER_ICONS: Record<string, LucideIcon> = {
  pricing: Tag,
  for: Users,
  how: Workflow,
  features: Layers,
};

/** Burger button + dropdown for phones (the centre links are hidden on small screens). */
export function MobileMenu({ homePrefix = "", active }: { homePrefix?: string; active?: "contact" | "book-demo" }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <>
      <button className={`sp-burger ${open ? "open" : ""}`} aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span /><span /><span />
      </button>
      {open && <div className="sp-drawer-back" onClick={() => setOpen(false)} />}
      <div className={`sp-drawer ${open ? "open" : ""}`}>
        <nav className="sp-drawer-list" aria-label="Mobile navigation">
          {NAV_LINKS.map(([h, t]) => {
            const Icon = DRAWER_ICONS[h] || Layers;
            return (
              <SectionLink key={h} to={h} homePrefix={homePrefix} className="sp-drawer-link" onClick={() => setOpen(false)}>
                <span className="sp-drawer-ic" aria-hidden="true"><Icon size={17} strokeWidth={2} /></span>
                <span className="sp-drawer-label">{t}</span>
              </SectionLink>
            );
          })}
          <Link href="/contact" className={`sp-drawer-link${active === "contact" ? " on" : ""}`} onClick={() => setOpen(false)}>
            <span className="sp-drawer-ic" aria-hidden="true"><MessageCircle size={17} strokeWidth={2} /></span>
            <span className="sp-drawer-label">Contact</span>
          </Link>
        </nav>
        <div className="sp-drawer-foot">
          <Link className="sp-btn white sp-drawer-cta" href="/book-demo" aria-current={active === "book-demo" ? "page" : undefined} onClick={() => setOpen(false)}>
            Book a demo
            <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </>
  );
}

/** Round button that appears after scrolling down and takes the visitor back to the top. */
export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const f = () => setShow(window.scrollY > 700);
    f(); window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return (
    <button className={`sp-top ${show ? "show" : ""}`} aria-label="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
    </button>
  );
}

/** Floating WhatsApp contact button at the bottom right of the landing page. */
export function WhatsAppButton() {
  return (
    <a
      className="sp-wa"
      href="https://wa.me/94714312534"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      title="Chat on WhatsApp (+94 71 431 2534)"
    >
      <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-8.6 15.100L2 22l5-1.300A10 10 0 1 0 12 2zm5.2 14.200c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.2-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.800s.7-2 1-2.300c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.500l.8 1.900c.1.2.1.4 0 .600l-.4.600c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.600-.1l.9-1.100c.2-.3.4-.2.6-.1l1.8.9c.3.1.5.2.5.3.1.2.1.8-.1 1.300z" />
      </svg>
    </a>
  );
}

/** Expandable FAQ accordion with first item open by default. */
export function FaqAccordion({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="sp-faq-list">
      {items.map(([q, a], i) => {
        const isOpen = open === i;
        return (
          <div key={q} className={`sp-faq-item ${isOpen ? "open" : ""}`}>
            <button
              type="button"
              className="sp-faq-q"
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : i)}
            >
              <span>{q}</span>
              <svg
                className="sp-faq-ic"
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  className="sp-faq-a"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.26, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  <p>{a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

/** Shared neat multi-column site footer for landing and contact pages. */
export function SiteFooter({ homePrefix = "" }: { homePrefix?: string }) {
  const anchor = (section: string, label: string) =>
    <SectionLink to={section} homePrefix={homePrefix}>{label}</SectionLink>;

  return (
    <footer className="sp-foot">
      <div className="sp-wrap">
        <div className="sp-foot-grid">
          <div className="sp-foot-brand">
            <SectionLink to="top" homePrefix={homePrefix} className="sp-foot-logo">
              <img src="/suvai-logo-dark.png" alt="Suvai Menu" />
            </SectionLink>
            <p className="sp-foot-desc">
              Digital QR menus and table ordering built for restaurants, cafes, and tea shops across Sri Lanka.
            </p>
            <div className="sp-foot-badge">
              <i aria-hidden />
              <span>30-day free trial · No app required</span>
            </div>
          </div>

          <div className="sp-foot-col">
            <h4>Product</h4>
            <nav aria-label="Product links">
              {/* {anchor("pricing", "Pricing")} */}
              {anchor("for", "Who it is for")}
              {anchor("how", "How it works")}
              {anchor("features", "Features")}
              {anchor("faq", "FAQ")}
            </nav>
          </div>

          <div className="sp-foot-col">
            <h4>Account &amp; Support</h4>
            <nav aria-label="Support links">
              <Link href="/contact">Contact us</Link>
              <Link href="/book-demo">Book a demo</Link>
              <Link href="/contact?topic=trial">Start free trial</Link>
              <Link href="/login">Restaurant login</Link>
            </nav>
          </div>

          <div className="sp-foot-col">
            <h4>Get in touch</h4>
            <div className="sp-foot-contact">
              <a href="mailto:info@theneonlabz.com">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="3" />
                  <path d="M3 7l9 6 9-6" />
                </svg>
                <span>support@suvaimenu.com</span>
              </a>
              <a href="https://wa.me/94714312534" target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                </svg>
                <span>+94 71 431 2534</span>
              </a>
            </div>
          </div>
        </div>

        <div className="sp-foot-bottom">
          <span>&copy; {new Date().getFullYear()} Suvai Menu &middot; Sri Lanka</span>
          <div className="sp-foot-langs" aria-label="Supported languages">
            <span>தமிழ்</span>
            <span>English</span>
            <span>සිංහල</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export const FAQ_ITEMS: [string, string][] = [
  ["Do my customers need an app?", "No. They scan the QR code with the normal phone camera and the menu opens in the browser. It works on any phone."],
  ["Can customers order from the table?", "Yes. Every table gets its own secret QR code. Customers place the order, your staff confirm it, and the customer follows the status live. Payment stays cash."],
  ["Can I change prices and items myself?", "Yes. Change a price, add a dish, upload a photo or hide a sold-out item from your dashboard. The menu updates the moment you save."],
  ["Which languages are supported?", "Tamil, English and Sinhala. You choose which ones to show, and customers switch with one tap."],
  ["How quickly can my shop go live?", "You can be live in one afternoon. Share your menu and logo with us and we will set up your QR menu and table codes with you."],
  ["Is there a free trial?", "Yes, 30 days. Contact us and we will set your shop up with you."],
];

const MOBILE_FLOW_STEPS = [
  { id: "qr", num: "1", label: "Scan QR", caption: "Scan the table QR with any phone camera" },
  { id: "menu", num: "2", label: "Menu", caption: "Pick dishes in Tamil, English or Sinhala" },
  { id: "order", num: "3", label: "Order", caption: "Review your cart and send straight to kitchen", src: "/demo/flow-cart.png", alt: "Jalani's Kitchen order cart screen" },
  { id: "track", num: "4", label: "Track", caption: "Follow live order status straight from your phone", src: "/demo/flow-order.png", alt: "Jalani's Kitchen live order status screen" },
] as const;

/** Mobile-only animated 3-step customer flow using real Suvai Menu screenshots. */
export function MobileFlowPreview() {
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setStep((s) => (s + 1) % MOBILE_FLOW_STEPS.length), 3200);
    return () => clearInterval(id);
  }, [paused]);

  const current = MOBILE_FLOW_STEPS[step];

  return (
    <div
      className="sp-mob-flow"
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setTimeout(() => setPaused(false), 4500)}
    >
      <div className="sp-mob-flow-head">
        <span className="sp-eyebrow">For your customers</span>
        <h2>How customers use it.</h2>
      </div>

      <div className="sp-mob-flow-steps" role="tablist" aria-label="Customer ordering steps">
        {MOBILE_FLOW_STEPS.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={step === idx}
            className={step === idx ? "on" : ""}
            onClick={() => {
              setPaused(true);
              setStep(idx);
            }}
          >
            <i>{item.num}</i>
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      <div className="sp-mob-flow-stage">
        <div className="sp-mob-device">
          <div className="sp-mob-screen">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={current.id}
                className="sp-mob-slide"
                initial={{ opacity: 0, x: 26 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -26 }}
                transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
              >
                {current.id === "qr" ? (
                  <div className="sp-mob-qr-card">
                    <div className="sp-mob-qr-top">
                      <span>Jalani&apos;s Kitchen</span>
                      <b>Table 1</b>
                    </div>
                    <div className="sp-mob-qr-frame">
                      <img src="/demo/flow-qr.png" alt="Jalani's Kitchen Table 1 QR code" />
                      <span className="sp-mob-scan-line" aria-hidden="true" />
                    </div>
                    <div className="sp-mob-qr-foot">Point camera to open menu</div>
                  </div>
                ) : current.id === "menu" ? (
                  <JalaniPhoneScreen compact />
                ) : current.id === "track" ? (
                  <div className="sp-mob-track-wrap">
                    <img className="sp-mob-shot" src={current.src} alt={current.alt} />
                    <div className="sp-mob-track-head">
                      <div className="ph-real-brand">
                        <span className="ph-real-logo" aria-hidden="true">
                          <UtensilsCrossed size={11} strokeWidth={2.2} />
                        </span>
                        <div>
                          <b>Jalani&apos;s Kitchen</b>
                          <small>Table 1</small>
                        </div>
                      </div>
                      <span className="sp-mob-track-lang">
                        English <ChevronDown size={8} strokeWidth={2.4} aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                ) : (
                  <img className="sp-mob-shot" src={current.src} alt={current.alt} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      <p className="sp-mob-flow-cap">{current.caption}</p>
    </div>
  );
}
