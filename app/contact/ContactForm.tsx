"use client";

import { useEffect, useState } from "react";

const TOPICS = [
  "Start 30-day free trial",
  "Request a live demo",
  "Pricing & plans",
  "Technical support",
  "Other",
];

const PLACEHOLDER_KEYS = new Set(["", "your_web3forms_access_key", "YOUR_WEB3FORMS_ACCESS_KEY"]);

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState("");
  const [botcheck, setBotcheck] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("topic");
    const map: Record<string, string> = {
      trial: TOPICS[0],
      demo: TOPICS[1],
      pricing: TOPICS[2],
      support: TOPICS[3],
    };
    if (param && map[param]) {
      setTopic(map[param]);
      setSent(false);
    }
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (botcheck) return;

    const accessKey = (process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY || "").trim();
    if (PLACEHOLDER_KEYS.has(accessKey)) {
      setError(
        "Web3Forms access key is not configured yet. Please add NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY for info@theneonlabz.com, or email us directly at info@theneonlabz.com."
      );
      return;
    }

    setBusy(true);
    setError("");

    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: accessKey,
          subject: `Suvai Menu Contact: ${topic} — ${name.trim()}`,
          from_name: "Suvai Menu Contact Form",
          replyto: email.trim(),
          name: name.trim(),
          email: email.trim(),
          topic,
          message: message.trim(),
          botcheck: false,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setError(data.message || "Could not send your message. Please try again or email info@theneonlabz.com.");
        return;
      }

      setSent(true);
      setName("");
      setEmail("");
      setTopic(TOPICS[0]);
      setMessage("");
    } catch {
      setError("Network error while sending. Please check your connection or email info@theneonlabz.com.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="sp-contact-card sp-contact-sent" role="status">
        <div className="sp-contact-check" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </div>
        <h3>Message sent!</h3>
        <p>
          Thank you for reaching out. Your inquiry has been delivered to <b>info@theneonlabz.com</b> and our team will reply soon.
        </p>
        <button type="button" className="sp-btn green" onClick={() => setSent(false)}>
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form className="sp-contact-card sp-contact-form" onSubmit={onSubmit} noValidate={false}>
      <div className="sp-contact-form-head">
        <h2>Send us a message</h2>
        <p>Messages go straight to our team at info@theneonlabz.com.</p>
      </div>

      {error && (
        <div className="err" role="alert">
          {error}
        </div>
      )}

      {/* Web3Forms honeypot spam protection */}
      <input
        type="checkbox"
        name="botcheck"
        checked={botcheck}
        onChange={(e) => setBotcheck(e.target.checked)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ display: "none" }}
      />

      <div className="sp-contact-row">
        <label className="sp-field">
          <span>Your name *</span>
          <input
            type="text"
            name="name"
            required
            placeholder="Kasun Perera"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <label className="sp-field">
          <span>Email address *</span>
          <input
            type="email"
            name="email"
            required
            placeholder="you@restaurant.lk"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
      </div>

      <label className="sp-field">
        <span>How can we help?</span>
        <select name="topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
          {TOPICS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>

      <label className="sp-field">
        <span>Message *</span>
        <textarea
          name="message"
          rows={5}
          required
          placeholder="Tell us about your restaurant, number of tables, or any questions you have..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </label>

      <button type="submit" className="sp-btn green lg sp-contact-submit" disabled={busy}>
        {busy ? "Sending message..." : "Send message"}
      </button>
    </form>
  );
}
