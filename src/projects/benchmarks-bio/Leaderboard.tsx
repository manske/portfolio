"use client";

// The benchmarks.bio Overall leaderboard, ported from the site's HorizontalBarChart (same grid,
// bar, whisker, label and tooltip treatment, same hover fade). Two additions for the portfolio:
// the bars grow in the first time the chart scrolls into view, and a scripted cursor tours a few
// rows until the visitor's own pointer takes over. When `data` changes, rows re-sort with the site's
// row motion and bars ease to their new widths (the site's 500ms), as on a category switch.

import * as React from "react";
import { JetBrains_Mono } from "next/font/google";
import { useInView } from "framer-motion";

import { useScriptedCursor } from "@/projects/h5ad-viewer/ui/cursor";
import {
  useScene,
  type Timeline,
} from "@/projects/h5ad-viewer/engine/timeline";
import {
  LSVP_NOTE,
  OVERALL,
  PROVIDER_COLOR,
  harnessLabel,
  type Entry,
} from "./data";
import { useRowTransition } from "./useRowTransition";
import { EASE_IN_OUT_CSS, EASE_OUT_CSS, wave } from "./motion";
import cls from "./leaderboard.module.css";

const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "600"] });

const TICKS = [0, 25, 50, 75, 100];

export interface TourStop {
  id: string;
  /** How long the cursor rests on the row. */
  ms: number;
}

/** Rows the scripted cursor visits, and how long it rests on each (LSVP rows carry more to read). */
const TOUR: TourStop[] = [
  { id: "opus-5-5-lsvp-pi", ms: 3200 },
  { id: "gemini-4-argon-pi", ms: 1500 },
  { id: "grok-4-7-pi", ms: 1500 },
  { id: "opus-5-5-pi", ms: 1800 },
  { id: "kimi-k3-pi", ms: 1500 },
];

interface Tip {
  entry: Entry;
  x: number;
  y: number;
  align: number;
  /** Opens under the row instead of over it (top rows, so it stays inside the sheet). */
  below: boolean;
  /** Widest the card may be: the chart's own width, on narrow screens. */
  maxW: number;
}

const LsvpBadge = () => (
  <span
    className={cls.lsvp}
    aria-label="LSVP: Anthropic's safety-filter-exempt evaluation variant"
  >
    LSVP
  </span>
);

/**
 * The site's tooltip card. Between rows it glides to the new row while easing its size, so it
 * reads as one card following the pointer; from hidden it appears in place (fade only).
 */
function TooltipShell({ tip, visible }: { tip: Tip; visible: boolean }) {
  const contentRef = React.useRef<HTMLDivElement>(null);
  const wasVisible = React.useRef(false);
  const glide = visible && wasVisible.current;
  React.useEffect(() => {
    wasVisible.current = visible;
  });
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  const width = tip.entry.lsvp ? 288 : 180;
  React.useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const measure = () => {
      // Layout px (not getBoundingClientRect), so the card stays right inside a CSS-zoomed chart.
      const r = { width: el.offsetWidth, height: el.offsetHeight };
      setSize((p) =>
        p.w === r.width && p.h === r.height ? p : { w: r.width, h: r.height },
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [tip.entry.id, width]);

  const { entry } = tip;
  return (
    <div
      role="tooltip"
      aria-hidden={!visible}
      className={cls.tip}
      style={{
        left: 0,
        top: 0,
        transform: `translate(${tip.x}px, ${tip.below ? tip.y + 8 : tip.y - 8}px) translateY(${tip.below ? 0 : -100}%)`,
        width: size.w + 2,
        height: size.h + 2,
        opacity: visible ? 1 : 0,
        transition: [
          glide ? `transform 300ms ${EASE_OUT_CSS}` : "",
          `width 280ms ${EASE_OUT_CSS}`,
          `height 280ms ${EASE_OUT_CSS}`,
          "opacity 120ms ease-out",
        ]
          .filter(Boolean)
          .join(", "),
      }}
    >
      <div
        ref={contentRef}
        className={cls.tipInner}
        style={{ width: Math.min(width, tip.maxW) }}
      >
        <div key={entry.id} className={cls.tipContent}>
          <div className={cls.tipTitle}>
            <span
              className={cls.swatch}
              style={{ background: PROVIDER_COLOR[entry.provider] }}
              aria-hidden
            />
            {entry.model}
          </div>
          <div className={cls.muted}>
            {entry.provider} · {entry.harness}
          </div>
          <div className={cls.tipScore}>{entry.passRate.toFixed(1)}%</div>
          <div className={cls.muted}>
            95% CI: {entry.ci[0].toFixed(1)}%–{entry.ci[1].toFixed(1)}%
          </div>
          {entry.lsvp && (
            <div className={`${cls.muted} ${cls.tipNote}`}>
              <LsvpBadge />
              <span>{LSVP_NOTE}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export interface LeaderboardProps {
  data?: Entry[];
  /** Muted note at the left of the legend row. */
  footnote?: string;
  /** Rows the scripted cursor visits, in order; `false` for no cursor (the chart still hovers). */
  tour?: TourStop[] | false;
  /** The 0–100% tick row. */
  axis?: boolean;
  /** The footnote and provider legend row. */
  legend?: boolean;
  /** Open tooltips of rows near the top below the row, so they stay inside the card. */
  flipTips?: boolean;
  /** Open every tooltip below its row (one side for the whole chart, so the card never flips). */
  tipsBelow?: boolean;
  /** Pause before the tour starts after the chart appears (ms). */
  tourDelay?: number;
  /** Pause between tours, cursor hidden (ms). */
  loopPause?: number;
  /** Start the grow-in on cue (e.g. from a staged entrance) instead of on scroll-in. */
  play?: boolean;
  /** Element whose visibility runs the tour (default: the chart itself). Use when the chart is
   *  cropped by a frame, so most of it is never "in view". */
  sceneRef?: React.RefObject<Element>;
  /** Per-provider colour overrides (e.g. an earlier palette); colours ease between values. */
  colors?: Partial<Record<Entry["provider"], string>>;
  /** The scripted tour's current row (null when it ends or the visitor takes over). */
  onTourStop?: (id: string | null, row: HTMLElement | null) => void;
  className?: string;
}

export function Leaderboard({
  data = OVERALL,
  footnote,
  tour = TOUR,
  axis = true,
  legend = true,
  flipTips = true,
  tipsBelow = false,
  tourDelay = 1400,
  loopPause = 2400,
  play,
  colors,
  sceneRef,
  onTourStop,
  className,
}: LeaderboardProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const rowsRef = useRowTransition<HTMLDivElement>(
    data.map((d) => d.id).join("|"),
  );
  const [hovered, setHovered] = React.useState<string | null>(null);
  const [tip, setTip] = React.useState<Tip | null>(null);
  const leaveTimer = React.useRef<ReturnType<typeof setTimeout>>();
  // The visitor's pointer is in the chart: the tour stands down until it leaves.
  const [userActive, setUserActive] = React.useState(false);
  const inView = useInView(rootRef, { once: true, amount: 0.25 });
  const grown = play ?? inView;
  const cursor = useScriptedCursor(rootRef);
  // Once the staggered grow-in has finished, bars ease straight to new widths like the site's.
  const [settled, setSettled] = React.useState(false);
  React.useEffect(() => {
    // Hidden again (a replaying entrance): back to the entrance transitions.
    if (!grown) return setSettled(false);
    const id = setTimeout(() => setSettled(true), 1200);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grown]);
  // A row that left the chart can't stay hovered.
  React.useEffect(() => {
    setHovered((h) => (h && data.some((d) => d.id === h) ? h : null));
  }, [data]);

  const rowEl = (id: string) =>
    rowsRef.current?.querySelector<HTMLElement>(`[data-chart-row="${id}"]`) ??
    null;

  const hover = React.useCallback(
    (id: string | null) => {
      setHovered(id);
      if (!id) return;
      const row = rowsRef.current?.querySelector<HTMLElement>(
        `[data-chart-row="${id}"]`,
      );
      const entry = data.find((d) => d.id === id);
      if (!row || !entry) return;
      const bar = row.children[1] as HTMLElement;
      const tipPct = Math.min(100, Math.max(entry.passRate, entry.ci[1]));
      // The site opens tooltips above the row; in the portfolio the chart sits in a card under body
      // copy, so rows without room above open theirs below.
      const below = tipsBelow || (flipTips && row.offsetTop < (entry.lsvp ? 150 : 90));
      const x = bar.offsetLeft + (bar.offsetWidth * tipPct) / 100;
      const align = tipPct < 25 ? 0 : tipPct > 75 ? -100 : -50;
      // Keep the card inside the chart (the site relies on the page's own margins for this).
      const maxW = row.offsetWidth;
      const w = Math.min(entry.lsvp ? 288 : 180, maxW) + 2;
      const left = Math.min(Math.max(x + (align / 100) * w, 0), maxW - w);
      setTip({
        entry,
        x: left,
        y: below ? row.offsetTop + row.offsetHeight : row.offsetTop,
        align: 0,
        below,
        maxW,
      });
    },
    [data, flipTips, tipsBelow, rowsRef],
  );

  useScene(
    sceneRef ?? rootRef,
    async (tl: Timeline) => {
      if (!tour || !tour.length) return;
      hover(null);
      cursor.setVisible(false);
      await tl.wait(tourDelay);
      const first = rowEl(tour[0].id);
      if (first) {
        // Start just off the bars, low, so the cursor arrives from below like a reader would.
        const [fx, fy] = cursor.pointOf(first);
        await cursor.moveTo(tl, fx + 140, fy + 120, 0);
      }
      cursor.setVisible(true);
      for (const stop of tour) {
        const row = rowEl(stop.id);
        const entry = data.find((d) => d.id === stop.id);
        if (!row || !entry) continue;
        const bar = row.children[1] as HTMLElement;
        // Rest on the bar a little inside its end.
        const [, cy] = cursor.pointOf(row);
        const [bx] = cursor.pointOf(bar);
        const barLeft = bx - bar.offsetWidth / 2;
        onTourStop?.(stop.id, row);
        // The hover lands as the cursor arrives (the row reacts while the pointer settles),
        // not after the move has fully finished.
        const move = cursor.moveTo(
          tl,
          barLeft + (bar.offsetWidth * entry.passRate) / 100 - 28,
          cy + 2,
          0.6,
        );
        await tl.wait(380);
        hover(stop.id);
        await move;
        await tl.wait(stop.ms);
      }
      hover(null);
      onTourStop?.(null, null);
      await tl.wait(500);
      cursor.setVisible(false);
      await tl.wait(loopPause);
    },
    {
      ready: grown && !userActive && !!tour,
      loop: !!tour,
      restartKey: userActive,
    },
  );

  return (
    <div
      ref={rootRef}
      className={`${cls.root} ${mono.className} ${className ?? ""}`}
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        setUserActive(true);
        cursor.setVisible(false);
        hover(null);
        onTourStop?.(null, null);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        hover(null);
        setUserActive(false);
      }}
    >
      <div className={cls.chart}>
        <div className={cls.grid} aria-hidden>
          {TICKS.map((t) => (
            <div key={t} className={cls.gridline} style={{ left: `${t}%` }} />
          ))}
        </div>

        <div ref={rowsRef} className={cls.rows}>
          {data.map((entry, i) => {
            const color = colors?.[entry.provider] ?? PROVIDER_COLOR[entry.provider];
            const isHovered = hovered === entry.id;
            const dimmed = hovered !== null && !isHovered;
            return (
              <div
                key={entry.id}
                data-chart-row={entry.id}
                className={cls.row}
                style={{ opacity: dimmed ? 0.6 : 1 }}
                onMouseEnter={() => {
                  clearTimeout(leaveTimer.current);
                  hover(entry.id);
                }}
                // Leaving one row for the next shouldn't flash the card off; only clear the
                // hover if no other row picks it up.
                onMouseLeave={() => {
                  clearTimeout(leaveTimer.current);
                  leaveTimer.current = setTimeout(() => hover(null), 80);
                }}
                onClick={() => hover(isHovered ? null : entry.id)}
              >
                {/* Entrance: the bars lead, revealed left to right in a front-loaded wave; the
                    value and label fade in with their bar; whiskers land last. */}
                <div
                  className={cls.value}
                  style={{
                    color,
                    opacity: grown ? 1 : 0,
                    transition: settled
                      ? `color 900ms ${EASE_IN_OUT_CSS}`
                      : `opacity 300ms ease-out ${wave(i) * 1000}ms`,
                  }}
                >
                  {entry.passRate.toFixed(1)}%
                </div>
                <div className={cls.track}>
                  <div
                    className={cls.bar}
                    style={{
                      width: `${entry.passRate}%`,
                      background: color,
                      clipPath: grown ? "inset(0 0 0 0 round 6px)" : "inset(0 100% 0 0 round 6px)",
                      transition: settled
                        ? `width 500ms ${EASE_OUT_CSS}, background-color 900ms ${EASE_IN_OUT_CSS}`
                        : `clip-path 700ms ${EASE_OUT_CSS} ${wave(i) * 1000}ms`,
                    }}
                  />
                  <div
                    className={cls.whisker}
                    style={{
                      left: `${entry.ci[0]}%`,
                      right: `${100 - entry.ci[1]}%`,
                      opacity: grown ? 1 : 0,
                      transitionDelay: settled ? "0ms" : `${(wave(i) + 0.5) * 1000}ms`,
                    }}
                    aria-hidden
                  >
                    <span className={cls.whiskerLine} />
                    <span className={cls.whiskerCapL} />
                    <span className={cls.whiskerCapR} />
                  </div>
                </div>
                <div
                  className={cls.label}
                  style={
                    settled
                      ? undefined
                      : {
                          opacity: grown ? 1 : 0,
                          transition: `opacity 300ms ease-out ${(wave(i) + 0.1) * 1000}ms`,
                        }
                  }
                >
                  <span className={cls.name}>{entry.model}</span>
                  <span className={cls.harness}>
                    {entry.lsvp && <LsvpBadge />}
                    {harnessLabel(entry.harness)}
                  </span>
                </div>
              </div>
            );
          })}
          {tip && <TooltipShell tip={tip} visible={hovered === tip.entry.id} />}
        </div>
      </div>

      {axis && (
        <div className={cls.axis}>
          <div />
          <div className={cls.ticks}>
            {TICKS.map((t) => (
              <div key={t} className={cls.tick} style={{ left: `${t}%` }}>
                {t === 0 ? "0" : `${t}%`}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* The site's footer row: a muted note on the left, the provider legend on the right. */}
      {legend && (
        <div className={cls.footer}>
          <div className={cls.footnote}>{footnote}</div>
          <div className={cls.legend}>
            {[...new Set(data.map((d) => d.provider))].map((p) => (
              <span key={p} className={cls.legendItem}>
                <span
                  className={cls.dot}
                  style={{ background: PROVIDER_COLOR[p] }}
                  aria-hidden
                />
                {p}
              </span>
            ))}
          </div>
        </div>
      )}

      {tour && cursor.element}
    </div>
  );
}
