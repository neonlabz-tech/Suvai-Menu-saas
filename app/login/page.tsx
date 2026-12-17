"use client";
import { useState } from "react";
import { Globe, QrCode, ReceiptText } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error || "Login failed");
    window.location.href = data.role === "superadmin" ? "/super" : "/admin";
  }

  return (
    <div className="auth">
      <div className="auth-art">
        <div className="orb o1" /><div className="orb o2" /><div className="orb o3" />
        <div className="auth-mid">
          <div className="auth-stage" aria-hidden="true">
            <div className="auth-qrcard">
              <svg viewBox="0 0 100 100" className="qr-svg">
                <rect x="4" y="4" width="28" height="28" rx="6" fill="none" stroke="#0e9f6e" strokeWidth="6" /><rect x="13" y="13" width="10" height="10" rx="2" fill="#0e9f6e" />
                <rect x="68" y="4" width="28" height="28" rx="6" fill="none" stroke="#0e9f6e" strokeWidth="6" /><rect x="77" y="13" width="10" height="10" rx="2" fill="#0e9f6e" />
                <rect x="4" y="68" width="28" height="28" rx="6" fill="none" stroke="#0e9f6e" strokeWidth="6" /><rect x="13" y="77" width="10" height="10" rx="2" fill="#0e9f6e" />
                {[[42,6],[54,6],[42,18],[58,20],[6,42],[18,44],[30,42],[44,44],[58,42],[72,44],[86,42],[44,58],[56,64],[70,58],[84,64],[44,76],[58,84],[72,76],[86,84],[70,90],[42,90]].map(([x,y],i)=><rect key={i} x={x} y={y} width="8" height="8" rx="2" fill={i%5===0?"#17b26a":"#0b3d2c"} />)}
              </svg>
              <div className="qr-scan" />
            </div>
            <div className="qr-cap">Scan · Order · Enjoy</div>
          </div>
        </div>
        <div className="auth-copy">
          <h2>Welcome to <span className="gradient-text">Suvai Menu</span></h2>
          <p>Manage your menu, table QR codes and live orders from one place.</p>
          <ul className="auth-feats">
            <li><span><QrCode size={15} strokeWidth={2.1} aria-hidden /></span>QR menus for every table</li>
            <li><span><ReceiptText size={15} strokeWidth={2.1} aria-hidden /></span>Live orders in real time</li>
            <li><span><Globe size={15} strokeWidth={2.1} aria-hidden /></span>Tamil · English · Sinhala</li>
          </ul>
        </div>
      </div>
      <div className="auth-form">
        <form className="card stack" onSubmit={submit}>
          <h1>Sign in</h1>
          <div className="muted">Use the email and password we gave you.</div>
          {error && <div className="err">{error}</div>}
          <label className="field">Email
            <input className="input" type="email" placeholder="you@restaurant.lk" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <div className="field">
            <label htmlFor="login-password">Password</label>
            <div className="pw">
              <input
                id="login-password"
                className="input"
                type={show ? "text" : "password"}
                placeholder="Enter your password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="eye"
                onClick={(e) => {
                  e.preventDefault();
                  setShow((s) => !s);
                }}
                aria-label={show ? "Hide password" : "Show password"}
                aria-pressed={show}
                title={show ? "Hide password" : "Show password"}
              >
                {show ? (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.9 17.9A10.9 10.9 0 0 1 12 20C5 20 1 12 1 12a18.6 18.6 0 0 1 5.1-5.9M9.9 4.2A10.7 10.7 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.2 3.2M1 1l22 22" /><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2" /></svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" /><circle cx="12" cy="12" r="3" /></svg>
                )}
              </button>
            </div>
          </div>
          <div className="forgot"><a href="/forgot-password">Forgot password?</a></div>
          <button className="btn lg" style={{ width: "100%" }} disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
          <div className="muted" style={{ textAlign: "center" }}><a href="/">← Back to home</a></div>
        </form>
      </div>
    </div>
  );
}
