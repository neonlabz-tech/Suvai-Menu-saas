import type { ReactNode } from "react";

/** Skeleton placeholders shown while pages and data load. */
export const Sk = ({ c = "" }: { c?: string }) => <span className={`sk ${c}`} />;

function repeat(count: number, render: (index: number) => ReactNode) {
  return Array.from({ length: count }, (_, i) => render(i));
}

function LoadingShell({ children, label = "Loading" }: { children: ReactNode; label?: string }) {
  return (
    <main className="container stack" aria-busy="true" aria-label={label}>
      {children}
    </main>
  );
}

export function SkelHeader() {
  return (
    <div className="row spread" style={{ marginBottom: 6 }}>
      <div style={{ flex: 1 }}>
        <Sk c="title" />
        <div style={{ height: 10 }} />
        <Sk c="line md" />
      </div>
      <Sk c="btn-sk" />
    </div>
  );
}

export function SkelList({ rows = 4, cards = 2 }: { rows?: number; cards?: number }) {
  return (
    <div className="sk-wrap" aria-busy="true" aria-label="Loading">
      {repeat(cards, (c) => (
        <div className="sk-card" key={c}>
          <div className="row spread" style={{ marginBottom: 14 }}>
            <Sk c="line sm" />
            <Sk c="btn-sk" />
          </div>
          {repeat(rows, (i) => (
            <div className="row" key={i} style={{ flexWrap: "nowrap", padding: "10px 0", borderTop: "1px solid var(--line)" }}>
              <Sk c="thumb" />
              <div style={{ flex: 1 }}>
                <Sk c="line md" />
                <div style={{ height: 8 }} />
                <Sk c="line sm" />
              </div>
              <Sk c="pill" />
              <Sk c="btn-sk" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkelStats() {
  return (
    <div className="sk-grid4">
      {repeat(4, (i) => (
        <div className="sk-card" key={i}>
          <Sk c="line sm" />
          <div style={{ height: 12 }} />
          <Sk c="title" />
        </div>
      ))}
    </div>
  );
}

export function SkelQr() {
  return (
    <div className="sk-grid">
      {repeat(8, (i) => (
        <div className="sk-card" key={i}>
          <Sk c="line md" />
          <div style={{ height: 12 }} />
          <Sk c="sq" />
          <div style={{ height: 12 }} />
          <Sk c="line lg" />
        </div>
      ))}
    </div>
  );
}

export function SkelCardGrid({ label = "Loading" }: { label?: string }) {
  return (
    <div className="mn-cat-grid" aria-busy="true" aria-label={label}>
      {repeat(4, (i) => (
        <div className="mn-cat-card" key={i}>
          <Sk c="sq" />
          <div style={{ display: "grid", placeItems: "center", gap: 8, paddingTop: 14 }}>
            <Sk c="line md" />
            <Sk c="line sm" />
            <Sk c="btn-sk" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkelOrders() {
  return (
    <div className="ord-list">
      {repeat(3, (i) => (
        <div className="sk-card sk-wrap" key={i}>
          <div className="row spread">
            <Sk c="line sm" />
            <Sk c="pill" />
          </div>
          <Sk c="line lg" />
          <Sk c="line md" />
          <div className="row">
            <Sk c="btn-sk" />
            <Sk c="btn-sk" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkelForm() {
  return (
    <div className="sk-wrap" style={{ maxWidth: 720 }}>
      <Sk c="title" />
      {repeat(3, (i) => (
        <div className="sk-card sk-wrap" key={i}>
          <Sk c="line sm" />
          <Sk c="line lg" />
          <div className="grid2">
            <Sk c="line lg" />
            <Sk c="line lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkelTable({ rows = 5 }: { rows?: number }) {
  return (
    <div>
      {repeat(rows, (i) => (
        <div className="row" key={i} style={{ flexWrap: "nowrap", padding: "14px 0", borderTop: i ? "1px solid var(--line)" : 0 }}>
          <div style={{ flex: 2 }}>
            <Sk c="line md" />
            <div style={{ height: 8 }} />
            <Sk c="line sm" />
          </div>
          <div style={{ flex: 1 }}>
            <Sk c="line lg" />
          </div>
          <Sk c="pill" />
          <Sk c="btn-sk" />
        </div>
      ))}
    </div>
  );
}

/** Customer menu skeleton (uses the page's own colour once known, default violet). */
export function SkelMenu({ narrow = false }: { narrow?: boolean }) {
  void narrow;
  return (
    <div className="m-wrap rf rf-sk" aria-busy="true" aria-label="Loading menu">
      <header className="rf-top">
        <div className="rf-top-in">
          <div className="rf-id">
            <span className="sk" style={{ width: 52, height: 52, borderRadius: 14, flex: "none" }} />
            <div style={{ flex: 1, maxWidth: 220 }}>
              <Sk c="line lg" />
              <div style={{ height: 8 }} />
              <Sk c="line sm" />
            </div>
          </div>
          <span className="sk" style={{ width: 90, height: 40, borderRadius: 14 }} />
        </div>
      </header>
      <div className="rf-body">
        <span className="sk" style={{ display: "block", height: 130, borderRadius: 22 }} />
        <div className="rf-grid">
          <div>
            <span className="sk" style={{ display: "block", height: 52, borderRadius: 18 }} />
            <div className="row" style={{ padding: "16px 0 8px", flexWrap: "nowrap", overflow: "hidden" }}>
              {[76, 76, 90, 80, 84].map((w, i) => (
                <span key={i} className="sk" style={{ width: w, height: 66, borderRadius: 18, flex: "none" }} />
              ))}
            </div>
            <div style={{ padding: "12px 0" }}>
              <span className="sk" style={{ display: "block", width: 160, height: 22, borderRadius: 8 }} />
            </div>
            <div className="rf-items">
              {repeat(6, (i) => (
                <div className="rf-card" key={i} style={{ animation: "none" }}>
                  <span className="sk rf-card-img" />
                  <div className="rf-card-body">
                    <Sk c="line md" />
                    <div style={{ height: 6 }} />
                    <Sk c="line lg" />
                    <div style={{ height: 14 }} />
                    <div className="row spread">
                      <Sk c="line sm" />
                      <Sk c="pill" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export type LoadingVariant = "list" | "table" | "orders" | "qr" | "form" | "menu" | "cards";

/** Reusable page-level loading skeleton used across route loading.tsx files. */
export function PageLoading({
  variant = "list",
  rows,
  cards,
  label = "Loading",
}: {
  variant?: LoadingVariant;
  rows?: number;
  cards?: number;
  label?: string;
}) {
  if (variant === "menu") return <SkelMenu />;
  if (variant === "form") {
    return (
      <main className="container" aria-busy="true" aria-label={label}>
        <SkelForm />
      </main>
    );
  }

  const body: Record<Exclude<LoadingVariant, "menu" | "form">, ReactNode> = {
    list: <SkelList rows={rows} cards={cards} />,
    table: (
      <>
        <SkelStats />
        <div className="card">
          <SkelTable rows={rows} />
        </div>
      </>
    ),
    orders: <SkelOrders />,
    qr: <SkelQr />,
    cards: <SkelCardGrid label={label} />,
  };

  return (
    <LoadingShell label={label}>
      <SkelHeader />
      {body[variant]}
    </LoadingShell>
  );
}
