import Link from "next/link";
import { BackToTop, CountUp, DemoSection, FAQ_ITEMS, FaqChatbot, HeroStage3D, MobileMenu, Parallax, PhoneDemo, PricingSection, Reveal, ScrollBar, SectionLink, SiteFooter, SmoothScroll, StickyNav, WhatsAppButton } from "@/components/landing";
import { connectDB } from "@/lib/db";
import { Restaurant } from "@/lib/models";

export const dynamic = "force-dynamic";

async function getRestaurantCount(): Promise<number> {
  try {
    await connectDB();
    return await Restaurant.countDocuments();
  } catch {
    return 0;
  }
}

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
const FOR: [string, string, string, string][] = [
  ["🍽️", "#e4f6ee", "Restaurants", "Full menus, categories and table ordering for busy dining rooms."],
  ["☕", "#e3f0f8", "Cafes & coffee shops", "Show every brew, size and add-on with photos. Customers order from the table."],
  ["🍵", "#ebe6f8", "Tea shops", "Fast, simple menus for tea, short eats and snacks. Easy for any owner."],
  ["🥐", "#eef5d6", "Bakeries & sweet shops", "Put cakes, pastries and sweets on a beautiful, photo-first menu."],
  ["🥤", "#f8e3f0", "Juice bars & ice cream", "Seasonal items, sizes and prices changed in seconds."],
  ["🏨", "#e4f6ee", "Hotels & food courts", "One platform, many outlets, each with its own menu and QR codes."],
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

export default async function Home() {
  const restaurantCount = await getRestaurantCount();
  return (
    <div className="sp">
      <SmoothScroll />
      <ScrollBar />
      <StickyNav>
        <div className="bar">
          <SectionLink to="top"><img src="/suvai-logo-dark.png" alt="Suvai Menu" /></SectionLink>
          <nav className="links">
            <SectionLink to="pricing">Pricing</SectionLink>
            <SectionLink to="for">Who it is for</SectionLink>
            <SectionLink to="how">How it works</SectionLink>
            <SectionLink to="demo">Live demo</SectionLink>
            <Link href="/contact">Contact</Link>
          </nav>
          <div className="right">
            <Link className="sp-btn white" href="/login">Log in</Link>
            <Link className="sp-btn green" href="/contact?topic=trial">Start free trial</Link>
            <MobileMenu />
          </div>
        </div>
      </StickyNav>

      <section className="sp-hero" id="top">
        <div className="sp-mesh" aria-hidden><i /><i /><i /><i /><i /></div>
        <div className="sp-wrap">
          <div>
            <h1>Your menu,<br />one <span className="sp-hl">scan</span> away.</h1>
            <p className="lead">
              A digital QR menu for restaurants, cafes, coffee shops and tea shops. Customers read it in Tamil, English or Sinhala and order straight from the table. You stay in control of every price and photo.
            </p>
            <div className="sp-cta">
              <Link className="sp-btn green lg" href="/contact?topic=trial">Start free trial</Link>
              <SectionLink className="sp-btn white lg" to="demo">See it live</SectionLink>
            </div>
            <div className="sp-note"><b>30 days free</b><i />Works in any browser<i />Cash friendly</div>
          </div>
          <Parallax offset={40}><HeroStage3D>
            <div className="qr-float"><QrArt /></div>
            <PhoneDemo />
            <div className="phone-chip c1"><i>✓</i>Order confirmed</div>
            <div className="phone-chip c2"><i>☕</i>Table 4 · 2 items</div>
            <div className="phone-chip c3"><i>Rs</i>Cash received</div>
          </HeroStage3D></Parallax>
        </div>
      </section>

      <div className="sp-marq" aria-hidden>
        <div className="track">{[...SHOPS, ...SHOPS, ...SHOPS].map((s, i) => <span key={i}>{s}</span>)}</div>
      </div>

      <PricingSection />

      <section className="sp-sec" id="for">
        <div className="sp-wrap">
          <Reveal className="sp-center">
            <span className="sp-eyebrow">Made for you</span>
            <h2>Whatever you serve,<br />your menu fits.</h2>
            <p className="sub">Restaurants, cafes, coffee shops, tea shops and more. Same easy dashboard, your own colours, your own menu.</p>
          </Reveal>
          <div className="sp-for">
            {FOR.map(([ic, bg, t, d], i) => (
              <Reveal key={t} delay={(i % 3) * 0.08}>
                <div className="c"><span className="em" style={{ background: bg }}>{ic}</span><div><h3>{t}</h3><p>{d}</p></div></div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <DemoSection>
        <span className="sp-eyebrow">Live demo</span>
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
          <div className="sp-steps">
            {STEPS.map(([n, t, d], i) => (
              <Reveal key={n} delay={i * 0.1}>
                <div className={`sp-step step-${i + 1}`}>
                  <div className="sp-step-head">
                    <div className="n">{n}</div>
                    <span className="sp-step-ic"><StepIcon index={i} /></span>
                  </div>
                  <h3>{t}</h3>
                  <p>{d}</p>
                  <div className="sp-step-bar" aria-hidden><i style={{ width: `${((i + 1) / 3) * 100}%` }} /></div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="sp-wrap" style={{ paddingBottom: 92 }}>
        <Reveal>
          <div className="sp-stats">
            <div className="sp-stat mint"><i className="sp-stat-dot" aria-hidden /><CountUp to={3} /><span>Languages</span></div>
            <div className="sp-stat"><i className="sp-stat-dot" aria-hidden /><CountUp to={restaurantCount} /><span>Restaurants</span></div>
            <div className="sp-stat sky"><i className="sp-stat-dot" aria-hidden /><CountUp to={30} suffix=" days" /><span>Free trial</span></div>
            <div className="sp-stat dark"><i className="sp-stat-dot" aria-hidden /><CountUp to={100} suffix="%" /><span>Menu under your control</span></div>
          </div>
        </Reveal>
      </section>

      <Reveal>
        <section className="sp-ctaband" id="cta">
          <div className="glow" style={{ width: 360, height: 360, background: "rgba(23,178,106,.5)", left: -80, top: -100 }} />
          <div className="glow" style={{ width: 320, height: 320, background: "rgba(80,150,230,.35)", right: -60, bottom: -100, animationDelay: "-8s" }} />
          <h2>Ready to take your<br />menu digital?</h2>
          <p>Contact us for your free 30-day trial. We will set up your shop with you.</p>
          <div className="btns">
            <Link className="sp-btn green lg" href="/contact">Contact us</Link>
            <Link className="sp-btn white lg" href="/login">Restaurant login</Link>
            <SectionLink className="sp-btn white lg" to="demo">See it live</SectionLink>
          </div>
        </section>
      </Reveal>

      <BackToTop />
      <WhatsAppButton />
      <FaqChatbot items={FAQ_ITEMS} />

      <SiteFooter />
    </div>
  );
}
