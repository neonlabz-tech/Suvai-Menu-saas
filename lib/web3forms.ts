const PLACEHOLDER_KEYS = new Set(["", "your_web3forms_access_key", "YOUR_WEB3FORMS_ACCESS_KEY"]);

export type Web3FormResult = { ok: true } | { ok: false; error: string };

/** Submits a marketing form payload through Web3Forms and returns a normalized status result. */
export async function submitWeb3Form(payload: Record<string, unknown>): Promise<Web3FormResult> {
  const accessKey = (process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY || "").trim();
  if (PLACEHOLDER_KEYS.has(accessKey)) {
    return {
      ok: false,
      error:
        "Web3Forms access key is not configured yet. Please add NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY for support@suvaimenu.com, or email us directly at support@suvaimenu.com",
    };
  }

  try {
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        access_key: accessKey,
        botcheck: false,
        ...payload,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      return {
        ok: false,
        error: data.message || "Could not send your request. Please try again or email support@suvaimenu.com",
      };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Network error while sending. Please check your connection or email support@suvaimenu.com",
    };
  }
}
