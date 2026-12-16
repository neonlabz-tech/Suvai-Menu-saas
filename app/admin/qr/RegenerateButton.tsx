"use client";

export default function RegenerateButton({ id }: { id: string }) {
  return (
    <button
      type="button"
      className="qr-btn qr-btn-new"
      onClick={async () => {
        if (!confirm("Make a new secret code for this table? The old printed QR will stop working and you must print the new one.")) return;
        const res = await fetch(`/api/admin/tables/${id}/regenerate`, { method: "POST" });
        if (res.ok) window.location.reload();
        else alert("Could not regenerate");
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M21 12a9 9 0 1 1-2.64-6.36" />
        <path d="M21 3v6h-6" />
      </svg>
      New code
    </button>
  );
}
