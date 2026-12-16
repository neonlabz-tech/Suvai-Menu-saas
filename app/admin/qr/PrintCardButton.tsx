"use client";

export default function PrintCardButton() {
  function printOne(e: React.MouseEvent<HTMLButtonElement>) {
    const card = e.currentTarget.closest(".qr-card");
    if (!card) {
      window.print();
      return;
    }
    document.body.classList.add("qr-printing-single");
    card.classList.add("qr-print-target");
    const cleanup = () => {
      document.body.classList.remove("qr-printing-single");
      card.classList.remove("qr-print-target");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
    setTimeout(cleanup, 1000);
  }

  return (
    <button type="button" className="qr-btn qr-btn-print" onClick={printOne}>
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M6 9V2h12v7" />
        <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
        <rect x="6" y="14" width="12" height="8" />
      </svg>
      Print QR
    </button>
  );
}
