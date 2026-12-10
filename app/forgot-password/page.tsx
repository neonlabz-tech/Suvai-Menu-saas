"use client";
import { useState } from "react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const res = await fetch("/api/auth/forgot", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(d.error || "Something went wrong");
    setSent(true);
  }

  return (
    <main className="auth-solo">
      <div className="card stack">
        <a href="/"><img src="/suvai-logo-dark.png" alt="Suvai Menu" style={{ height: 44 }} /></a>
        {sent ? (
          <>
            <h1>Check your email</h1>
            <p className="muted">If <b>{email}</b> has an account, we sent a link to choose a new password. It works for 1 hour. Check your spam folder too.</p>
            <a className="btn lg" href="/login" style={{ display: "flex", justifyContent: "center" }}>Back to sign in</a>
          </>
        ) : (
          <form className="stack" onSubmit={submit}>
            <h1>Forgot password?</h1>
            <p className="muted">Enter the email you sign in with. We will email you a link to set a new password.</p>
            {error && <div className="err">{error}</div>}
            <label className="field">Email
              <input className="input" type="email" placeholder="you@restaurant.lk" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            </label>
            <button className="btn lg" style={{ width: "100%" }} disabled={busy}>{busy ? "Sending..." : "Send reset link"}</button>
            <div className="muted" style={{ textAlign: "center" }}><a href="/login">← Back to sign in</a></div>
          </form>
        )}
      </div>
    </main>
  );
}
