"use client";

import { useState } from "react";
import { submitWeb3Form } from "@/lib/web3forms";

const BUSINESS_TYPES = [
  "Restaurant",
  "Cafe / Coffee Shop",
  "Tea Shop / Short Eats",
  "Bakery / Sweet Shop",
  "Juice Bar / Ice Cream",
  "Hotel / Food Court",
  "Other",
];

/** Interactive demo booking form collecting restaurant and contact details. */
export function BookDemoForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [restaurantName, setRestaurantName] = useState("");
  const [businessType, setBusinessType] = useState(BUSINESS_TYPES[0]);
  const [city, setCity] = useState("");
  const [notes, setNotes] = useState("");
  const [botcheck, setBotcheck] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentRestaurant, setSentRestaurant] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (botcheck) return;

    setBusy(true);
    setError("");

    const trimmedRestaurant = restaurantName.trim();
    const result = await submitWeb3Form({
      subject: `Suvai Menu Demo Request: ${trimmedRestaurant} — ${name.trim()}`,
      from_name: "Suvai Menu Book Demo Form",
      replyto: email.trim(),
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      restaurant_name: trimmedRestaurant,
      business_type: businessType,
      city: city.trim() || "Not specified",
      notes: notes.trim() || "None",
    });

    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setSentRestaurant(trimmedRestaurant);
    setName("");
    setPhone("");
    setEmail("");
    setRestaurantName("");
    setBusinessType(BUSINESS_TYPES[0]);
    setCity("");
    setNotes("");
  }

  if (sentRestaurant) {
    return (
      <div className="sp-contact-card sp-contact-sent" role="status">
        <div className="sp-contact-check" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </div>
        <h3>Demo booked!</h3>
        <p>
          Thank you! Your demo request for <b>{sentRestaurant}</b> has been sent to <b>support@suvaimenu.com</b>. Our team will reach out shortly via WhatsApp or email to confirm your walkthrough.
        </p>
        <button type="button" className="sp-btn green" onClick={() => setSentRestaurant("")}>
          Book another demo
        </button>
      </div>
    );
  }

  return (
    <form className="sp-contact-card sp-contact-form" onSubmit={onSubmit} noValidate={false}>
      <div className="sp-contact-form-head">
        <h2>Schedule your live demo</h2>
        <p>Tell us about your restaurant and we will set up a 1-on-1 walkthrough.</p>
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
          <span>Phone / WhatsApp *</span>
          <input
            type="tel"
            name="phone"
            required
            placeholder="+94 77 123 4567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </label>
      </div>

      <div className="sp-contact-row">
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

        <label className="sp-field">
          <span>Restaurant / Shop name *</span>
          <input
            type="text"
            name="restaurantName"
            required
            placeholder="Yarl Spice Kitchen"
            value={restaurantName}
            onChange={(e) => setRestaurantName(e.target.value)}
          />
        </label>
      </div>

      <div className="sp-contact-row">
        <label className="sp-field">
          <span>Business type</span>
          <select name="businessType" value={businessType} onChange={(e) => setBusinessType(e.target.value)}>
            {BUSINESS_TYPES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label className="sp-field">
          <span>City / Location *</span>
          <input
            type="text"
            name="city"
            required
            placeholder="Jaffna, Colombo, Kandy..."
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
        </label>
      </div>

      <label className="sp-field">
        <span>Notes or questions</span>
        <textarea
          name="notes"
          rows={3}
          placeholder="Menu languages needed (Tamil, English, Sinhala), number of branches, or anything specific you want to see..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>

      <button type="submit" className="sp-btn green lg sp-contact-submit" disabled={busy}>
        {busy ? "Booking demo..." : "Book a demo"}
      </button>
    </form>
  );
}
