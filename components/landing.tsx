"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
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

/** Lenis smooth scrolling for the whole page (skipped when the visitor prefers reduced motion). */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ duration: 1.15, anchors: true });
    let raf = 0;
    const loop = (t: number) => { lenis.raf(t); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); lenis.destroy(); };
  }, []);
  return null;
}

/** Nav bar that gets a glass background after scrolling. */
export function StickyNav({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState(false);
  useEffect(() => {
    const f = () => setS(window.scrollY > 24);
    f(); window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return <header className={`sp-nav ${s ? "stuck" : ""}`}>{children}</header>;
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

/** Interactive 3D tilt container for the hero phone stage. */
export function HeroStage3D({ children }: { children: React.ReactNode }) {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(useTransform(rawY, [-0.5, 0.5], [9, -9]), { stiffness: 130, damping: 18 });
  const rotateY = useSpring(useTransform(rawX, [-0.5, 0.5], [-11, 11]), { stiffness: 130, damping: 18 });

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    rawX.set((e.clientX - r.left) / r.width - 0.5);
    rawY.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <div className="phone-stage" onPointerMove={onMove} onPointerLeave={onLeave}>
      <motion.div className="phone-stage-3d" style={{ rotateX, rotateY }}>
        {children}
      </motion.div>
    </div>
  );
}

/** Interactive phone: switch language and shop colour live. */
export function PhoneDemo({ initial = "en" }: { initial?: L }) {
  const interactive = false;
  const [lang, setLang] = useState<L>(initial);
  const [color, setColor] = useState(COLORS[0]);
  const d = DEMO[lang];
  // auto-cycle the language on the hero phone so visitors see all three
  useEffect(() => {
    const order: L[] = ["en", "ta", "si"];
    const t = setInterval(() => setLang((l) => order[(order.indexOf(l) + 1) % 3]), 3200);
    return () => clearInterval(t);
  }, []);

  const phone = (
    <div className="phone" style={{ ["--brand" as any]: color }}>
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
  return phone;
}

export function ShowcasePhone({ children }: { children?: React.ReactNode }) {
  const [lang, setLang] = useState<L>("en");
  const [color, setColor] = useState(COLORS[0]);
  const d = DEMO[lang];
  return (
    <>
      <div>
        {children}
        <div className="lp-tabs">
          {(["en", "ta", "si"] as L[]).map((l) => (
            <button key={l} className={l === lang ? "on" : ""} onClick={() => setLang(l)}>{l === "en" ? "English" : l === "ta" ? "தமிழ்" : "සිංහල"}</button>
          ))}
        </div>
        <div className="lp-colors">
          <span>Shop colour:</span>
          {COLORS.map((c) => <button key={c} className={c === color ? "on" : ""} style={{ background: c }} onClick={() => setColor(c)} aria-label={c} />)}
        </div>
      </div>
      <div className="phone-3d" style={{ ["--brand" as any]: color }}>
        <div className="phone-glow" aria-hidden />
        <div className="phone">
          <div className="phone-screen">
            <div className="ph-head" style={{ background: `linear-gradient(150deg, ${color}, color-mix(in srgb, ${color} 45%, #0b2018))`, transition: "background .5s" }}>
              <b>{d.shop}</b><small>{d.sub}</small>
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
            <div className="ph-cart" style={{ background: `linear-gradient(120deg, ${color}, color-mix(in srgb, ${color} 55%, #147450))`, transition: "background .5s" }}><span>{d.cart}</span><span>{d.view}</span></div>
          </div>
        </div>
      </div>
    </>
  );
}

const NAV_LINKS: [string, string][] = [["#features", "Features"], ["#for", "Who it is for"], ["#how", "How it works"], ["#demo", "Live demo"], ["#faq", "FAQ"]];

/** Burger button + dropdown for phones (the centre links are hidden on small screens). */
export function MobileMenu() {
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
        {NAV_LINKS.map(([h, t]) => <a key={h} href={h} onClick={() => setOpen(false)}>{t}</a>)}
        <a className="sp-btn green" href="#cta" onClick={() => setOpen(false)}>Start free trial</a>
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
