"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useAnimationFrame, useMotionTemplate, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import Lenis from "lenis";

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
          <MobileMenu homePrefix={homePrefix} />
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
const DEMO: Record<L, { shop: string; sub: string; items: [string, string, string, string][]; cart: string; view: string }> = {
  en: { shop: "Suvai Cafe", sub: "Table 4", cart: "2 items", view: "Place order →",
    items: [["☕", "Cappuccino", "Hot, creamy", "Rs. 480"], ["🍵", "Milk Tea", "Hot, sweet", "Rs. 120"], ["🍚", "Egg Kottu", "Spicy", "Rs. 650"], ["🥤", "Faluda", "Cold", "Rs. 420"]] },
  ta: { shop: "சுவை கஃபே", sub: "மேசை 4", cart: "2 பொருட்கள்", view: "ஆர்டர் செய் →",
    items: [["☕", "கப்புச்சினோ", "சூடு, கிரீமி", "ரூ. 480"], ["🍵", "பால் தேநீர்", "சூடு, இனிப்பு", "ரூ. 120"], ["🍚", "முட்டை கொத்து", "காரம்", "ரூ. 650"], ["🥤", "பலூடா", "குளிர்", "ரூ. 420"]] },
  si: { shop: "සුවය කැෆේ", sub: "මේසය 4", cart: "අයිතම 2", view: "ඇණවුම් කරන්න →",
    items: [["☕", "කැපුචිනෝ", "උණුසුම්, ක්‍රීමි", "රු. 480"], ["🍵", "කිරි තේ", "උණුසුම්, පැණි", "රු. 120"], ["🍚", "බිත්තර කොත්තු", "කුළුබඩු", "රු. 650"], ["🥤", "ෆලූඩා", "සීතල", "රු. 420"]] },
};
const COLORS = ["#0e9f6e", "#2f6db5", "#1f4d3a", "#e5384f", "#6b5bd6"];
const COLOR_NAMES: Record<string, string> = {
  "#0e9f6e": "Emerald",
  "#2f6db5": "Ocean",
  "#1f4d3a": "Forest",
  "#e5384f": "Berry",
  "#6b5bd6": "Violet",
};
const ITEM_PRICES = [480, 120, 650, 420];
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

/** Interactive phone: switch language and shop colour live. */
export function PhoneDemo({ initial = "en" }: { initial?: L }) {
  const [lang, setLang] = useState<L>(initial);
  const [color] = useState(COLORS[0]);
  const d = DEMO[lang];
  // auto-cycle the language on the hero phone so visitors see all three
  useEffect(() => {
    const order: L[] = ["en", "ta", "si"];
    const t = setInterval(() => setLang((l) => order[(order.indexOf(l) + 1) % 3]), 3200);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="phone" style={{ ["--brand" as any]: color }}>
      <PhoneDepth />
      <div className="phone-screen">
        <div className="ph-head" style={{ background: `linear-gradient(150deg, ${color}, color-mix(in srgb, ${color} 45%, #0b2018))` }}>
          <b>{d.shop}</b><small>{d.sub}</small>
          <div className="ph-langs">
            {(["en", "ta", "si"] as L[]).map((l) => (
              <button key={l} className={l === lang ? "on" : ""} style={l === lang ? { color } : undefined} onClick={() => setLang(l)}>
                {l === "en" ? "English" : l === "ta" ? "தமிழ்" : "සිංහල"}
              </button>
            ))}
          </div>
        </div>
        <div className="ph-list" key={lang}>
          {d.items.map(([e, n, s, p], i) => (
            <div className="ph-item" key={n} style={{ animationDelay: `${i * 70}ms` }}>
              <div className="pic">{e}</div>
              <div><b>{n}</b><small>{s}</small></div>
              <span className="pr" style={{ color }}>{p}</span>
            </div>
          ))}
        </div>
        <div className="ph-cart" style={{ background: `linear-gradient(120deg, ${color}, color-mix(in srgb, ${color} 55%, #147450))` }}><span>{d.cart}</span><span>{d.view}</span></div>
      </div>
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
  const secRef = useRef<HTMLElement>(null);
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

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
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
    <section
      ref={secRef}
      className="sp-dark"
      id="features"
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
        <ShowcasePhone onColorChange={setBrand}>{children}</ShowcasePhone>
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
  const [counts, setCounts] = useState<number[]>([1, 1, 0, 0]);
  const [orderStep, setOrderStep] = useState(2);
  const [ordered, setOrdered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const orderTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const d = DEMO[lang];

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

        <div className="lp-actions">
          <span className="lp-hint">Tip: tap + &amp; Place order in the phone</span>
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
              <div className="phone-screen">
                <motion.div className="phone-glare" style={{ background: glareBackground, opacity: glareOpacity }} aria-hidden />
                <div className="ph-head" style={{ background: `linear-gradient(150deg, ${color}, color-mix(in srgb, ${color} 45%, #0b2018))`, transition: "background .5s" }}>
                  <b>{d.shop}</b><small>{d.sub}</small>
                </div>
                <div className="ph-list" key={lang}>
                  {d.items.map(([e, n, s, p], i) => {
                    const qty = counts[i] || 0;
                    return (
                      <div className="ph-item" key={n} style={{ animationDelay: `${i * 70}ms` }}>
                        <div className="pic">{e}</div>
                        <div className="ph-info">
                          <b>{n}</b>
                          <small>{s}</small>
                        </div>
                        <div className="ph-right">
                          <span className="pr" style={{ color }}>{p}</span>
                          {qty > 0 ? (
                            <div className="ph-qty">
                              <button type="button" onClick={() => bumpItem(i, -1)} aria-label={`Remove ${n}`}>−</button>
                              <span>{qty}</span>
                              <button type="button" onClick={() => bumpItem(i, 1)} style={{ background: color }} aria-label={`Add ${n}`}>+</button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="ph-add"
                              style={{ color, borderColor: `color-mix(in srgb, ${color} 35%, transparent)` }}
                              onClick={() => bumpItem(i, 1)}
                              aria-label={`Add ${n}`}
                            >
                              +
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  className="ph-cart ph-cart-btn"
                  style={{ background: `linear-gradient(120deg, ${color}, color-mix(in srgb, ${color} 55%, #147450))`, transition: "background .5s" }}
                  onClick={triggerDemoOrder}
                >
                  <span>{totalItems > 0 ? `${cartLabel} · ${currency} ${totalPrice}` : "0 items"}</span>
                  <span>{orderText}</span>
                </button>
              </div>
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
  const [step, setStep] = useState(0);
  const [instant, setInstant] = useState(false);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const spotX = useMotionValue(520);
  const spotY = useMotionValue(260);
  const smoothX = useSpring(spotX, { stiffness: 120, damping: 24 });
  const smoothY = useSpring(spotY, { stiffness: 120, damping: 24 });
  const spotBg = useMotionTemplate`radial-gradient(540px circle at ${smoothX}px ${smoothY}px, rgba(47, 214, 160, 0.16), rgba(23, 178, 106, 0.05) 42%, transparent 72%)`;

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 960px)");
    const sync = () => {
      setMobileLoop(mq.matches);
      if (!mq.matches) {
        setInstant(true);
        setStep(0);
      }
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!mobileLoop || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      setInstant(false);
      setStep((prev) => (prev >= PRICING_PLANS.length ? 0 : prev + 1));
    }, 3200);
    return () => clearInterval(id);
  }, [mobileLoop, paused]);

  useEffect(() => {
    if (!instant) return;
    const raf = requestAnimationFrame(() => setInstant(false));
    return () => cancelAnimationFrame(raf);
  }, [instant]);

  const onTrackTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || e.propertyName !== "transform") return;
    if (step >= PRICING_PLANS.length) {
      setInstant(true);
      setStep(0);
    }
  };

  const mobilePlans = mobileLoop
    ? [...PRICING_PLANS.map((p) => ({ plan: p, isClone: false })), { plan: PRICING_PLANS[0], isClone: true }]
    : PRICING_PLANS.map((p) => ({ plan: p, isClone: false }));

  const activeDot = step % PRICING_PLANS.length;

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    spotX.set(e.clientX - r.left);
    spotY.set(e.clientY - r.top);
  };

  return (
    <section className="sp-sec sp-price-sec" id="pricing" onPointerMove={onMove}>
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
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={(e) => {
            setPaused(true);
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            const startX = touchStartX.current;
            const endX = e.changedTouches[0]?.clientX ?? null;
            touchStartX.current = null;
            if (startX !== null && endX !== null) {
              const dx = endX - startX;
              if (dx < -40) {
                setInstant(false);
                setStep((prev) => (prev >= PRICING_PLANS.length ? 0 : prev + 1));
              } else if (dx > 40) {
                setInstant(false);
                setStep((prev) => (prev <= 0 ? PRICING_PLANS.length - 1 : prev - 1));
              }
            }
            setPaused(false);
          }}
        >
          <div
            className={`sp-price-grid${instant ? " instant" : ""}`}
            style={mobileLoop ? ({ ["--price-step" as any]: step } as React.CSSProperties) : undefined}
            onTransitionEnd={onTrackTransitionEnd}
          >
            {mobilePlans.map(({ plan, isClone }, idx) => {
              const isActive = mobileLoop && idx === step;
              return (
                <div
                  key={`${isClone ? "clone-" : ""}${plan.name}`}
                  className={`sp-price-glass ${plan.featured ? "featured" : ""}${isClone ? " sp-price-clone" : ""}${isActive ? " is-active" : ""}`}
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
              );
            })}
          </div>

          {mobileLoop && (
            <div className="sp-price-dots" role="tablist" aria-label="Select pricing plan">
              {PRICING_PLANS.map((plan, idx) => (
                <button
                  key={plan.name}
                  type="button"
                  role="tab"
                  aria-selected={activeDot === idx}
                  aria-label={`Show ${plan.name} plan`}
                  className={activeDot === idx ? "on" : ""}
                  onClick={() => {
                    setInstant(false);
                    setStep(idx);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

const NAV_LINKS: [string, string][] = [["pricing", "Pricing"], ["for", "Who it is for"], ["how", "How it works"], ["features", "Features"]];

/** Burger button + dropdown for phones (the centre links are hidden on small screens). */
export function MobileMenu({ homePrefix = "" }: { homePrefix?: string }) {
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
        {NAV_LINKS.map(([h, t]) => (
          <SectionLink key={h} to={h} homePrefix={homePrefix} onClick={() => setOpen(false)}>{t}</SectionLink>
        ))}
        <Link href="/contact" onClick={() => setOpen(false)}>Contact</Link>
        <Link className="sp-btn green" href="/book-demo" onClick={() => setOpen(false)}>Book a demo</Link>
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
              {anchor("pricing", "Pricing")}
              {anchor("for", "Who it is for")}
              {anchor("how", "How it works")}
              {anchor("features", "Features")}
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
                <span>info@theneonlabz.com</span>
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

type ChatMsg = {
  id: number;
  from: "bot" | "user";
  text: string;
  showCta?: boolean;
  link?: { href: string; label: string };
};

type BotIntent = {
  phrases?: string[];
  keywords: string[];
  reply: string;
  showCta?: boolean;
  link?: { href: string; label: string };
};

const SITE_INTENTS: BotIntent[] = [
  {
    phrases: ["how much", "free trial", "30 days", "pricing plan", "choose plan", "monthly", "yearly"],
    keywords: [
      "price", "pricing", "plan", "plans", "cost", "fee", "fees", "subscription",
      "starter", "growth", "pro", "monthly", "yearly", "annual", "trial", "free",
      "rs", "lkr", "budget", "package", "packages", "tier", "tiers",
    ],
    reply:
      "We offer a 30-day free trial and 3 simple plans: Starter (Rs. 2,500/mo, or Rs. 2,000/mo yearly), Growth — Most Popular (Rs. 4,900/mo, or Rs. 3,900/mo yearly), and Pro (Rs. 8,500/mo, or Rs. 6,800/mo yearly).",
    showCta: true,
    link: { href: "/#pricing", label: "See Plans & Pricing" },
  },
  {
    phrases: ["contact us", "get in touch", "reach out", "talk to", "email address", "phone number"],
    keywords: [
      "contact", "email", "mail", "gmail", "whatsapp", "wa", "phone", "call",
      "number", "message", "support", "help", "team", "inquiry", "enquire", "reach",
      "theneonlabz", "info",
    ],
    reply:
      "You can reach our team via the Contact Us page, email us at info@theneonlabz.com, or chat on WhatsApp at +94 71 431 2534.",
    showCta: true,
  },
  {
    phrases: ["live demo", "try it", "see it live"],
    keywords: [
      "demo", "sample", "preview", "try", "example", "showcase", "interactive", "test",
    ],
    reply:
      "You can test Suvai Menu right in our Live Demo section! Switch between English, Tamil, and Sinhala, change shop colours, add dishes to the cart, and watch live order status updates.",
    link: { href: "/#features", label: "Explore Features" },
  },
  {
    phrases: ["forgot password", "reset password", "sign in", "log in", "restaurant login", "cant login", "cannot login"],
    keywords: [
      "login", "signin", "account", "password", "forgot", "reset", "admin", "dashboard", "credentials",
    ],
    reply:
      "Shop owners can sign in at the Login page. If you forgot your password, click 'Forgot password?' on the login screen to receive a 1-hour reset link by email.",
    link: { href: "/login", label: "Go to Sign in" },
  },
  {
    phrases: ["order from table", "table ordering", "live status", "place order"],
    keywords: [
      "order", "orders", "ordering", "cart", "table", "tables", "cash", "pay", "payment",
      "confirm", "status", "preparing", "processing", "served", "kitchen", "staff", "bill",
    ],
    reply:
      "Every table gets its own secret QR code. Customers add items to their cart and order straight from the table, staff confirm in the dashboard, and customers see live status (Processing → Confirmed → Preparing → Served). Payment stays cash-friendly.",
  },
  {
    phrases: ["need an app", "install app", "qr code", "qr menu", "how it works"],
    keywords: [
      "app", "apps", "install", "download", "browser", "camera", "qr", "code", "codes",
      "scan", "scanning", "mobile", "phone", "digital", "menu", "menus", "suvai", "suvaimenu", "print",
    ],
    reply:
      "Customers never need to install an app—they simply scan the table QR code with their normal phone camera and your menu opens right in the browser.",
  },
  {
    phrases: ["change price", "edit menu", "sold out", "out of stock", "brand colour", "upload photo"],
    keywords: [
      "edit", "change", "update", "dish", "dishes", "item", "items", "food", "photo", "photos",
      "image", "hide", "sold", "logo", "colour", "color", "colours", "colors", "theme", "brand", "custom",
    ],
    reply:
      "From your shop dashboard you can edit prices, add dishes, upload photos, hide sold-out items, and customize your brand colour and logo—your menu updates the moment you save.",
  },
  {
    phrases: ["which languages", "what languages"],
    keywords: [
      "language", "languages", "tamil", "english", "sinhala", "switch", "translate", "multilingual", "local",
    ],
    reply:
      "Suvai Menu supports Tamil, English, and Sinhala. You choose which languages to show, and your customers can switch with one tap.",
  },
  {
    phrases: ["who is it for", "what shops", "food court", "tea shop", "coffee shop", "juice bar"],
    keywords: [
      "restaurant", "restaurants", "cafe", "cafes", "coffee", "tea", "bakery", "bakeries",
      "juice", "hotel", "hotels", "kottu", "sweet", "sweets", "shop", "shops", "outlet", "outlets",
      "business", "who", "sri", "lanka", "jaffna", "colombo",
    ],
    reply:
      "Suvai Menu is built for restaurants, cafes, coffee shops, tea shops, bakeries, juice bars, hotels, kottu houses, sweet shops, and food courts across Sri Lanka.",
  },
  {
    phrases: ["how long", "get started", "go live", "set up"],
    keywords: [
      "quick", "quickly", "fast", "live", "afternoon", "setup", "onboard", "onboarding",
      "start", "long", "time", "soon", "today", "safe", "security", "separate", "secret",
    ],
    reply:
      "Your shop can go live in one afternoon! Share your menu and logo with us and our team will set up your address, login, and secret table QR codes with you.",
    showCta: true,
  },
];

function findFaqReply(query: string, items: [string, string][]): { text: string; showCta?: boolean; link?: { href: string; label: string } } {
  const q = query.toLowerCase().trim();
  if (!q) return { text: "Please type a keyword or tap one of the popular questions below." };

  if (/^(hi|hello|hey|vanakkam|ayubowan|good\s*(morning|afternoon|evening))\b/.test(q)) {
    return {
      text: "Hello! Welcome to Suvai Menu. Ask me about pricing, QR menus, table ordering, Tamil/English/Sinhala support, the live demo, or starting your 30-day free trial.",
    };
  }

  if (/^(thanks|thank you|thx|ok|okay|great|cool|bye|goodbye)\b/.test(q)) {
    return {
      text: "You're welcome! Let me know anytime if you have more questions about Suvai Menu.",
      showCta: true,
    };
  }

  // Exact or substring match against FAQ questions
  for (const [question, answer] of items) {
    if (question.toLowerCase().includes(q) || q.includes(question.toLowerCase())) {
      return { text: answer };
    }
  }

  const normalized = q.replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const words = normalized.split(" ").filter(Boolean);

  // Score against Suvai Menu website intents (phrases + single-word keywords)
  let bestIntent: BotIntent | null = null;
  let bestScore = 0;

  for (const intent of SITE_INTENTS) {
    let score = 0;
    if (intent.phrases) {
      for (const phrase of intent.phrases) {
        if (normalized.includes(phrase)) score += 5;
      }
    }
    for (const w of words) {
      if (intent.keywords.includes(w)) score += 3;
    }
    if (score > bestScore) {
      bestScore = score;
      bestIntent = intent;
    }
  }

  if (bestIntent && bestScore >= 3) {
    return {
      text: bestIntent.reply,
      showCta: bestIntent.showCta,
      link: bestIntent.link,
    };
  }

  // Fallback keyword match against FAQ items
  let bestIdx = -1;
  let faqScore = 0;
  items.forEach(([question, answer], idx) => {
    let score = 0;
    for (const w of words) {
      if (w.length > 2 && question.toLowerCase().includes(w)) score += 2;
      else if (w.length > 3 && answer.toLowerCase().includes(w)) score += 1;
    }
    if (score > faqScore) {
      faqScore = score;
      bestIdx = idx;
    }
  });

  if (bestIdx >= 0 && faqScore >= 2) {
    return { text: items[bestIdx][1] };
  }

  return {
    text: "I can help with Suvai Menu pricing (Starter, Growth, Pro), QR menus, table ordering, Tamil/English/Sinhala languages, live demo, login, or setup. Try a keyword or reach our team directly:",
    showCta: true,
  };
}

const WELCOME_MSG: ChatMsg = {
  id: 1,
  from: "bot",
  text: "Hi! I'm the Suvai Menu assistant. Tap a question below or type what you'd like to know.",
};

/** Bottom-right FAQ chatbot widget using the landing page FAQ items. */
export function FaqChatbot({ items = FAQ_ITEMS }: { items?: [string, string][] }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([WELCOME_MSG]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const nextIdRef = useRef(2);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing, open]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const replyWith = (userText: string, reply: { text: string; showCta?: boolean; link?: { href: string; label: string } }) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const uid = nextIdRef.current++;
    setMessages((prev) => [...prev, { id: uid, from: "user", text: userText }]);
    setTyping(true);
    timerRef.current = setTimeout(() => {
      const bid = nextIdRef.current++;
      setMessages((prev) => [...prev, { id: bid, from: "bot", text: reply.text, showCta: reply.showCta, link: reply.link }]);
      setTyping(false);
    }, 240);
  };

  const askFaq = (question: string, answer: string) => {
    replyWith(question, { text: answer });
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput("");
    replyWith(text, findFaqReply(text, items));
  };

  const resetChat = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setTyping(false);
    setMessages([WELCOME_MSG]);
  };

  return (
    <div className="sp-bot-wrap">
      <AnimatePresence>
        {open && (
          <motion.section
            className="sp-bot-win"
            aria-label="Suvai Menu FAQ assistant"
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.95 }}
            transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <header className="sp-bot-head">
              <div className="sp-bot-who">
                <span className="sp-bot-avatar">
                  <img src="/chatbot-icon.png" alt="" />
                </span>
                <div>
                  <strong>Suvai Assistant</strong>
                  <small><i aria-hidden />FAQ &amp; instant answers</small>
                </div>
              </div>
              <div className="sp-bot-actions">
                <button type="button" onClick={resetChat} title="Reset conversation" aria-label="Reset conversation">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                    <path d="M3 3v5h5" />
                  </svg>
                </button>
                <button type="button" onClick={() => setOpen(false)} title="Close chat" aria-label="Close chat">
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </header>

            <div className="sp-bot-msgs" ref={bodyRef}>
              {messages.map((m) => (
                <div key={m.id} className={`sp-bot-msg ${m.from}`}>
                  <div className="sp-bot-bubble">
                    <p>{m.text}</p>
                    {(m.showCta || m.link) && (
                      <div className="sp-bot-cta">
                        {m.link && (
                          <Link href={m.link.href} onClick={() => setOpen(false)}>
                            {m.link.label}
                          </Link>
                        )}
                        {m.showCta && (
                          <>
                            <Link href="/contact" onClick={() => setOpen(false)}>Contact us</Link>
                            <a href="https://wa.me/94714312534" target="_blank" rel="noopener noreferrer">WhatsApp</a>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {typing && (
                <div className="sp-bot-msg bot">
                  <div className="sp-bot-bubble sp-bot-typing" aria-label="Typing">
                    <span /><span /><span />
                  </div>
                </div>
              )}
            </div>

            <div className="sp-bot-faqs" aria-label="FAQ questions">
              <div className="sp-bot-faqs-lbl">Popular questions</div>
              <div className="sp-bot-chips">
                {items.map(([q, a]) => (
                  <button key={q} type="button" onClick={() => askFaq(q, a)}>
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <form className="sp-bot-form" onSubmit={onSubmit}>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a question..."
                aria-label="Ask a question"
              />
              <button type="submit" aria-label="Send message" disabled={!input.trim()}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M22 2L11 13" />
                  <path d="M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <button
        type="button"
        className={`sp-bot-btn ${open ? "open" : ""}`}
        aria-label={open ? "Close FAQ assistant" : "Open FAQ assistant"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        title="Ask Suvai Assistant"
      >
        {!open && (
          <span className="sp-bot-hi" aria-hidden="true">
            <span>Hi!</span>
          </span>
        )}
        <span className="sp-bot-mascot">
          <img src="/chatbot-icon.png" alt="Suvai Assistant" />
        </span>
        {!open && <span className="sp-bot-dot" aria-hidden />}
      </button>
    </div>
  );
}
