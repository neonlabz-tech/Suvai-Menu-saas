import type { Metadata } from "next";
import { BackToTop, FaqChatbot, LandingNav, ScrollBar, SiteFooter, SmoothScroll, WhatsAppButton } from "@/components/landing";
import { BookDemoForm } from "./BookDemoForm";

export const metadata: Metadata = {
  title: "Book a Demo - Suvai Menu",
  description: "Book a live walkthrough of Suvai Menu for your restaurant, cafe, or tea shop with Tamil, English, and Sinhala QR menus.",
};

export default function BookDemoPage() {
  return (
    <div className="sp">
      <SmoothScroll />
      <ScrollBar />
      <LandingNav homePrefix="/" active="book-demo" />

      <section className="sp-contact-hero">
        <div className="sp-mesh" aria-hidden><i /><i /><i /><i /><i /></div>
        <div className="sp-wrap sp-contact-grid">
          <div className="sp-contact-info">
            <span className="sp-eyebrow">Book a demo</span>
            <h1>
              See your menu <span className="sp-hl">live</span> in action.
            </h1>
            <p className="lead">
              Share your restaurant details and our team will walk you through your custom QR menu, Tamil/English/Sinhala switching, and live table ordering.
            </p>
          </div>

          <BookDemoForm />
        </div>
      </section>

      <BackToTop />
      <WhatsAppButton />
      <FaqChatbot />

      <SiteFooter homePrefix="/" />
    </div>
  );
}
