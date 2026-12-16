import type { Metadata } from "next";
import Link from "next/link";
import { BackToTop, FaqChatbot, MobileMenu, ScrollBar, SectionLink, SiteFooter, SmoothScroll, StickyNav, WhatsAppButton } from "@/components/landing";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact Us - Suvai Menu",
  description: "Contact Suvai Menu at info@theneonlabz.com for your free 30-day trial, QR menu setup, or support.",
};

export default function ContactPage() {
  return (
    <div className="sp">
      <SmoothScroll />
      <ScrollBar />
      <StickyNav>
        <div className="bar">
          <Link href="/"><img src="/suvai-logo-dark.png" alt="Suvai Menu" /></Link>
          <nav className="links">
            <SectionLink to="pricing" homePrefix="/">Pricing</SectionLink>
            <SectionLink to="for" homePrefix="/">Who it is for</SectionLink>
            <SectionLink to="how" homePrefix="/">How it works</SectionLink>
            <SectionLink to="demo" homePrefix="/">Live demo</SectionLink>
            <Link href="/contact" className="on">Contact</Link>
          </nav>
          <div className="right">
            <Link className="sp-btn white" href="/login">Log in</Link>
            <Link className="sp-btn green" href="/contact?topic=trial">Start free trial</Link>
            <MobileMenu homePrefix="/" />
          </div>
        </div>
      </StickyNav>

      <section className="sp-contact-hero">
        <div className="sp-mesh" aria-hidden><i /><i /><i /><i /><i /></div>
        <div className="sp-wrap sp-contact-grid">
          <div className="sp-contact-info">
            <span className="sp-eyebrow">Contact us</span>
            <h1>
              Let&apos;s get your menu <span className="sp-hl">online</span>.
            </h1>
            <p className="lead">
              Want to start your free 30-day trial, request a live walkthrough, or ask a question? Send us a message and we will help set up your shop with you.
            </p>

            <div className="sp-contact-cards">
              <a className="sp-contact-item" href="mailto:info@theneonlabz.com">
                <span className="sp-contact-ic mint" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="5" width="18" height="14" rx="3" />
                    <path d="M3 7l9 6 9-6" />
                  </svg>
                </span>
                <div>
                  <small>Email us</small>
                  <strong>info@theneonlabz.com</strong>
                </div>
              </a>

              <a className="sp-contact-item" href="https://wa.me/94714312534" target="_blank" rel="noopener noreferrer">
                <span className="sp-contact-ic sky" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                  </svg>
                </span>
                <div>
                  <small>WhatsApp</small>
                  <strong>+94 71 431 2534</strong>
                </div>
              </a>

              <div className="sp-contact-item static">
                <span className="sp-contact-ic lilac" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                </span>
                <div>
                  <small>Free onboarding</small>
                  <strong>30 days free · Tamil, English &amp; Sinhala</strong>
                </div>
              </div>
            </div>
          </div>

          <ContactForm />
        </div>
      </section>

      <BackToTop />
      <WhatsAppButton />
      <FaqChatbot />

      <SiteFooter homePrefix="/" />
    </div>
  );
}
