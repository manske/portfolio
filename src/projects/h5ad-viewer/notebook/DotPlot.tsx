"use client";

import * as React from "react";
import { motion } from "framer-motion";

import { CELL_TYPES } from "../data/atlas";
import { NEW_CATEGORY } from "../data/annotation";
import { useReducedMotion } from "../engine/timeline";

// The figure `sc.pl.dotplot(adata, MARKERS, groupby="cell_type")` draws, redrawn
// as SVG in scanpy's default style: dot size = fraction of cells in the group that
// express the gene, dot color = mean expression (matplotlib "Reds"), legends right.
//
// The atlas is synthetic, so these numbers are illustrative. They follow the known
// biology of mouse ovarian follicles: all granulosa cells express Fshr and Inha;
// Amh is high in smaller (preantral) follicles and drops in antral ones; Cyp19a1
// and Lhcgr rise in antral (mural) granulosa; theca cells express Cyp17a1 and Lhcgr.

export const MARKERS = ["Fshr", "Inha", "Amh", "Cyp19a1", "Lhcgr", "Cyp17a1"] as const;

/** [fraction expressing, mean expression 0–1] per marker, per group. */
const VALUES: Record<string, [number, number][]> = {
  Granulosa: [[0.82, 0.7], [0.78, 0.62], [0.74, 0.86], [0.3, 0.24], [0.12, 0.1], [0.03, 0.02]],
  Theca: [[0.08, 0.05], [0.15, 0.1], [0.02, 0.02], [0.05, 0.04], [0.55, 0.52], [0.8, 0.9]],
  Stroma: [[0.05, 0.03], [0.06, 0.04], [0.01, 0.01], [0.02, 0.02], [0.12, 0.08], [0.18, 0.12]],
  Oocyte: [[0.03, 0.02], [0.05, 0.03], [0.02, 0.01], [0.02, 0.01], [0.02, 0.01], [0.01, 0.01]],
  Endothelial: [[0.02, 0.01], [0.03, 0.02], [0.01, 0.01], [0.01, 0.01], [0.03, 0.02], [0.02, 0.01]],
  Immune: [[0.02, 0.01], [0.02, 0.01], [0.01, 0.01], [0.01, 0.01], [0.02, 0.01], [0.02, 0.01]],
  [NEW_CATEGORY]: [[0.88, 0.8], [0.9, 0.92], [0.25, 0.2], [0.86, 0.96], [0.72, 0.76], [0.04, 0.03]],
};

// Scanpy keeps the category order, so the new category comes last.
const GROUPS = [...CELL_TYPES.map((t) => t.name), NEW_CATEGORY];

// matplotlib "Reds", sampled at 0, .25, .5, .75, 1.
const REDS = ["#fff5f0", "#fcbba1", "#fb6a4a", "#cb181d", "#67000d"];
function reds(t: number) {
  const x = Math.min(1, Math.max(0, t)) * (REDS.length - 1);
  const i = Math.min(REDS.length - 2, Math.floor(x));
  const f = x - i;
  const a = REDS[i].match(/\w\w/g)!.map((h) => parseInt(h, 16));
  const b = REDS[i + 1].match(/\w\w/g)!.map((h) => parseInt(h, 16));
  return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(",")})`;
}

// Scanpy scales dot area with fraction^1.5, so radius goes with fraction^0.75.
const radius = (frac: number) => 1.5 + 9.5 * Math.pow(frac, 0.75);

const LABEL_W = 132;
const COL = 30;
const ROW = 26;
const TOP = 8;
const PLOT_W = MARKERS.length * COL;
const PLOT_H = GROUPS.length * ROW;
const GENE_H = 58;
const LEGEND_X = LABEL_W + PLOT_W + 36;
const WIDTH = LEGEND_X + 150;
const HEIGHT = TOP + PLOT_H + GENE_H;
const FONT = "'DejaVu Sans', Inter, system-ui, sans-serif";
const TEXT = "#262626";

export function DotPlot({ shown, highlight }: { shown: boolean; highlight: boolean }) {
  const reduced = useReducedMotion();
  const newRow = GROUPS.length - 1;
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      width={WIDTH}
      height={HEIGHT}
      role="img"
      aria-label={`Dot plot of ${MARKERS.join(", ")} across cell types. ${NEW_CATEGORY} expresses Cyp19a1 and Lhcgr strongly and Amh weakly.`}
      style={{ display: "block", fontFamily: FONT, overflow: "visible" }}
    >
      {/* The new category's row: the same soft search-match tint as the counts cell. */}
      <motion.rect
        x={-6}
        y={TOP + newRow * ROW + 1}
        width={LABEL_W + PLOT_W + 6}
        height={ROW - 2}
        rx={3}
        fill="rgb(214, 230, 255)"
        initial={false}
        animate={{ opacity: highlight ? 1 : 0 }}
        transition={{ duration: reduced ? 0 : 0.5, ease: "easeOut" }}
      />

      {GROUPS.map((g, r) => (
        <text key={g} x={LABEL_W - 10} y={TOP + r * ROW + ROW / 2} textAnchor="end" dominantBaseline="central" fontSize={11} fill={TEXT}>
          {g}
        </text>
      ))}

      {/* Axes frame and ticks, like matplotlib's. */}
      <rect x={LABEL_W} y={TOP} width={PLOT_W} height={PLOT_H} fill="none" stroke={TEXT} strokeWidth={0.8} />
      {GROUPS.map((g, r) => (
        <line key={g} x1={LABEL_W - 4} x2={LABEL_W} y1={TOP + r * ROW + ROW / 2} y2={TOP + r * ROW + ROW / 2} stroke={TEXT} strokeWidth={0.8} />
      ))}
      {MARKERS.map((m, c) => {
        const x = LABEL_W + c * COL + COL / 2;
        return (
          <g key={m}>
            <line x1={x} x2={x} y1={TOP + PLOT_H} y2={TOP + PLOT_H + 4} stroke={TEXT} strokeWidth={0.8} />
            <text x={x} y={TOP + PLOT_H + 8} transform={`rotate(-90 ${x} ${TOP + PLOT_H + 8})`} textAnchor="end" dominantBaseline="central" fontSize={11} fill={TEXT}>
              {m}
            </text>
          </g>
        );
      })}

      {GROUPS.map((g, r) =>
        VALUES[g].map(([frac, mean], c) => (
          <motion.circle
            key={`${g}-${c}`}
            cx={LABEL_W + c * COL + COL / 2}
            cy={TOP + r * ROW + ROW / 2}
            r={radius(frac)}
            fill={reds(mean)}
            stroke="#000"
            strokeOpacity={0.55}
            strokeWidth={0.4}
            style={{ transformBox: "fill-box", transformOrigin: "center" }}
            initial={false}
            animate={shown ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
            transition={
              reduced || !shown
                ? { duration: 0 }
                : { duration: 0.35, ease: [0.23, 1, 0.32, 1], delay: 0.1 + c * 0.05 + r * 0.025 }
            }
          />
        )),
      )}

      <Legends />
    </svg>
  );
}

function Legends() {
  const sizes = [0.2, 0.4, 0.6, 0.8, 1];
  const barW = 110;
  return (
    <g fontSize={10} fill={TEXT}>
      <text x={LEGEND_X} y={TOP + 6}>
        <tspan x={LEGEND_X} dy={0}>Fraction of cells</tspan>
        <tspan x={LEGEND_X} dy={12}>in group (%)</tspan>
      </text>
      {sizes.map((s, k) => {
        const x = LEGEND_X + 6 + k * 24;
        return (
          <g key={s}>
            <circle cx={x} cy={TOP + 46} r={radius(s)} fill="#808080" stroke="#000" strokeOpacity={0.55} strokeWidth={0.4} />
            <text x={x} y={TOP + 68} textAnchor="middle" fontSize={9}>
              {Math.round(s * 100)}
            </text>
          </g>
        );
      })}

      <text x={LEGEND_X} y={TOP + 100}>
        <tspan x={LEGEND_X} dy={0}>Mean expression</tspan>
        <tspan x={LEGEND_X} dy={12}>in group</tspan>
      </text>
      <defs>
        <linearGradient id="h5m-reds" x1="0" x2="1" y1="0" y2="0">
          {REDS.map((c, k) => (
            <stop key={c} offset={k / (REDS.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      <rect x={LEGEND_X} y={TOP + 120} width={barW} height={9} fill="url(#h5m-reds)" stroke={TEXT} strokeWidth={0.6} />
      {[0, 0.5, 1].map((t) => (
        <g key={t}>
          <line x1={LEGEND_X + t * barW} x2={LEGEND_X + t * barW} y1={TOP + 129} y2={TOP + 132} stroke={TEXT} strokeWidth={0.6} />
          <text x={LEGEND_X + t * barW} y={TOP + 142} textAnchor="middle" fontSize={9}>
            {t.toFixed(1)}
          </text>
        </g>
      ))}
    </g>
  );
}
