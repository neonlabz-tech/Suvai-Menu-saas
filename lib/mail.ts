/** Sends email through Resend's HTTP API. Needs RESEND_API_KEY and EMAIL_FROM in .env. */
export async function sendMail(to: string, subject: string, html: string, text: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || process.env.MAIL_FROM || "Suvai Menu <onboarding@resend.dev>";
  if (!key) {
    // Local development without a key: show the email in the server console so the link can be tested.
    console.log(`\n[mail:dev] To: ${to}\nSubject: ${subject}\n${text}\n`);
    return true;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, html, text }),
    });
    if (!res.ok) console.error("[mail] Resend error", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (e) {
    console.error("[mail] failed", e);
    return false;
  }
}
