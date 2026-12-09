"use client";

export default function RegenerateButton({ id }: { id: string }) {
  return (
    <button
      className="btn small ghost"
      onClick={async () => {
        if (!confirm("Make a new secret code for this table? The old printed QR will stop working and you must print the new one.")) return;
        const res = await fetch(`/api/admin/tables/${id}/regenerate`, { method: "POST" });
        if (res.ok) window.location.reload(); else alert("Could not regenerate");
      }}
    >
      New code
    </button>
  );
}
