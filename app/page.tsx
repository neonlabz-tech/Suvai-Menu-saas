import Link from "next/link";
import { Coffee, Croissant, CupSoda, Hotel, Leaf, UtensilsCrossed } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  CountUp,
  DemoSection,
  FAQ_ITEMS,
  FaqAccordion,
  HeroStage3D,
  LandingNav,
  MobileFlowPreview,
  PhoneDemo,
  // PricingSection,
  Reveal,
  ScrollBar,
  SectionLink,
  SiteFooter,
  SmoothScroll,
  WhatsAppButton,
} from "@/components/landing";

const STEPS = [
  ["01", "We set you up", "Tell us your shop name. We create your menu address and your login."],
  ["02", "Add your menu", "Upload photos, set prices, write names in Tamil, English and Sinhala."],
  ["03", "Print the QR", "Stick one on every table. Customers scan and your shop goes digital."],
];

function StepIcon({ index }: { index: number }) {
  if (index === 0) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M3 9l1.5-4.5A2 2 0 0 1 6.4 3h11.2a2 2 0 0 1 1.9 1.5L21 9" />
        <path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
        <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="4" y="3" width="16" height="18" rx="3" />
        <path d="M8 8h8M8 12h8M8 16h5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <path d="M14 14h3v3h-3zM17 17h4v4h-4zM21 14v.01M14 21h.01" />
    </svg>
  );
}
const SHOPS = ["Restaurants", "Cafes", "Coffee shops", "Tea shops", "Bakeries", "Juice bars", "Hotels", "Kottu houses", "Sweet shops", "Food courts"];
const FOR: [LucideIcon, string, string, string, string][] = [
  [UtensilsCrossed, "#e4f6ee", "#0e9f6e", "Restaurants", "Full menus, categories and table ordering for busy dining rooms."],
  [Coffee, "#e3f0f8", "#2f6db5", "Cafes & coffee shops", "Show every brew, size and add-on with photos. Customers order from the table."],
  [Leaf, "#ebe6f8", "#6b5bd6", "Tea shops", "Fast, simple menus for tea, short eats and snacks. Easy for any owner."],
  [Croissant, "#eef5d6", "#5b8316", "Bakeries & sweet shops", "Put cakes, pastries and sweets on a beautiful, photo-first menu."],
  [CupSoda, "#f8e3f0", "#b83272", "Juice bars & ice cream", "Seasonal items, sizes and prices changed in seconds."],
  [Hotel, "#e4f6ee", "#0e9f6e", "Hotels & food courts", "One platform, many outlets, each with its own menu and QR codes."],
];

function QrArt() {
  const cells: JSX.Element[] = [];
  const on = "0110111000101101110010010110100101101011010011101101001001011010110110100".split("");
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if (on[(y * 9 + x) % on.length] === "1") cells.push(<rect key={`${x}${y}`} x={x * 10 + 5} y={y * 10 + 5} width="8" height="8" rx="2" fill="#151a1d" />);
  return (
    <svg viewBox="0 0 100 100">
      <rect x="2" y="2" width="30" height="30" rx="6" fill="none" stroke="#17b26a" strokeWidth="6" /><rect x="12" y="12" width="10" height="10" rx="2" fill="#17b26a" />
      <rect x="68" y="2" width="30" height="30" rx="6" fill="none" stroke="#17b26a" strokeWidth="6" /><rect x="78" y="12" width="10" height="10" rx="2" fill="#17b26a" />
      <rect x="2" y="68" width="30" height="30" rx="6" fill="none" stroke="#17b26a" strokeWidth="6" /><rect x="12" y="78" width="10" height="10" rx="2" fill="#17b26a" />
      <g>{cells.filter((_, i) => i % 3 !== 0).slice(0, 22)}</g>
    </svg>
  );
}

export default function Home() {
  return (
    <div className="sp">
      <SmoothScroll />
      <ScrollBar />
      <LandingNav />

      <section className="sp-hero" id="top">
        <div className="sp-mesh" aria-hidden><i /><i /><i /><i /><i /></div>
        <div className="sp-wrap">
          <div>
            <h1>Your menu,<br />one <span className="sp-hl">scan</span> away.</h1>
            <p className="lead">
              Digital QR menus in Tamil, English &amp; Sinhala. Customers scan, browse, and order straight from the table.
            </p>
            <div className="sp-cta">
              <Link className="sp-btn green lg" href="/book-demo">Book a demo</Link>
              <SectionLink className="sp-btn white lg" to="how">How it works</SectionLink>
            </div>
            <div className="sp-note"><b>30 days free trial</b><i />Works in any browser<i />Cash friendly</div>
          </div>
          <HeroStage3D>
            <div className="qr-float"><QrArt /></div>
            <PhoneDemo />
            <div className="phone-chip c1"><i>✓</i>Order confirmed</div>
            <div className="phone-chip c2"><i><Coffee size={15} strokeWidth={2.2} aria-hidden="true" /></i>Table 4 · 2 items</div>
            <div className="phone-chip c3"><i>Rs</i>Cash received</div>
          </HeroStage3D>
        </div>
      </section>

      <div className="sp-marq" aria-hidden>
        <div className="track">{[...SHOPS, ...SHOPS, ...SHOPS].map((s, i) => <span key={i}>{s}</span>)}</div>
      </div>

      <MobileFlowPreview />

      {/* <PricingSection /> */}

      <section className="sp-sec" id="for">
        <div className="sp-wrap">
          <Reveal className="sp-center">
            <span className="sp-eyebrow">Made for you</span>
            <h2>Whatever you serve,<br />your menu fits.</h2>
            <p className="sub">Restaurants, cafes, coffee shops, tea shops and more. Same easy dashboard, your own colours, your own menu.</p>
          </Reveal>
          <div className="sp-for-marquee">
            <div className="sp-for">
              {FOR.map(([Icon, bg, fg, t, d], i) => (
                <Reveal key={t} delay={(i % 3) * 0.08}>
                  <div className="c">
                    <span className="em" style={{ background: bg, color: fg }}>
                      <Icon size={25} strokeWidth={1.9} aria-hidden="true" />
                    </span>
                    <div><h3>{t}</h3><p>{d}</p></div>
                  </div>
                </Reveal>
              ))}
              {FOR.map(([Icon, bg, fg, t, d]) => (
                <div key={`clone-${t}`} className="sp-for-clone" aria-hidden="true">
                  <div className="c">
                    <span className="em" style={{ background: bg, color: fg }}>
                      <Icon size={25} strokeWidth={1.9} aria-hidden="true" />
                    </span>
                    <div><h3>{t}</h3><p>{d}</p></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <DemoSection>
        <span className="sp-eyebrow">Features</span>
        <h2>Try it.<br />Tap a language.</h2>
        <p className="sub">This is what your customers see. Switch the language, change the shop colour, and imagine your own menu in it.</p>
      </DemoSection>

      <section className="sp-sec" id="how">
        <div className="sp-wrap">
          <Reveal className="sp-center">
            <span className="sp-eyebrow">How it works</span>
            <h2>Live in one afternoon.</h2>
            <p className="sub">We do the setup with you. You only decide what is on the menu.</p>
          </Reveal>
          <div className="sp-steps-cycle">
            <svg className="sp-cycle-svg-mob" viewBox="0 0 360 360" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id="spMobOrbitGrad" x1="229" y1="45" x2="324" y2="180" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#72e86b" stopOpacity="0.15" />
                  <stop offset="55%" stopColor="#2fd6a0" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#0f9668" stopOpacity="1" />
                </linearGradient>
              </defs>
              {/* Subtle rotating circular guide & animated orbital arrows */}
              <circle className="sp-mob-ring" cx="180" cy="180" r="144" stroke="rgba(15, 150, 104, 0.16)" strokeWidth="2" strokeDasharray="6 10" />
              <g className="sp-mob-orbit">
                {[0, 120, 240].map((deg) => (
                  <g key={deg} transform={`rotate(${deg} 180 180)`}>
                    <path
                      d="M 229.3 44.7 A 144 144 0 0 1 324 180"
                      stroke="url(#spMobOrbitGrad)"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 317.5 172.5 L 324 183.5 L 330.5 172.5"
                      stroke="#0f9668"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                ))}
              </g>
            </svg>

            {STEPS.map(([n, t, d], i) => (
              <Reveal key={n} delay={i * 0.1} className={`sp-step-slot slot-${i + 1}`}>
                <div className={`sp-step step-${i + 1}`}>
                  <div className="sp-step-head">
                    <div className="n">{n}</div>
                    <span className="sp-step-ic"><StepIcon index={i} /></span>
                  </div>
                  <h3>{t}</h3>
                  <p>{d}</p>
                  <div className="sp-step-bar" aria-hidden><i style={{ width: `${((i + 1) / 3) * 100}%` }} /></div>
                </div>
                {i < 2 && (
                  <div className={`sp-step-arrow ${i === 1 ? "flip" : ""}`} aria-hidden="true">
                    <svg viewBox="0 0 60 44" width="52" height="38" fill="none">
                      <path
                        d="M 18 4 Q 44 10 38 29 L 47 28 L 32 42 L 22 26 L 30 28 Q 34 14 18 4 Z"
                        fill="#0f9668"
                      />
                    </svg>
                  </div>
                )}
              </Reveal>
            ))}

            <div className="sp-cycle-mobile-loop" aria-hidden="true">
              <svg viewBox="0 0 64 64" width="22" height="22" fill="none">
                <path d="M13 33C13 20 22 12 34 12L34 7L45 15.5L34 24L34 19C25 19 18 25 17 34Z" fill="#0f9668" />
                <path d="M44 17C53 24 55 37 48 47L52.5 50L40 53L39 40.5L43.5 43.5C49 36 48 25 41 19Z" fill="#17b26a" />
                <path d="M41 50C30 56 18 51 14 40L9.5 42L14 30L25 36.5L20.5 38.5C24 46 33 49 41 46Z" fill="#0d8259" />
              </svg>
              <span>Update your menu anytime in seconds</span>
            </div>
          </div>
        </div>
      </section>

      <section className="sp-wrap">
        <Reveal>
          <div className="sp-stats">
            <div className="sp-stat mint"><i className="sp-stat-dot" aria-hidden /><CountUp to={3} suffix=" Languages" /><span>English · Tamil · Sinhala</span></div>
            <div className="sp-stat"><i className="sp-stat-dot" aria-hidden /><CountUp to={1} suffix=" scan" /><span>Instant QR table menu</span></div>
            <div className="sp-stat sky"><i className="sp-stat-dot" aria-hidden /><CountUp to={30} suffix=" days" /><span>Free trial</span></div>
            <div className="sp-stat dark"><i className="sp-stat-dot" aria-hidden /><CountUp to={100} suffix="%" /><span>Menu under your control</span></div>
          </div>
        </Reveal>
      </section>

      <section className="sp-sec sp-faq-sec" id="faq">
        <div className="sp-faq-glow" aria-hidden />
        <div className="sp-wrap sp-faq-grid">
          <Reveal className="sp-faq-left">
            <span className="sp-eyebrow">FAQ</span>
            <h2>Frequently asked<br />questions.</h2>
            <p className="sub">Quick answers about setup, languages, and table ordering.</p>
          </Reveal>
          <Reveal delay={0.08}>
            <FaqAccordion items={FAQ_ITEMS} />
          </Reveal>
        </div>
      </section>

      <Reveal>
        <section className="sp-ctaband" id="cta">
          <div className="glow" style={{ width: 360, height: 360, background: "rgba(23,178,106,.5)", left: -80, top: -100 }} />
          <div className="glow" style={{ width: 320, height: 320, background: "rgba(47,214,160,.32)", right: -60, bottom: -100, animationDelay: "-8s" }} />
          <h2>Ready to take your<br />menu digital?</h2>
          <p>Contact us for your free 30-day trial. We will set up your shop with you.</p>
          <div className="btns">
            <Link className="sp-btn green lg" href="/contact">Contact us</Link>
            <Link className="sp-btn white lg" href="/book-demo">Book a demo</Link>
          </div>
        </section>
      </Reveal>

      <WhatsAppButton />

      <SiteFooter />
    </div>
  );
}
