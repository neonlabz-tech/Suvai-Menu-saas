"use client";
import { useEffect, useState } from "react";

export default function ResetPassword() {
  const [token, setToken] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { setToken(new URLSearchParams(window.location.search).get("token") || ""); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (pw.length < 8) return setError("Password must be at least 8 characters");
    if (pw !== pw2) return setError("Passwords do not match");
    setBusy(true);
    const res = await fetch("/api/auth/reset", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, password: pw }) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(d.error || "Something went wrong");
    setDone(true);
  }

  return (
    <main className="auth-solo">
      <div className="card stack">
        <a href="/"><img src="/suvai-logo-dark.png" alt="Suvai Menu" style={{ height: 44 }} /></a>
        {done ? (
          <>
            <h1>Password changed</h1>
            <p className="muted">You can now sign in with your new password.</p>
            <a className="btn lg" href="/login" style={{ display: "flex", justifyContent: "center" }}>Sign in</a>
          </>
        ) : (
          <form className="stack" onSubmit={submit}>
            <h1>Choose a new password</h1>
            {error && <div className="err">{error}</div>}
            <label className="field">New password
              <input className="input" type={show ? "text" : "password"} placeholder="At least 8 characters" autoComplete="new-password" minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} required autoFocus />
            </label>
            <label className="field">Confirm password
              <input className="input" type={show ? "text" : "password"} placeholder="Re-enter new password" autoComplete="new-password" minLength={8} value={pw2} onChange={(e) => setPw2(e.target.value)} required />
            </label>
            <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password</label>
            <button className="btn lg" style={{ width: "100%" }} disabled={busy || !token}>{busy ? "Saving..." : "Change password"}</button>
            {!token && <div className="muted">This link is not valid. <a href="/forgot-password">Ask for a new one</a>.</div>}
          </form>
        )}
      </div>
    </main>
  );
}
