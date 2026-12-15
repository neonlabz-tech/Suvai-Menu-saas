import Link from "next/link";
import { BackToTop, CountUp, HeroStage3D, MobileMenu, Parallax, PhoneDemo, Reveal, ScrollBar, ShowcasePhone, SmoothScroll, StickyNav } from "@/components/landing";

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
const FAQ = [
  ["Do my customers need to install an app?", "No. They scan the QR code with the normal phone camera and the menu opens in the browser. It works on any phone."],
  ["Can customers order from the table?", "Yes. Every table gets its own secret QR code. Customers place the order, your staff confirm it, and the customer follows the status live. Payment stays cash."],
  ["Can I change prices and items myself?", "Yes. Change a price, add a dish, upload a photo or hide a sold-out item from your dashboard. The menu updates the moment you save."],
  ["Which languages are supported?", "Tamil, English and Sinhala. You choose which ones to show, and customers switch with one tap."],
  ["Is there a free trial?", "Yes, 30 days. Contact us and we will set your shop up with you."],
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
      <StickyNav>
        <div className="bar">
          <a href="#top"><img src="/suvai-logo-dark.png" alt="Suvai Menu" /></a>
          <nav className="links">
            <a href="#features">Features</a>
            <a href="#for">Who it is for</a>
            <a href="#how">How it works</a>
            <a href="#demo">Live demo</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="right">
            <Link className="sp-btn white" href="/login">Log in</Link>
            <a className="sp-btn green" href="#cta">Start free trial</a>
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
              <a className="sp-btn green lg" href="#cta">Start free trial</a>
              <a className="sp-btn white lg" href="#demo">See it live</a>
            </div>
            <div className="sp-note"><b>30 days free</b><i />No app to install<i />Cash friendly</div>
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

      <section className="sp-sec" id="features">
        <div className="sp-wrap">
          <Reveal className="sp-center">
            <span className="sp-eyebrow">Features</span>
            <h2>Everything a shop needs.<br />Nothing it doesn&apos;t.</h2>
            <p className="sub">Simple enough for a small tea shop on day one. Solid enough to run a busy restaurant or cafe.</p>
          </Reveal>
          <div className="sp-bento">
            <Reveal className="sp-card s3 mint">
              <h3>Scan. See. Done.</h3>
              <p>The menu opens instantly from the QR. No app, no sign-up. Switch Tamil, English or Sinhala with one tap.</p>
              <div className="viz">
                <div className="v-langs"><span>தமிழ்</span><span className="on">English</span><span>සිංහල</span></div>
                <div className="v-lines"><div>Cappuccino <b>Rs. 480</b></div><div>Milk Tea <b>Rs. 120</b></div></div>
              </div>
            </Reveal>
            <Reveal className="sp-card s3" delay={0.08}>
              <h3>Order from the table</h3>
              <p>A secret QR on every table. Customers order, staff confirm, and the customer sees the live status.</p>
              <div className="viz">
                <div className="v-steps">
                  <div className="done"><i />Sent</div><div className="done"><i />Confirmed</div><div className="done now"><i />Preparing</div><div><i />Ready</div><div><i />Served</div>
                </div>
              </div>
            </Reveal>
            <Reveal className="sp-card s2 sky">
              <h3>Edit in seconds</h3>
              <p>Change a price or hide a sold-out dish. It updates the moment you save.</p>
              <div className="viz v-edit">
                <div className="row1">Egg Kottu <span className="price">Rs. 650</span></div>
                <div className="row1">Sold out <span className="v-toggle on" /></div>
              </div>
            </Reveal>
            <Reveal className="sp-card s2 lilac" delay={0.08}>
              <h3>Your colours, your logo</h3>
              <p>Pick your brand colour and upload a cover photo. The menu feels like your shop.</p>
              <div className="viz">
                <div className="v-sw"><i style={{ background: "#17b26a" }} /><i style={{ background: "#2f6db5" }} /><i style={{ background: "#6b5bd6" }} /><i style={{ background: "#e5384f" }} /><i style={{ background: "#151a1d" }} /></div>
                <div className="v-bar">Your shop name</div>
              </div>
            </Reveal>
            <Reveal className="sp-card s2 dark" delay={0.16}>
              <h3>Safe by design</h3>
              <p>Every shop&apos;s data is kept separate. Table codes cannot be guessed.</p>
              <div className="viz v-safe"><div><i />Separate data per shop</div><div><i />Secret table codes</div></div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="sp-sec" id="for" style={{ paddingTop: 20 }}>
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

      <section className="sp-dark" id="demo">
        <div className="glow" style={{ width: 420, height: 420, background: "rgba(23,178,106,.45)", left: -100, top: -80 }} />
        <div className="glow" style={{ width: 380, height: 380, background: "rgba(80,150,230,.35)", right: -80, bottom: -90, animationDelay: "-9s" }} />
        <div className="glow" style={{ width: 300, height: 300, background: "rgba(150,120,230,.3)", left: "40%", top: "50%", animationDelay: "-14s" }} />
        <div className="sp-wrap">
          <ShowcasePhone>
            <span className="sp-eyebrow">Live demo</span>
            <h2>Try it.<br />Tap a language.</h2>
            <p className="sub">This is what your customers see. Switch the language, change the shop colour, and imagine your own menu in it.</p>
          </ShowcasePhone>
        </div>
      </section>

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

      <section className="sp-wrap" style={{ paddingBottom: 40 }}>
        <Reveal>
          <div className="sp-stats">
            <div className="sp-stat mint"><i className="sp-stat-dot" aria-hidden /><CountUp to={3} /><span>Languages</span></div>
            <div className="sp-stat"><i className="sp-stat-dot" aria-hidden /><CountUp to={0} suffix=" apps" /><span>To install</span></div>
            <div className="sp-stat sky"><i className="sp-stat-dot" aria-hidden /><CountUp to={30} suffix=" days" /><span>Free trial</span></div>
            <div className="sp-stat dark"><i className="sp-stat-dot" aria-hidden /><CountUp to={100} suffix="%" /><span>Menu under your control</span></div>
          </div>
        </Reveal>
      </section>

      <section className="sp-sec" id="faq">
        <div className="sp-wrap">
          <Reveal className="sp-center">
            <span className="sp-eyebrow">FAQ</span>
            <h2>Questions, answered.</h2>
          </Reveal>
          <div className="sp-faq">
            {FAQ.map(([q, a]) => (
              <Reveal key={q}><details><summary>{q}</summary><p>{a}</p></details></Reveal>
            ))}
          </div>
        </div>
      </section>

      <Reveal>
        <section className="sp-ctaband" id="cta">
          <div className="glow" style={{ width: 360, height: 360, background: "rgba(23,178,106,.5)", left: -80, top: -100 }} />
          <div className="glow" style={{ width: 320, height: 320, background: "rgba(80,150,230,.35)", right: -60, bottom: -100, animationDelay: "-8s" }} />
          <h2>Ready to take your<br />menu digital?</h2>
          <p>Contact us for your free 30-day trial. We will set up your shop with you.</p>
          <div className="btns">
            <Link className="sp-btn green lg" href="/login">Restaurant login</Link>
            <a className="sp-btn white lg" href="#demo">See it live</a>
          </div>
        </section>
      </Reveal>

      <BackToTop />

      <footer className="sp-foot">
        <div className="sp-wrap">
          <div><img src="/suvai-logo-dark.png" alt="Suvai Menu" /><small>Suvai Menu · Sri Lanka</small></div>
          <nav><a href="#features">Features</a><a href="#how">How it works</a><a href="#faq">FAQ</a><Link href="/login">Log in</Link></nav>
          <div className="langs-line">தமிழ் · English · සිංහල</div>
        </div>
      </footer>
    </div>
  );
}
