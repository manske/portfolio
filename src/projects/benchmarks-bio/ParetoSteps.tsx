"use client";

// The benchmarks.bio Pareto frontier, played as the steps of its labelling rules:
// points drop in, the frontier draws, then only the frontier models get labels, which start
// stacked on their points and walk through the placement passes to where they settle.
// Geometry, markers and the label placement are ported from the site's SpatialV2ParetoPlot
// (which Nathan wrote); point positions are the site's own, read from benchmarks.bio.

import * as React from "react";
import { JetBrains_Mono } from "next/font/google";
import { motion, useInView, useReducedMotion } from "framer-motion";

import { useScriptedCursor } from "@/projects/h5ad-viewer/ui/cursor";
import { useScene, type Timeline } from "@/projects/h5ad-viewer/engine/timeline";
import { LSVP_NOTE, PROVIDER_COLOR, type Provider } from "./data";
import RAW from "./pareto-data.json";
import { EASE_IN_OUT, EASE_OUT } from "./motion";
import cls from "./pareto.module.css";

const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "600", "700"] });

type Metric = "cost" | "tokens" | "turns";
const METRICS: Metric[] = ["cost", "tokens", "turns"];
const METRIC_LABEL: Record<Metric, string> = { cost: "Cost", tokens: "Tokens", turns: "Turns" };

interface Pt {
  key: string;
  name: string;
  harness: string;
  pass: number;
  xText: string;
  cx: number;
  cy: number;
  provider: Provider;
  lsvp: boolean;
}
interface MetricData {
  title: string;
  xLabel: string;
  ticks: [number, number, string][];
  pts: Pt[];
}

const DATA = Object.fromEntries(
  METRICS.map((m) => {
    const r = (RAW as unknown as Record<string, { title: string; xLabel: string; ticks: [number, number, string][]; pts: (string | number)[][] }>)[m];
    return [
      m,
      {
        title: r.title,
        xLabel: r.xLabel,
        ticks: r.ticks,
        pts: r.pts.map(([name, harness, pass, xText, cx, cy, provider, lsvp]) => ({
          key: `${name}|${harness}|${lsvp}`,
          name: name as string,
          harness: harness as string,
          pass: pass as number,
          xText: xText as string,
          cx: cx as number,
          cy: cy as number,
          provider: provider as Provider,
          lsvp: lsvp === 1,
        })),
      },
    ];
  }),
) as Record<Metric, MetricData>;

const LOGO: Partial<Record<Provider, string>> = {
  Anthropic: "anthropic-logo.png",
  Google: "google_gemini_icon.svg",
  OpenAI: "openai_logo_symbol.svg",
  Moonshot: "kimi_logo.png",
  Mistral: "mistral_logo.svg",
  SpaceXAI: "xai_logo.svg",
  "Z.ai": "zai_logo.png",
  DeepSeek: "deepseek_logo.svg",
  NVIDIA: "nvidia_logo.svg",
};

// ---- Geometry and label placement (from the site) -------------------------------------------

const PL = 66, PR = 970, PT = 24, PB = 500;
const CHAR_W = 6.6; // an 11px JetBrains Mono glyph
const ASC = 9, DESC = 3;
const PT_R = 9;
const LSVP_BADGE_W = 25;
const LSVP_BADGE_GAP = 4;

type Box = { x1: number; y1: number; x2: number; y2: number };

const overlapArea = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1)) *
  Math.max(0, Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1));

// Liang–Barsky: does segment (ax,ay)-(bx,by) pass through the box?
function segHitsBox(ax: number, ay: number, bx: number, by: number, r: Box) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dy = by - ay;
  for (const [p, q] of [
    [-dx, ax - r.x1], [dx, r.x2 - ax], [-dy, ay - r.y1], [dy, r.y2 - ay],
  ]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
    else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return true;
}

/** Leader from the marker's edge toward the nearest point on the label box. */
function leader(cx: number, cy: number, x1: number, ly: number, w: number): [number, number, number, number] {
  const nx = Math.min(Math.max(cx, x1), x1 + w);
  const ny = Math.min(Math.max(cy, ly - ASC), ly + DESC);
  const d = Math.hypot(nx - cx, ny - cy) || 1;
  const ux = (nx - cx) / d, uy = (ny - cy) / d;
  return [cx + ux * (PT_R + 1), cy + uy * (PT_R + 1), nx - ux * 3, ny - uy * 3];
}

function frontier(pts: Pt[]): Pt[] {
  const sorted = [...pts].sort((a, b) => a.cx - b.cx || b.pass - a.pass);
  const out: Pt[] = [];
  let best = -Infinity;
  for (const p of sorted) if (p.pass > best) { out.push(p); best = p.pass; }
  return out;
}

const labelText = (p: Pt) => `${p.name} (${p.harness})`;

interface Label { key: string; p: Pt; text: string; w: number; x1: number; ly: number }

/**
 * Places the frontier labels exactly as the site does, but keeps a snapshot after each greedy
 * pass so the portfolio can show them settling: [start, pass 1, pass 2, pass 3].
 */
function solveLabels(pts: Pt[], front: Pt[]): Label[][] {
  const markerBoxes = pts.map((p) => ({ key: p.key, x1: p.cx - PT_R, y1: p.cy - PT_R, x2: p.cx + PT_R, y2: p.cy + PT_R }));
  const fp = [...front.map((p) => [p.cx, p.cy] as const), [PR, front[front.length - 1].cy] as const];
  const frontSegs: [number, number, number, number][] = [];
  for (let i = 1; i < fp.length; i++) frontSegs.push([fp[i - 1][0], fp[i - 1][1], fp[i][0], fp[i][1]]);

  const candidates = (cx: number, cy: number, w: number) => {
    const out: { x1: number; ly: number; dist: number }[] = [];
    const h = ASC + DESC;
    for (const g of [10, 18, 28, 40, 54])
      for (const [ux, uy, pref] of [
        [1, -1, 0], [-1, -1, 0.5], [1, 1, 1], [-1, 1, 1.5],
        [1, 0, 0.25], [-1, 0, 0.75], [0, -1, 0.5], [0, 1, 1.25],
      ]) {
        const x1 = ux > 0 ? cx + PT_R + g : ux < 0 ? cx - PT_R - g - w : cx - w / 2;
        const top = uy < 0 ? cy - PT_R - g - h : uy > 0 ? cy + PT_R + g : cy - h / 2;
        out.push({ x1, ly: top + ASC, dist: g + pref * 3 });
      }
    return out;
  };
  const boxOf = (x1: number, ly: number, w: number): Box => ({ x1: x1 - 2, y1: ly - ASC - 1, x2: x1 + w + 2, y2: ly + DESC + 1 });

  const placed: Label[] = front.map((p) => {
    const text = labelText(p);
    const w = text.length * CHAR_W + (p.lsvp ? LSVP_BADGE_W + LSVP_BADGE_GAP : 0);
    return { key: p.key, p, text, w, x1: p.cx + PT_R + 10, ly: p.cy - PT_R - 10 - DESC };
  });
  const cost = (i: number, b: Box, dist: number, ld: number[]) => {
    let c = dist;
    if (b.x1 < PL + 2 || b.x2 > PR - 2 || b.y1 < 2 || b.y2 > PB - 2) c += 5000;
    for (const m of markerBoxes) {
      c += overlapArea(b, m) * 8;
      if (m.key !== placed[i].key && segHitsBox(ld[0], ld[1], ld[2], ld[3], m)) c += 150;
    }
    for (const s of frontSegs) if (segHitsBox(s[0], s[1], s[2], s[3], b)) c += 120;
    placed.forEach((o, j) => {
      if (j === i) return;
      const ob = boxOf(o.x1, o.ly, o.w);
      c += overlapArea(b, ob) * 20;
      if (segHitsBox(ld[0], ld[1], ld[2], ld[3], ob)) c += 150;
      const ol = leader(o.p.cx, o.p.cy, o.x1, o.ly, o.w);
      if (segHitsBox(ol[0], ol[1], ol[2], ol[3], b)) c += 150;
    });
    return c;
  };

  const snaps: Label[][] = [placed.map((l) => ({ ...l }))];
  for (let pass = 0; pass < 3; pass++) {
    placed.forEach((it, i) => {
      let best = { c: Infinity, x1: it.x1, ly: it.ly };
      for (const cand of candidates(it.p.cx, it.p.cy, it.w)) {
        const ld = leader(it.p.cx, it.p.cy, cand.x1, cand.ly, it.w);
        const c = cost(i, boxOf(cand.x1, cand.ly, it.w), cand.dist, ld);
        if (c < best.c) best = { c, x1: cand.x1, ly: cand.ly };
      }
      it.x1 = best.x1;
      it.ly = best.ly;
    });
    snaps.push(placed.map((l) => ({ ...l })));
  }
  return snaps;
}

const SOLVED = Object.fromEntries(
  METRICS.map((m) => {
    const pts = DATA[m].pts;
    const front = frontier(pts);
    return [m, { front, frontKeys: new Set(front.map((p) => p.key)), snaps: solveLabels(pts, front) }];
  }),
) as Record<Metric, { front: Pt[]; frontKeys: Set<string>; snaps: Label[][] }>;

// ---- Component -----------------------------------------------------------------------------

// Shared system: ease-out for arrivals, ease-in-out for anything moving on screen (the frontier
// drawing, labels walking to their spots, points gliding between budgets).
const EASE = EASE_OUT;

/**
 * phase 0: axes only · 1: points in · 2: frontier drawn · 3: labels (at `pass`, 0–3)
 */
export function ParetoSteps() {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);
  const [metric, setMetric] = React.useState<Metric>("cost");
  const [phase, setPhase] = React.useState(0);
  const [pass, setPass] = React.useState(0);
  const [active, setActive] = React.useState<string | null>(null);
  const [userActive, setUserActive] = React.useState(false);
  const inView = useInView(rootRef, { once: true, amount: 0.3 });
  // Reduced motion: the sequence is the explanation, so show its last frame instead of playing it.
  const reduce = useReducedMotion();
  React.useEffect(() => {
    if (!reduce) return;
    setPhase(3);
    setPass(3);
  }, [reduce]);
  const cursor = useScriptedCursor(rootRef);

  const d = DATA[metric];
  const solved = SOLVED[metric];
  const labels = solved.snaps[phase >= 3 ? pass : 0];

  /** A point's position in the root's coordinates (for the scripted cursor). */
  const pointAt = (key: string): [number, number] | null => {
    const svg = svgRef.current, root = rootRef.current;
    const p = DATA[metric].pts.find((q) => q.key === key);
    if (!svg || !root || !p) return null;
    const s = svg.getBoundingClientRect(), r = root.getBoundingClientRect();
    const k = s.width / 1000;
    return [s.left - r.left + p.cx * k, s.top - r.top + p.cy * k];
  };

  useScene(
    rootRef,
    async (tl: Timeline) => {
      setActive(null);
      cursor.setVisible(false);
      setMetric("cost");
      setPhase(0);
      setPass(0);
      await tl.wait(350);
      setPhase(1); // the points, all at once (support: a fade, no travel)
      await tl.wait(450);
      setPhase(2); // the frontier draws through them
      await tl.wait(950);
      setPhase(3); // labels appear stacked on their points…
      await tl.wait(650);
      for (let p = 1; p <= 3; p++) {
        setPass(p); // …and walk to their spots, one placement pass at a time (the lead)
        await tl.wait(p === 3 ? 1800 : 700);
      }
      // Hover: one model in the crowded low-cost corner, then the LSVP leader.
      const tour = ["GPT-6.1 Sol|Pi|0", "Opus 5.5|Pi|1"];
      const start = pointAt(tour[0]);
      if (start) await cursor.moveTo(tl, start[0] + 120, start[1] + 140, 0);
      cursor.setVisible(true);
      for (const key of tour) {
        const at = pointAt(key);
        if (!at) continue;
        await cursor.moveTo(tl, at[0] + 2, at[1] + 2, 0.8);
        setActive(key);
        await tl.wait(key.endsWith("|1") ? 3000 : 2000);
        setActive(null);
      }
      await tl.wait(300);
      cursor.setVisible(false);
      // The other budgets: points glide, then the labels re-solve.
      for (const m of ["tokens", "turns"] as Metric[]) {
        setPass(0);
        setMetric(m);
        await tl.wait(1000);
        for (let p = 1; p <= 3; p++) {
          setPass(p);
          await tl.wait(p === 3 ? 2200 : 500);
        }
      }
    },
    { ready: inView && !userActive && !reduce, restartKey: userActive },
  );

  const takeOver = () => {
    setUserActive(true);
    cursor.setVisible(false);
    setPhase(3);
    setPass(3);
  };

  const ptsDimmed = (key: string) => active !== null && active !== key;
  const hovered = d.pts.find((p) => p.key === active);
  const last = solved.front[solved.front.length - 1];

  return (
    <div
      ref={rootRef}
      className={`${cls.root} ${mono.className}`}
      onPointerEnter={(e) => e.pointerType === "mouse" && takeOver()}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        setActive(null);
        setUserActive(false);
      }}
    >
      <div className={cls.head}>
        <div className={cls.eyebrow}>Overall Pareto frontier</div>
        <div className={cls.segmented} role="tablist">
          {METRICS.map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={metric === m}
              className={metric === m ? cls.segOn : cls.seg}
              onClick={() => {
                takeOver();
                setMetric(m);
              }}
            >
              {METRIC_LABEL[m]}
            </button>
          ))}
        </div>
        <div className={cls.eyebrow}>Overall {d.title}</div>
      </div>

      <div className={cls.scroller}>
        <svg ref={svgRef} viewBox="0 0 1000 560" className={cls.svg} role="group" aria-label={`Overall ${d.title}`}>
          <rect x={PL} y={PT} width={PR - PL} height={PB - PT} rx="4" fill="#fff" />
          {d.ticks.map(([x, y, t]) => {
            const isX = y > PB;
            return (
              <g key={`${metric}-${t}`} aria-hidden>
                {isX ? (
                  <line x1={x} x2={x} y1={PT} y2={PB} stroke="#e5e7eb" strokeDasharray="3 4" />
                ) : (
                  <line x1={PL} x2={PR} y1={y - 4} y2={y - 4} stroke="#e5e7eb" strokeDasharray="3 4" />
                )}
                <text x={x} y={y} textAnchor={isX ? "middle" : "end"} className={cls.tick}>
                  {t}
                </text>
              </g>
            );
          })}
          <line x1={PL} x2={PR} y1={PB} y2={PB} stroke="#9ca3af" />
          <line x1={PL} x2={PL} y1={PT} y2={PB} stroke="#9ca3af" />
          <text x={(PL + PR) / 2} y="548" textAnchor="middle" className={cls.axisTitle}>
            {d.xLabel}
          </text>
          <text transform={`translate(20 ${(PT + PB) / 2}) rotate(-90)`} textAnchor="middle" className={cls.axisTitle}>
            Pass rate
          </text>

          {/* Frontier, revealed left to right (again for each budget). */}
          <defs>
            <clipPath id={`pareto-reveal-${metric}`}>
              <motion.rect
                key={metric}
                x={0}
                y={0}
                height={560}
                initial={{ width: 0 }}
                animate={{ width: phase >= 2 ? 1000 : 0 }}
                transition={{ duration: phase >= 2 ? 0.9 : 0, ease: EASE_IN_OUT }}
              />
            </clipPath>
          </defs>
          <polyline
            key={metric}
            clipPath={`url(#pareto-reveal-${metric})`}
            points={[...solved.front.map((p) => `${p.cx},${p.cy}`), `${PR},${last.cy}`].join(" ")}
            fill="none"
            stroke="#9ca3af"
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />

          {/* Labels: only the frontier, each on a leader line. */}
          {phase >= 3 &&
            labels.map((l) => {
              const color = PROVIDER_COLOR[l.p.provider];
              const [ax, ay, bx, by] = leader(l.p.cx, l.p.cy, l.x1, l.ly, l.w);
              const badgeX = l.text.length * CHAR_W + LSVP_BADGE_GAP;
              const t = { duration: 0.55, ease: EASE_IN_OUT };
              return (
                <motion.g
                  key={`${metric}-${l.key}`}
                  pointerEvents="none"
                  aria-hidden
                  initial={{ opacity: 0 }}
                  animate={{ opacity: ptsDimmed(l.key) ? 0.35 : 1 }}
                  transition={{ duration: 0.25 }}
                >
                  <motion.line
                    initial={false}
                    animate={{ x1: ax, y1: ay, x2: bx, y2: by }}
                    transition={t}
                    stroke={color}
                    strokeOpacity={0.65}
                  />
                  <motion.g initial={false} animate={{ x: l.x1, y: l.ly }} transition={t}>
                    <text
                      x={0}
                      y={0}
                      fill={color}
                      className={cls.label}
                      paintOrder="stroke"
                      stroke="#fff"
                      strokeWidth="3"
                      strokeLinejoin="round"
                    >
                      {l.text}
                    </text>
                    {l.p.lsvp && (
                      <>
                        <rect x={badgeX} y={-ASC - 1} width={LSVP_BADGE_W} height={ASC + DESC + 2} rx="2" fill="#D4B069" />
                        <text
                          x={badgeX + LSVP_BADGE_W / 2}
                          y={-ASC - 1 + (ASC + DESC + 2) / 2}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          className={cls.badge}
                        >
                          LSVP
                        </text>
                      </>
                    )}
                  </motion.g>
                </motion.g>
              );
            })}

          {/* Markers: provider logos in provider-coloured rings. */}
          {d.pts.map((p) => {
            const color = PROVIDER_COLOR[p.provider];
            const on = active === p.key;
            return (
              <motion.g
                key={p.key}
                initial={{ opacity: 0, x: p.cx, y: p.cy }}
                animate={
                  phase >= 1
                    ? { opacity: ptsDimmed(p.key) ? 0.35 : 1, x: p.cx, y: p.cy }
                    : { opacity: 0, x: p.cx, y: p.cy }
                }
                transition={{
                  x: { duration: 0.7, ease: EASE_IN_OUT },
                  y: { duration: 0.7, ease: EASE_IN_OUT },
                  opacity: { duration: phase === 1 ? 0.3 : 0.15, ease: EASE },
                }}
                className={cls.marker}
                onMouseEnter={() => setActive(p.key)}
                onMouseLeave={() => setActive(null)}
                onClick={() => setActive((a) => (a === p.key ? null : p.key))}
              >
                <circle r={on ? 9 : 7.5} fill={color} stroke="#fff" strokeWidth={on ? 2 : 1.25} />
                <circle r={on ? 6.5 : 5.25} fill="#fff" pointerEvents="none" />
                {LOGO[p.provider] && <image
                  href={`/benchmarks-bio/logos/${LOGO[p.provider]}`}
                  x={on ? -5 : -4}
                  y={on ? -5 : -4}
                  width={on ? 10 : 8}
                  height={on ? 10 : 8}
                  preserveAspectRatio="xMidYMid meet"
                  pointerEvents="none"
                />}
              </motion.g>
            );
          })}

          {hovered &&
            (() => {
              const w = hovered.lsvp ? 288 : 246;
              const h = hovered.lsvp ? 240 : 144;
              const tx = Math.max(8, Math.min(1000 - w - 8, hovered.cx + w + 12 > 992 ? hovered.cx - w - 12 : hovered.cx + 12));
              const ty = Math.min(560 - h - 8, Math.max(8, hovered.cy - (hovered.lsvp ? 82 : 42)));
              return (
                <foreignObject x={tx} y={ty} width={w} height={h} pointerEvents="none">
                  <div role="tooltip" className={cls.tip}>
                    <div className={cls.tipTitle}>
                      <span className={cls.tipDot} style={{ background: PROVIDER_COLOR[hovered.provider] }} />
                      {hovered.name} ({hovered.harness})
                    </div>
                    <div className={cls.muted}>Pass rate: {hovered.pass.toFixed(1)}%</div>
                    <div className={cls.muted}>
                      {d.xLabel}: {hovered.xText}
                    </div>
                    {hovered.lsvp && (
                      <div className={`${cls.muted} ${cls.tipNote}`}>
                        <span className={cls.lsvp}>LSVP</span>
                        <span>{LSVP_NOTE}</span>
                      </div>
                    )}
                  </div>
                </foreignObject>
              );
            })()}
        </svg>
      </div>

      {cursor.element}
    </div>
  );
}
