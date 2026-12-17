"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { SkelStats, SkelTable } from "@/components/Skeleton";
import { pick, rs } from "@/lib/i18n";

type StatBucket = { total: number; count: number };
type DailyRow = { date: string; total: number; count: number };
type ItemSaleRow = { id: string; name: Record<string, string>; qty: number; revenue: number };
type FinanceResponse = {
  today: string;
  summary: {
    today: StatBucket;
    last7Days: StatBucket;
    thisMonth: StatBucket;
    allTime: StatBucket;
  };
  filtered: { total: number; count: number; avgOrder: number };
  daily: DailyRow[];
  items: ItemSaleRow[];
};

type RangeKey = "all" | "today" | "7d" | "month" | "custom";
type FilterState = { range: RangeKey; from: string; to: string };

const DEFAULT_FILTER: FilterState = { range: "all", from: "", to: "" };

function nextRangeFilter(prev: FilterState, next: RangeKey): FilterState {
  return next === "custom" ? { ...prev, range: "custom" } : { range: next, from: "", to: "" };
}

async function fetchFinance(filter: FilterState): Promise<FinanceResponse> {
  const qs = new URLSearchParams({ range: filter.range });
  if (filter.range === "custom") {
    if (filter.from) qs.set("from", filter.from);
    if (filter.to) qs.set("to", filter.to);
  }
  const res = await fetch(`/api/admin/income?${qs.toString()}`, { cache: "no-store" });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d.error || "Could not load finance data");
  }
  return res.json();
}

function CustomDateInputs({
  from,
  to,
  maxDate,
  onCustomChange,
  onClear,
}: {
  from: string;
  to: string;
  maxDate?: string;
  onCustomChange: (nextFrom: string, nextTo: string) => void;
  onClear: () => void;
}) {
  return (
    <>
      <label className="row" style={{ gap: 6, fontSize: ".85rem" }}>
        <span className="muted">From</span>
        <input
          className="input inc-date"
          type="date"
          value={from}
          max={to || maxDate}
          onChange={(e) => onCustomChange(e.target.value, to)}
        />
      </label>
      <label className="row" style={{ gap: 6, fontSize: ".85rem" }}>
        <span className="muted">To</span>
        <input
          className="input inc-date"
          type="date"
          value={to}
          min={from || undefined}
          max={maxDate}
          onChange={(e) => onCustomChange(from, e.target.value)}
        />
      </label>
      <button type="button" className="btn small ghost" onClick={onClear}>
        Clear
      </button>
    </>
  );
}

const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: "all", label: "All time" },
  { key: "today", label: "Today" },
  { key: "7d", label: "Last 7 days" },
  { key: "month", label: "This month" },
  { key: "custom", label: "Custom range" },
];

function RangeFilterControls({
  filter,
  maxDate,
  ariaLabel,
  compact = false,
  onChange,
  onClear,
}: {
  filter: FilterState;
  maxDate?: string;
  ariaLabel: string;
  compact?: boolean;
  onChange: (next: FilterState) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!compact) {
    return (
      <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
        <select
          className="input mn-select"
          aria-label={ariaLabel}
          value={filter.range}
          onChange={(e) => onChange(nextRangeFilter(filter, e.target.value as RangeKey))}
        >
          {RANGE_OPTIONS.map((opt) => (
            <option key={opt.key} value={opt.key}>
              {opt.label}
            </option>
          ))}
        </select>
        {filter.range === "custom" && (
          <CustomDateInputs
            from={filter.from}
            to={filter.to}
            maxDate={maxDate}
            onCustomChange={(nextFrom, nextTo) =>
              onChange({ range: "custom", from: nextFrom, to: nextTo })
            }
            onClear={onClear}
          />
        )}
      </div>
    );
  }

  const activeLabel = RANGE_OPTIONS.find((o) => o.key === filter.range)?.label || "All time";

  return (
    <div className="fin-filter-right">
      <div className="rf-lang-wrap" ref={wrapRef}>
        <button
          type="button"
          className={`fin-filter-btn${open ? " open" : ""}`}
          aria-label={ariaLabel}
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <span>{activeLabel}</span>
          <svg className="rf-lang-chev" viewBox="0 0 24 24" aria-hidden>
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        {open && (
          <div className="rf-lang-menu fin-filter-menu" role="listbox" aria-label={ariaLabel}>
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="option"
                aria-selected={opt.key === filter.range}
                className={`rf-lang-opt${opt.key === filter.range ? " on" : ""}`}
                onClick={() => {
                  onChange(nextRangeFilter(filter, opt.key));
                  setOpen(false);
                }}
              >
                <span>{opt.label}</span>
                {opt.key === filter.range && (
                  <svg viewBox="0 0 24 24" aria-hidden>
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
      {filter.range === "custom" && (
        <div className="fin-filter-dates">
          <CustomDateInputs
            from={filter.from}
            to={filter.to}
            maxDate={maxDate}
            onCustomChange={(nextFrom, nextTo) =>
              onChange({ range: "custom", from: nextFrom, to: nextTo })
            }
            onClear={onClear}
          />
        </div>
      )}
    </div>
  );
}

const fmtDay = (ymd: string) =>
  new Date(`${ymd}T00:00:00+05:30`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Colombo",
  });

const fmtShortDay = (ymd: string) =>
  new Date(`${ymd}T00:00:00+05:30`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    timeZone: "Asia/Colombo",
  });

function yAxisScale(rawMax: number): { yMax: number; ticks: number[] } {
  if (rawMax <= 0) return { yMax: 1500, ticks: [0, 500, 1000, 1500] };
  const target = rawMax / 4;
  const pow = Math.pow(10, Math.floor(Math.log10(target)));
  const norm = target / pow;
  const mult = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  const step = mult * pow;
  const count = Math.max(2, Math.ceil(rawMax / step));
  const yMax = step * count;
  const ticks = Array.from({ length: count + 1 }, (_, i) => i * step);
  return { yMax, ticks };
}

function fmtAxis(n: number): string {
  if (n >= 1_000_000) return `Rs. ${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  return `Rs. ${Number(n).toLocaleString("en-LK", { maximumFractionDigits: 0 })}`;
}

/** Monotone cubic spline path so curves stay smooth without overshooting below Rs.0. */
function smoothLinePath(pts: { cx: number; y: number }[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M${pts[0].cx.toFixed(1)},${pts[0].y.toFixed(1)}`;
  if (pts.length === 2) {
    return `M${pts[0].cx.toFixed(1)},${pts[0].y.toFixed(1)} L${pts[1].cx.toFixed(1)},${pts[1].y.toFixed(1)}`;
  }

  const n = pts.length;
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const h = pts[i + 1].cx - pts[i].cx || 1;
    dx.push(h);
    slope.push((pts[i + 1].y - pts[i].y) / h);
  }

  const m: number[] = new Array(n).fill(0);
  m[0] = slope[0];
  m[n - 1] = slope[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (slope[i - 1] * slope[i] <= 0) {
      m[i] = 0;
    } else {
      const w1 = 2 * dx[i] + dx[i - 1];
      const w2 = dx[i] + 2 * dx[i - 1];
      m[i] = (w1 + w2) / (w1 / slope[i - 1] + w2 / slope[i]);
    }
  }

  const parts = [`M${pts[0].cx.toFixed(1)},${pts[0].y.toFixed(1)}`];
  for (let i = 0; i < n - 1; i++) {
    const h3 = dx[i] / 3;
    const cp1x = pts[i].cx + h3;
    const cp1y = pts[i].y + m[i] * h3;
    const cp2x = pts[i + 1].cx - h3;
    const cp2y = pts[i + 1].y - m[i + 1] * h3;
    parts.push(
      `C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${pts[i + 1].cx.toFixed(1)},${pts[i + 1].y.toFixed(1)}`
    );
  }
  return parts.join(" ");
}

function RevenueGraph({ daily }: { daily: DailyRow[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const points = [...daily].sort((a, b) => a.date.localeCompare(b.date));

  if (points.length === 0) {
    return (
      <div className="inc-graph-empty">
        No paid revenue data for this period yet.
      </div>
    );
  }

  const rawMax = points.reduce((m, p) => (p.total > m ? p.total : m), 0);
  const { yMax, ticks } = yAxisScale(rawMax);
  const maxLabelLen = Math.max(...ticks.map((t) => fmtAxis(t).length));

  const W = 540;
  const H = 260;
  const padL = Math.max(58, Math.ceil(maxLabelLen * 6.5 + 14));
  const padR = 20;
  const padT = 22;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const baseLineY = padT + plotH;

  const stepX = points.length > 1 ? plotW / (points.length - 1) : 0;
  const labelStep = points.length <= 7 ? 1 : Math.max(1, Math.ceil(points.length / 6));

  const coords = points.map((p, idx) => {
    const cx = points.length === 1 ? padL + plotW / 2 : padL + stepX * idx;
    const y = baseLineY - (p.total / yMax) * plotH;
    return { ...p, cx, y };
  });

  const linePath = smoothLinePath(coords);
  const areaPath =
    coords.length >= 2
      ? `${linePath} L${coords[coords.length - 1].cx.toFixed(1)},${baseLineY.toFixed(1)} L${coords[0].cx.toFixed(1)},${baseLineY.toFixed(1)} Z`
      : "";
  const active = hoverIdx !== null ? coords[hoverIdx] : null;

  return (
    <div className="inc-graph-wrap" onMouseLeave={() => setHoverIdx(null)}>
      {active && (
        <div
          className="inc-tooltip"
          style={{
            left: `${Math.min(86, Math.max(14, (active.cx / W) * 100))}%`,
            top: `${Math.max(4, ((active.y - 14) / H) * 100)}%`,
          }}
        >
          <div className="inc-tooltip-date">{fmtDay(active.date)}</div>
          <div className="inc-tooltip-val">{rs(active.total)}</div>
          <div className="inc-tooltip-sub">
            {active.count} {active.count === 1 ? "order" : "orders"}
          </div>
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} className="inc-svg" role="img" aria-label="Finance line chart">
        <defs>
          <linearGradient id="finAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0e9f6e" stopOpacity="0.22" />
            <stop offset="85%" stopColor="#2fd6a0" stopOpacity="0.03" />
            <stop offset="100%" stopColor="#2fd6a0" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((val, i) => {
          const y = baseLineY - (val / yMax) * plotH;
          return (
            <g key={i}>
              <line
                x1={padL}
                x2={W - padR}
                y1={y}
                y2={y}
                stroke={i === 0 ? "#d2e0d9" : "#ebf2ee"}
                strokeDasharray={i === 0 ? undefined : "3 4"}
              />
              <text x={padL - 10} y={y + 4} textAnchor="end" className="inc-axis-txt">
                {fmtAxis(val)}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#finAreaGrad)" pointerEvents="none" />}

        {coords.length >= 2 && (
          <path
            d={linePath}
            fill="none"
            stroke="#0e9f6e"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            pointerEvents="none"
          />
        )}

        {active && (
          <line
            x1={active.cx}
            x2={active.cx}
            y1={padT}
            y2={baseLineY}
            stroke="#143f2d"
            strokeOpacity="0.2"
            strokeDasharray="3 3"
            pointerEvents="none"
          />
        )}

        {coords.map((c, idx) => {
          const isActive = hoverIdx === idx;
          const showLabel = idx % labelStep === 0 || idx === coords.length - 1;
          const prevX = idx === 0 ? padL : (coords[idx - 1].cx + c.cx) / 2;
          const nextX = idx === coords.length - 1 ? W - padR : (c.cx + coords[idx + 1].cx) / 2;
          return (
            <g
              key={c.date}
              className="inc-bar-group"
              onMouseEnter={() => setHoverIdx(idx)}
              onFocus={() => setHoverIdx(idx)}
              tabIndex={0}
              aria-label={`${fmtDay(c.date)}: ${rs(c.total)} (${c.count} orders)`}
            >
              <rect
                x={prevX}
                y={padT}
                width={Math.max(12, nextX - prevX)}
                height={plotH}
                fill="transparent"
              />
              {isActive && <circle cx={c.cx} cy={c.y} r={10} fill="#0e9f6e" fillOpacity="0.16" pointerEvents="none" />}
              <circle
                cx={c.cx}
                cy={c.y}
                r={isActive || coords.length === 1 ? 5 : 3.2}
                fill={isActive || coords.length === 1 ? "#0d2a1e" : "#0e9f6e"}
                stroke="#fff"
                strokeWidth="2"
                pointerEvents="none"
              />
              {showLabel && (
                <>
                  <line x1={c.cx} x2={c.cx} y1={baseLineY} y2={baseLineY + 5} stroke="#c7d6cf" pointerEvents="none" />
                  <text x={c.cx} y={H - 10} textAnchor="middle" className="inc-axis-txt">
                    {fmtShortDay(c.date)}
                  </text>
                </>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const PIE_COLORS = [
  "#0e9f6e",
  "#143f2d",
  "#2fd6a0",
  "#2f6db5",
  "#6b5bd6",
  "#0b8a78",
  "#65a30d",
  "#d97706",
  "#94a3b8",
];

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function donutArc(cx: number, cy: number, rOut: number, rIn: number, startDeg: number, endDeg: number) {
  const sOut = polar(cx, cy, rOut, endDeg);
  const eOut = polar(cx, cy, rOut, startDeg);
  const sIn = polar(cx, cy, rIn, endDeg);
  const eIn = polar(cx, cy, rIn, startDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return [
    `M ${sOut.x.toFixed(2)} ${sOut.y.toFixed(2)}`,
    `A ${rOut} ${rOut} 0 ${large} 0 ${eOut.x.toFixed(2)} ${eOut.y.toFixed(2)}`,
    `L ${eIn.x.toFixed(2)} ${eIn.y.toFixed(2)}`,
    `A ${rIn} ${rIn} 0 ${large} 1 ${sIn.x.toFixed(2)} ${sIn.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function ItemSalesGraph({
  items,
  filterSlot,
  loading,
}: {
  items: ItemSaleRow[];
  filterSlot?: React.ReactNode;
  loading?: boolean;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const ranked = [...items].sort((a, b) => b.revenue - a.revenue || b.qty - a.qty);
  const maxQty = items.reduce((m, it) => Math.max(m, it.qty), 0);
  const topSoldItems = maxQty > 0 ? items.filter((it) => it.qty === maxQty) : [];
  const topSoldLabel = topSoldItems
    .map((it) => pick(it.name, "en") || pick(it.name, "ta") || pick(it.name, "si") || "Item")
    .join(", ");

  const maxSlices = 8;
  const visible = ranked.slice(0, maxSlices);
  const rest = ranked.slice(maxSlices);

  const slices = visible.map((it, idx) => ({
    key: it.id,
    label: pick(it.name, "en") || pick(it.name, "ta") || pick(it.name, "si") || "Item",
    qty: it.qty,
    revenue: it.revenue,
    isMostSold: maxQty > 0 && it.qty === maxQty,
    color: PIE_COLORS[idx % (PIE_COLORS.length - 1)],
  }));

  if (rest.length > 0) {
    slices.push({
      key: "__other__",
      label: `Other (${rest.length})`,
      qty: rest.reduce((s, it) => s + it.qty, 0),
      revenue: rest.reduce((s, it) => s + it.revenue, 0),
      isMostSold: false,
      color: PIE_COLORS[PIE_COLORS.length - 1],
    });
  }

  const totalRev = items.reduce((s, it) => s + it.revenue, 0);

  let cursor = 0;
  const arcs = slices.map((s) => {
    const share = totalRev > 0 ? s.revenue / totalRev : 0;
    const sweep = share * 360;
    const start = cursor;
    const end = cursor + sweep;
    cursor = end;
    return { ...s, share, pct: Math.round(share * 100), start, end };
  });

  const active = hoverIdx !== null ? arcs[hoverIdx] : null;
  const cx = 120;
  const cy = 120;
  const rOut = 98;
  const rIn = 58;

  return (
    <div className="card stack fin-card">
      <div className="fin-card-head">
        <div className="fin-card-title">
          <span className="fin-card-ic" aria-hidden>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
              <path d="M22 12A10 10 0 0 0 12 2v10z" />
            </svg>
          </span>
          <div>
            <h2>Sales by item</h2>
            <p className="muted">Revenue share across menu items</p>
          </div>
        </div>
        {items.length > 0 && (
          <span className="fin-chip">
            {items.length} {items.length === 1 ? "item" : "items"}
          </span>
        )}
      </div>

      {filterSlot}

      {loading ? (
        <SkelTable rows={3} />
      ) : arcs.length === 0 || totalRev <= 0 ? (
        <div className="inc-graph-empty">No item sales data for this period yet.</div>
      ) : (
        <div className="fin-pie-wrap" onMouseLeave={() => setHoverIdx(null)}>
          <div className="fin-pie-box">
            <svg viewBox="0 0 240 240" className="fin-pie-svg" role="img" aria-label="Sales by item pie chart">
              {arcs.length === 1 ? (
                <circle
                  cx={cx}
                  cy={cy}
                  r={(rOut + rIn) / 2}
                  fill="none"
                  stroke={arcs[0].color}
                  strokeWidth={rOut - rIn}
                  className="fin-pie-slice"
                  onMouseEnter={() => setHoverIdx(0)}
                />
              ) : (
                arcs.map((a, idx) => (
                  <path
                    key={a.key}
                    d={donutArc(cx, cy, rOut, rIn, a.start, a.end)}
                    fill={a.color}
                    stroke="#fff"
                    strokeWidth="2.5"
                    className={`fin-pie-slice${hoverIdx === idx ? " on" : hoverIdx !== null ? " dim" : ""}`}
                    style={{ transformOrigin: `${cx}px ${cy}px` }}
                    onMouseEnter={() => setHoverIdx(idx)}
                    onFocus={() => setHoverIdx(idx)}
                    tabIndex={0}
                    aria-label={`${a.label}: ${rs(a.revenue)} (${a.pct}%)`}
                  />
                ))
              )}
            </svg>
            <div className="fin-pie-center">
              <small>{active ? active.label : "Total sales"}</small>
              <b>{active ? rs(active.revenue) : rs(totalRev)}</b>
              <span>{active ? `${active.pct}% · ${active.qty} sold` : `${items.length} items`}</span>
            </div>
          </div>

          <div className="fin-pie-legend">
            {arcs.map((a, idx) => (
              <div
                key={a.key}
                className={`fin-pie-row${hoverIdx === idx ? " on" : hoverIdx !== null ? " dim" : ""}`}
                onMouseEnter={() => setHoverIdx(idx)}
              >
                <span className="fin-pie-dot" style={{ background: a.color }} />
                <div className="fin-pie-info">
                  <span className="fin-pie-name-row">
                    <span className="fin-pie-name">{a.label}</span>
                    {a.isMostSold && <span className="fin-most-pill">Most sold</span>}
                  </span>
                  <span className="fin-pie-sub">
                    {a.qty} sold · {a.pct}%
                  </span>
                </div>
                <b className="fin-pie-amt">{rs(a.revenue)}</b>
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && totalRev > 0 && topSoldItems.length > 0 && (
        <div className="fin-most-sold">
          <span className="fin-most-pill">Most sold</span>
          <b className="fin-most-name">{topSoldLabel}</b>
          <span className="fin-most-qty">{maxQty} sold</span>
        </div>
      )}
    </div>
  );
}

export default function FinancePage() {
  const [filter, setFilter] = useState<FilterState>(DEFAULT_FILTER);
  const [data, setData] = useState<FinanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const reqRef = useRef(0);

  const [itemFilter, setItemFilter] = useState<FilterState>(DEFAULT_FILTER);
  const [itemOverride, setItemOverride] = useState<ItemSaleRow[] | null>(null);
  const [itemLoading, setItemLoading] = useState(false);
  const itemReqRef = useRef(0);

  const [dailyFilter, setDailyFilter] = useState<FilterState>(DEFAULT_FILTER);
  const [dailyOverride, setDailyOverride] = useState<DailyRow[] | null>(null);
  const [dailyLoading, setDailyLoading] = useState(false);
  const dailyReqRef = useRef(0);

  const load = useCallback(async (activeFilter: FilterState) => {
    const reqId = ++reqRef.current;
    setLoading(true);
    setErr("");
    try {
      const res = await fetchFinance(activeFilter);
      if (reqRef.current === reqId) setData(res);
    } catch (e: any) {
      if (reqRef.current === reqId) setErr(e.message || "Could not load finance data");
    }
    if (reqRef.current === reqId) setLoading(false);
  }, []);

  useEffect(() => {
    load(filter);
  }, [filter, load]);

  const applyMainFilter = (next: FilterState) => {
    setFilter(next);
    setItemFilter(next);
    setDailyFilter(next);
    setItemOverride(null);
    setDailyOverride(null);
    itemReqRef.current += 1;
    dailyReqRef.current += 1;
    setItemLoading(false);
    setDailyLoading(false);
  };

  const applyItemFilter = async (next: FilterState) => {
    setItemFilter(next);
    const reqId = ++itemReqRef.current;
    setItemLoading(true);
    try {
      const res = await fetchFinance(next);
      if (itemReqRef.current === reqId) setItemOverride(res.items);
    } catch (e: any) {
      if (itemReqRef.current === reqId) setErr(e.message || "Could not load item sales");
    }
    if (itemReqRef.current === reqId) setItemLoading(false);
  };

  const applyDailyFilter = async (next: FilterState) => {
    setDailyFilter(next);
    const reqId = ++dailyReqRef.current;
    setDailyLoading(true);
    try {
      const res = await fetchFinance(next);
      if (dailyReqRef.current === reqId) setDailyOverride(res.daily);
    } catch (e: any) {
      if (dailyReqRef.current === reqId) setErr(e.message || "Could not load revenue graph");
    }
    if (dailyReqRef.current === reqId) setDailyLoading(false);
  };

  const maxDate = data?.today || undefined;
  const shownItems = itemOverride ?? data?.items ?? [];
  const shownDaily = dailyOverride ?? data?.daily ?? [];

  return (
    <main className="container stack">
      <div>
        <h1>Finance</h1>
        <div className="muted">Revenue and item sales from paid, successful orders.</div>
      </div>

      {err && <div className="err">{err}</div>}

      {!data && loading ? (
        <SkelStats />
      ) : (
        data && (
          <div className="grid3 stats4">
            {(
              [
                ["Today", data.summary.today],
                ["Last 7 days", data.summary.last7Days],
                ["This month", data.summary.thisMonth],
                ["All time", data.summary.allTime],
              ] as const
            ).map(([label, bucket]) => (
              <div className="card stat inc-stat" key={label}>
                <div className="muted">{label}</div>
                <div className="num">{rs(bucket.total)}</div>
                <div className="muted" style={{ fontSize: ".8rem", marginTop: 4 }}>
                  {bucket.count} {bucket.count === 1 ? "order" : "orders"}
                </div>
              </div>
            ))}
          </div>
        )
      )}

      <div className="card fin-toolbar">
        <div className="fin-kpis">
          {data ? (
            <>
              <div className="fin-kpi">
                <span>Period total</span>
                <b className="accent">{rs(data.filtered.total)}</b>
              </div>
              <span className="fin-kpi-sep" aria-hidden />
              <div className="fin-kpi">
                <span>Orders</span>
                <b>{data.filtered.count}</b>
              </div>
              <span className="fin-kpi-sep" aria-hidden />
              <div className="fin-kpi">
                <span>Avg order</span>
                <b>{rs(data.filtered.avgOrder)}</b>
              </div>
            </>
          ) : (
            <span className="muted">Analytics</span>
          )}
        </div>
        <RangeFilterControls
          filter={filter}
          maxDate={maxDate}
          ariaLabel="Filter charts period"
          onChange={applyMainFilter}
          onClear={() => applyMainFilter(DEFAULT_FILTER)}
        />
      </div>

      <div className="fin-graphs">
        {data ? (
          <ItemSalesGraph
            items={shownItems}
            loading={itemLoading}
            filterSlot={
              <div className="fin-card-filter">
                <RangeFilterControls
                  filter={itemFilter}
                  maxDate={maxDate}
                  ariaLabel="Filter sales by item period"
                  compact
                  onChange={applyItemFilter}
                  onClear={() => applyItemFilter(DEFAULT_FILTER)}
                />
              </div>
            }
          />
        ) : (
          <div className="card">
            <SkelTable rows={4} />
          </div>
        )}

        <div className="card stack fin-card">
          <div className="fin-card-head">
            <div className="fin-card-title">
              <span className="fin-card-ic" aria-hidden>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 3v18h18" />
                  <path d="m7 14 4-4 4 3 5-6" />
                </svg>
              </span>
              <div>
                <h2>Finance graph</h2>
                <p className="muted">Daily paid revenue trend</p>
              </div>
            </div>
            {data && shownDaily.length > 0 && (
              <span className="fin-chip">
                {shownDaily.length} {shownDaily.length === 1 ? "day" : "days"}
              </span>
            )}
          </div>

          <div className="fin-card-filter">
            <RangeFilterControls
              filter={dailyFilter}
              maxDate={maxDate}
              ariaLabel="Filter finance graph period"
              compact
              onChange={applyDailyFilter}
              onClear={() => applyDailyFilter(DEFAULT_FILTER)}
            />
          </div>

          {data && !dailyLoading ? <RevenueGraph daily={shownDaily} /> : <SkelTable rows={3} />}
        </div>
      </div>
    </main>
  );
}
