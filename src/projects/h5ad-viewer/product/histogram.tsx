"use client";

// Continuous obs body: mean, histogram and color scale, on the console's
// obsTree/histogram + varTree/colorScale markup. On top of the console version:
//   • hovering a bin highlights its cells in the plot,
//   • dragging across the bars adds a range filter,
//   • the color scale's clamp handles are always draggable,
//   • bars grow in when the row opens.
import * as React from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";

import { cx } from "./components";
import * as I from "./icons";

const BIN_COUNT = 36;

export interface NumRange {
  lo: number;
  hi: number;
}

const formatTick = (n: number) => {
  if (!Number.isFinite(n)) return String(n);
  const abs = Math.abs(n);
  if (abs !== 0 && (abs < 0.01 || abs >= 1e6)) return n.toExponential(2);
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
};

/** Largest 1/2/5×10ⁿ step that fits in `width`. */
const niceStep = (width: number) => {
  if (!(width > 0)) return 0;
  const p = 10 ** Math.floor(Math.log10(width));
  return [5, 2, 1].map((m) => m * p).find((v) => v <= width) ?? p;
};

/** Widens a bin-edge range outward to round numbers (e.g. 355.22–996.97 → 350–1,000). */
const roundRange = (lo: number, hi: number, binWidth: number): NumRange => {
  const step = niceStep(binWidth);
  if (!step) return { lo, hi };
  const digits = Math.max(0, -Math.floor(Math.log10(step)));
  const fix = (v: number) => Number(v.toFixed(digits));
  return { lo: fix(Math.floor(lo / step + 1e-9) * step), hi: fix(Math.ceil(hi / step - 1e-9) * step) };
};

/** Bars the filter excludes. */
const EXCLUDED = "var(--color-light-neutral-50)";

/** A range reads one-sided when an edge reaches past the data: "≥ 0.1" instead of "0.1 – 4". */
function filterLabel(f: NumRange, min: number, max: number) {
  const openLo = f.lo <= min;
  const openHi = f.hi >= max;
  if (f.lo === f.hi) return `= ${formatTick(f.lo)}`;
  if (openLo && openHi) return "All values";
  if (openHi) return `≥ ${formatTick(f.lo)}`;
  if (openLo) return `≤ ${formatTick(f.hi)}`;
  return `${formatTick(f.lo)} – ${formatTick(f.hi)}`;
}

/** The console's dark histogram tooltip, portaled below an anchor point. */
function Tip({ at, children }: { at: { x: number; y: number } | null; children: React.ReactNode }) {
  if (!at || typeof document === "undefined") return null;
  return createPortal(
    <div className="h5m-product h5m-portal">
      <div
        className="_6owD9G_tooltip Fn2NZa_fontDetail"
        style={{ position: "fixed", left: at.x, top: at.y, transform: "translateX(-50%)", zIndex: 1000 }}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Tooltip anchor under an element's center. */
const below = (el: Element) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.bottom + 8 };
};

export function ContinuousBody({
  values,
  colorAt,
  colored: _colored,
  clamp,
  onClampChange,
  filter,
  onFilterChange,
  onHoverRange,
}: {
  values: Float32Array;
  /** Palette sample at t ∈ [0, 1]. */
  colorAt: (t: number) => string;
  /** Unused: the console tints bars with the palette whether or not the obs is the color-by. */
  colored: boolean;
  clamp: NumRange | null;
  onClampChange: (r: NumRange | null) => void;
  filter: NumRange | null;
  onFilterChange: (r: NumRange | null) => void;
  onHoverRange: (r: NumRange | null) => void;
}) {
  const stats = React.useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    let sum = 0;
    let n = 0;
    let nan = 0;
    for (const v of values) {
      if (!Number.isFinite(v)) {
        nan++;
        continue;
      }
      if (v < min) min = v;
      if (v > max) max = v;
      sum += v;
      n++;
    }
    const bins = new Array<number>(BIN_COUNT).fill(0);
    const span = max - min;
    for (const v of values) {
      if (!Number.isFinite(v)) continue;
      const k = span === 0 ? 0 : Math.min(BIN_COUNT - 1, Math.floor(((v - min) / span) * BIN_COUNT));
      bins[k]++;
    }
    return { min, max, mean: n ? sum / n : 0, nan, total: n, bins, peak: Math.max(...bins) };
  }, [values]);

  const { min, max, bins, peak, total } = stats;

  // Cells the filter keeps, per bin, decided by each cell's value (not by bin
  // overlap), so edge bins can be shaded partially.
  const kept = React.useMemo(() => {
    if (!filter) return null;
    const perBin = new Array<number>(BIN_COUNT).fill(0);
    const sp = max - min;
    let n = 0;
    for (const v of values) {
      if (!Number.isFinite(v) || v < filter.lo || v > filter.hi) continue;
      perBin[sp === 0 ? 0 : Math.min(BIN_COUNT - 1, Math.floor(((v - min) / sp) * BIN_COUNT))]++;
      n++;
    }
    return { perBin, n };
  }, [values, filter, min, max]);
  const span = max - min || 1;
  const binLo = (k: number) => min + (span * k) / BIN_COUNT;
  const binHi = (k: number) => (k === BIN_COUNT - 1 ? max : min + (span * (k + 1)) / BIN_COUNT);
  // Same square-root scale the console uses, so thin tails stay visible.
  const heightFor = (c: number) => (peak <= 0 ? 0 : Math.max(c > 0 ? 0.06 : 0, Math.sqrt(c / peak)));

  const barsRef = React.useRef<HTMLDivElement>(null);
  const [hoverBin, setHoverBin] = React.useState<number | null>(null);
  const [tip, setTip] = React.useState<{ x: number; y: number } | null>(null);
  const [brush, setBrushState] = React.useState<[number, number] | null>(null);
  const brushRef = React.useRef<[number, number] | null>(null);
  const setBrush = (b: [number, number] | null) => {
    brushRef.current = b;
    setBrushState(b);
  };
  const brushing = React.useRef<number | null>(null);

  const binAt = (clientX: number) => {
    const r = barsRef.current!.getBoundingClientRect();
    return Math.max(0, Math.min(BIN_COUNT - 1, Math.floor(((clientX - r.left) / r.width) * BIN_COUNT)));
  };

  const onMove = (e: React.PointerEvent) => {
    const k = binAt(e.clientX);
    const r = barsRef.current!.getBoundingClientRect();
    setHoverBin(k);
    setTip({ x: e.clientX, y: r.bottom + 8 });
    if (brushing.current != null) {
      const a = Math.min(brushing.current, k);
      const b = Math.max(brushing.current, k);
      setBrush([a, b]);
      onHoverRange({ lo: binLo(a), hi: binHi(b) });
    } else onHoverRange({ lo: binLo(k), hi: binHi(k) });
  };

  const onLeave = () => {
    if (brushing.current != null) return;
    setHoverBin(null);
    setTip(null);
    onHoverRange(null);
  };

  const onDown = (e: React.PointerEvent) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic or already-released pointers can't be captured; dragging still works.
    }
    const k = binAt(e.clientX);
    brushing.current = k;
    setBrush([k, k]);
  };

  const onUp = () => {
    const b = brushRef.current;
    if (brushing.current == null || !b) return;
    brushing.current = null;
    // A plain click (single bin, no drag) clears instead of filtering to one bin.
    if (b[0] === b[1] && filter) onFilterChange(null);
    else onFilterChange(roundRange(binLo(b[0]), binHi(b[1]), span / BIN_COUNT));
    setBrush(null);
    setHoverBin(null);
    setTip(null);
    onHoverRange(null);
  };

  // Filter edge lines: draggable, snapping to a round step.
  const [edge, setEdge] = React.useState<{ which: "lo" | "hi"; at: { x: number; y: number }; dragging: boolean } | null>(null);
  const edgeStep = niceStep(span / 100);
  const snap = (v: number) => {
    const d = Math.max(0, -Math.floor(Math.log10(edgeStep || 1)));
    return edgeStep ? Number((Math.round(v / edgeStep) * edgeStep).toFixed(d)) : v;
  };
  const dragEdge = (which: "lo" | "hi") => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget;
    const move = (ev: PointerEvent) => {
      if (!filter) return;
      const r = barsRef.current!.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
      const v = snap(min + t * span);
      const gap = edgeStep || span / 100;
      const next =
        which === "lo"
          ? { lo: t <= 0 ? -Infinity : Math.min(v, filter.hi - gap), hi: filter.hi }
          : { lo: filter.lo, hi: t >= 1 ? Infinity : Math.max(v, filter.lo + gap) };
      onFilterChange(next);
      setEdge({ which, at: below(el), dragging: true });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setEdge(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    setEdge({ which, at: below(el), dragging: true });
  };
  const edges =
    filter && !brush
      ? (["lo", "hi"] as const).flatMap((which) => {
          const v = filter[which];
          return v > min && v < max ? [{ which, v, pct: ((v - min) / span) * 100 }] : [];
        })
      : [];

  const shownLo = clamp?.lo ?? min;
  const shownHi = clamp?.hi ?? max;
  const tipRange = brush ?? (hoverBin != null ? ([hoverBin, hoverBin] as [number, number]) : null);

  return (
    <div className="Hm7vBW_tree-info-container">
      <div className="Hm7vBW_numeric-stats">
        <div className="Hm7vBW_numeric-mean">
          <span>Mean: </span>
          <span>{stats.mean.toFixed(2)}</span>
          {stats.nan > 0 && <span className="Hm7vBW_missing-badge"> · {stats.nan.toLocaleString("en-US")} NaN</span>}
        </div>

        <div className="_6owD9G_histogram">
          <div
            ref={barsRef}
            className="_6owD9G_numeric-bars"
            style={{ cursor: "col-resize", touchAction: "none" }}
            onPointerMove={onMove}
            onPointerLeave={onLeave}
            onPointerDown={onDown}
            onPointerUp={onUp}
          >
            {bins.map((c, k) => {
              const t = (k + 0.5) / BIN_COUNT;
              const v = binLo(k);
              const inBrush = !brush || (k >= brush[0] && k <= brush[1]);
              // As in obsTree/histogram: bar k samples the palette at k / (bins − 1),
              // remapped through the clamp when one is set.
              const tk = k / (BIN_COUNT - 1);
              const cLo = (shownLo - min) / span;
              const cHi = (shownHi - min) / span;
              const ct = clamp ? (tk - cLo) / Math.max(1e-6, cHi - cLo) : tk;
              const color = colorAt(Math.min(1, Math.max(0, ct)));
              // Filtered: kept cells in color, excluded cells grey. Edge bins split
              // horizontally on the value axis, by the share of their cells kept.
              let background: string | undefined = c > 0 ? color : undefined;
              if (c > 0 && kept && !brush) {
                const f = kept.perBin[k] / c;
                if (f <= 0) background = EXCLUDED;
                else if (f < 1) {
                  const low = v < filter!.lo; // lower edge: excluded part sits on the left
                  const p = ((low ? 1 - f : f) * 100).toFixed(1);
                  background = low
                    ? `linear-gradient(90deg, ${EXCLUDED} ${p}%, ${color} ${p}%)`
                    : `linear-gradient(90deg, ${color} ${p}%, ${EXCLUDED} ${p}%)`;
                }
              }
              return (
                <motion.div
                  key={k}
                  className={cx("_6owD9G_bar", c === 0 && "_6owD9G_bar-empty")}
                  initial={{ height: "0%" }}
                  animate={{ height: `${heightFor(c) * 100}%` }}
                  transition={{ type: "spring", stiffness: 260, damping: 26, delay: k * 0.008 }}
                  style={{
                    background,
                    opacity: !inBrush ? 0.25 : hoverBin != null && !brush && hoverBin !== k ? 0.55 : 1,
                    transition: "opacity .12s",
                  }}
                  data-t={t}
                />
              );
            })}
          </div>
          {edges.map((g) => (
            <div
              key={g.which}
              className={cx("h5m-filter-line", edge?.which === g.which && "is-active")}
              style={{ left: `${g.pct}%` }}
              role="slider"
              aria-label={g.which === "lo" ? "Filter minimum" : "Filter maximum"}
              aria-valuenow={g.v}
              onPointerDown={dragEdge(g.which)}
              onPointerEnter={(e) => !edge?.dragging && setEdge({ which: g.which, at: below(e.currentTarget), dragging: false })}
              onPointerLeave={() => setEdge((s) => (s?.dragging ? s : null))}
            />
          ))}
        </div>
        <Tip at={edge?.at ?? null}>
          {edge && filter && (
            <>
              <div className="_6owD9G_tooltip-range">
                {edge.which === "lo" ? "≥" : "≤"} {formatTick(filter[edge.which])}
              </div>
              {!edge.dragging && <div className="_6owD9G_tooltip-count">Drag to adjust filter</div>}
            </>
          )}
        </Tip>

        <div className="Hm7vBW_color-scale">
          <ColorScale min={min} max={max} colorAt={colorAt} clamp={clamp} onClampChange={onClampChange} />
        </div>
      </div>

      {filter && (
        <div className="Hm7vBW_active-filter">
          <I.Filter />
          <span className="h5m-nowrap">{filterLabel(filter, min, max)}</span>
          {kept && (
            <span className="Hm7vBW_missing-badge h5m-ellipsis">
              {" · "}
              {kept.n.toLocaleString("en-US")} cells ({total ? Math.round((kept.n / total) * 100) : 0}%)
            </span>
          )}
          <button
            className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square Hm7vBW_tiny-button-square"
            onClick={() => onFilterChange(null)}
            title="Clear filter"
            aria-label="Clear filter"
          >
            <I.FunnelX />
          </button>
        </div>
      )}

      {tip &&
        tipRange &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="h5m-product h5m-portal">
            <div
              className="_6owD9G_tooltip Fn2NZa_fontDetail"
              style={{ position: "fixed", left: tip.x, top: tip.y, transform: "translateX(-50%)", zIndex: 1000 }}
            >
              <div className="_6owD9G_tooltip-range">
                {(() => {
                  // While dragging, preview the rounded range the filter will use.
                  const r = brush
                    ? roundRange(binLo(tipRange[0]), binHi(tipRange[1]), span / BIN_COUNT)
                    : { lo: binLo(tipRange[0]), hi: binHi(tipRange[1]) };
                  return `${formatTick(r.lo)} – ${formatTick(r.hi)}`;
                })()}
              </div>
              <div className="_6owD9G_tooltip-count">
                {(() => {
                  let c = 0;
                  for (let k = tipRange[0]; k <= tipRange[1]; k++) c += bins[k];
                  return `${c.toLocaleString("en-US")} cells (${total ? ((c / total) * 100).toFixed(1) : 0}%)`;
                })()}
              </div>
              {!brush && <div className="_6owD9G_tooltip-count">Drag to filter</div>}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

/** varTree/colorScale: gradient, draggable clamp handles, min/max labels. Double-click resets. */
function ColorScale({
  min,
  max,
  colorAt,
  clamp,
  onClampChange,
}: {
  min: number;
  max: number;
  colorAt: (t: number) => string;
  clamp: NumRange | null;
  onClampChange: (r: NumRange | null) => void;
}) {
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const span = max - min || 1;
  const lo = clamp?.lo ?? min;
  const hi = clamp?.hi ?? max;
  const loPct = (lo - min) / span;
  const hiPct = (hi - min) / span;

  // The gradient spans the clamp; outside it the end colors extend, as in the console.
  const stops = Array.from({ length: 11 }, (_, i) => {
    const p = loPct + ((hiPct - loPct) * i) / 10;
    return `${colorAt(i / 10)} ${(p * 100).toFixed(2)}%`;
  });
  const gradient = `linear-gradient(90deg, ${colorAt(0)} 0%, ${stops.join(", ")}, ${colorAt(1)} 100%)`;

  const [hint, setHint] = React.useState<{ which: "lo" | "hi"; at: { x: number; y: number }; dragging: boolean } | null>(null);
  const drag = (which: "lo" | "hi") => (e: React.PointerEvent) => {
    e.preventDefault();
    const el = e.currentTarget;
    setHint({ which, at: below(el), dragging: true });
    const move = (ev: PointerEvent) => {
      const r = wrapRef.current!.getBoundingClientRect();
      const v = min + Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)) * span;
      const next = which === "lo" ? { lo: Math.min(v, hi - span * 0.01), hi } : { lo, hi: Math.max(v, lo + span * 0.01) };
      onClampChange(next.lo <= min && next.hi >= max ? null : next);
      setHint({ which, at: below(el), dragging: true });
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setHint(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <div className="t5pooa_color-scale">
      <div ref={wrapRef} className="t5pooa_color-scale-gradient-wrap">
        <button
          type="button"
          className="t5pooa_color-scale-gradient"
          style={{ background: gradient }}
          onDoubleClick={() => onClampChange(null)}
        />
        {(["lo", "hi"] as const).map((which) => (
          <button
            key={which}
            type="button"
            className="t5pooa_clamp-handle"
            style={{ left: `${(which === "lo" ? loPct : hiPct) * 100}%` }}
            aria-label={which === "lo" ? "Clamp minimum" : "Clamp maximum"}
            onPointerDown={drag(which)}
            onPointerEnter={(e) => {
              // Read the anchor now: React resets the event's currentTarget once the handler
              // returns, before the updater below runs.
              const at = below(e.currentTarget);
              setHint((h) => (h?.dragging ? h : { which, at, dragging: false }));
            }}
            onPointerLeave={() => setHint((h) => (h?.dragging ? h : null))}
            onDoubleClick={() => onClampChange(null)}
          />
        ))}
      </div>
      <Tip at={hint?.at ?? null}>
        {hint && (
          <>
            <div className="_6owD9G_tooltip-range">
              Color {hint.which === "lo" ? "min" : "max"}: {formatTick(hint.which === "lo" ? lo : hi)}
            </div>
            {!hint.dragging && (
              <div className="_6owD9G_tooltip-count">
                Drag to clamp the color range
                <br />
                Double-click to reset
              </div>
            )}
          </>
        )}
      </Tip>
      {clamp && (
        <div className="t5pooa_color-scale-clamp-labels">
          <span className="t5pooa_clampLabel" style={{ left: `${loPct * 100}%` }}>
            {lo.toFixed(2)}
          </span>
          <span className="t5pooa_clampLabel" style={{ left: `${hiPct * 100}%` }}>
            {hi.toFixed(2)}
          </span>
        </div>
      )}
      <div className="t5pooa_color-scale-labels">
        <span>{min.toFixed(2)}</span>
        <span>{max.toFixed(2)}</span>
      </div>
    </div>
  );
}
