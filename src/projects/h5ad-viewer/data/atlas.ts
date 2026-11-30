// Synthetic single-cell atlas used by every animation.
//
// Each cell has two layouts (spatial tissue section + UMAP embedding) in a
// shared [-1, 1] space, a broad cell type, a leiden cluster, and one
// continuous "gene" value. Generation is seeded so the picture is identical
// on every render (and between SSR and the client).

export type Vec2Array = Float32Array; // [x0, y0, x1, y1, ...]

export interface CellType {
  name: string;
  color: string;
}

// Colors come from the console's default categorical palette ("Stallion").
export const CELL_TYPES: CellType[] = [
  { name: "Granulosa", color: "#282E66" },
  { name: "Theca", color: "#C33530" },
  { name: "Stroma", color: "#7E2F8A" },
  { name: "Oocyte", color: "#FAE64D" },
  { name: "Endothelial", color: "#43884A" },
  { name: "Immune", color: "#E48341" },
];

export const GRANULOSA = 0;
export const THECA = 1;
export const STROMA = 2;
export const OOCYTE = 3;
export const ENDOTHELIAL = 4;
export const IMMUNE = 5;

/** Stallion, in palette order. */
export const LEIDEN_COLORS = [
  "#C33530",
  "#282E66",
  "#43884A",
  "#7E2F8A",
  "#E48341",
  "#FAE64D",
  "#8E9ECD",
  "#B570A8",
  "#E0C3DA",
];

/** A new category takes the next Stallion color after the six cell types. */
export const ANNOTATION_COLOR = "#8E9ECD";

export interface Follicle {
  cx: number;
  cy: number;
  r: number;
  antral: boolean;
}

export interface Atlas {
  n: number;
  spatial: Vec2Array;
  umap: Vec2Array;
  cellType: Uint8Array;
  leiden: Uint8Array;
  /** 0..1 expression of a granulosa marker (think Amh). */
  expr: Float32Array;
  /** Follicle index for follicle cells, -1 otherwise. */
  follicle: Int16Array;
  follicles: Follicle[];
}

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number) {
  const u = Math.max(rand(), 1e-9);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Lumpy ovary outline radius at angle θ (ellipse × low-frequency wobble). */
function boundary(theta: number) {
  const wobble =
    1 +
    0.07 * Math.sin(3 * theta + 0.6) +
    0.05 * Math.sin(5 * theta + 2.1) +
    0.035 * Math.sin(8 * theta + 0.3);
  const rx = 0.86;
  const ry = 0.7;
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return (wobble * rx * ry) / Math.sqrt((ry * c) ** 2 + (rx * s) ** 2);
}

function insideTissue(x: number, y: number) {
  return Math.hypot(x, y) < boundary(Math.atan2(y, x));
}

/** Two sinuous vessels running through the stroma. */
function vesselDistance(x: number, y: number) {
  const a = Math.abs(y - (0.18 * Math.sin(3.2 * x + 0.4) - 0.05));
  const b = Math.abs(x - (0.16 * Math.sin(4 * y + 1.3) + 0.12));
  return Math.min(a, b);
}

function placeFollicles(rand: () => number): Follicle[] {
  const out: Follicle[] = [];
  const sizes = [0.21, 0.19, 0.17, 0.15, 0.14, 0.12, 0.11, 0.1, 0.09, 0.085, 0.08, 0.075, 0.07];
  for (const r of sizes) {
    for (let attempt = 0; attempt < 400; attempt++) {
      const cx = (rand() * 2 - 1) * 0.8;
      const cy = (rand() * 2 - 1) * 0.65;
      const margin = Math.hypot(cx, cy) + r * 1.05;
      if (margin > boundary(Math.atan2(cy, cx))) continue;
      if (out.some((f) => Math.hypot(f.cx - cx, f.cy - cy) < f.r + r + 0.025)) continue;
      out.push({ cx, cy, r, antral: r > 0.13 });
      break;
    }
  }
  return out;
}

// UMAP sub-cluster centers per leiden id, and which cell type owns it.
const UMAP_CENTERS: { x: number; y: number; sx: number; sy: number; rot: number }[] = [
  { x: -0.52, y: 0.38, sx: 0.13, sy: 0.07, rot: 0.5 }, // 0 granulosa a
  { x: -0.3, y: 0.18, sx: 0.12, sy: 0.07, rot: -0.3 }, // 1 granulosa b
  { x: -0.6, y: 0.05, sx: 0.09, sy: 0.06, rot: 1.1 }, // 2 granulosa c
  { x: 0.38, y: 0.5, sx: 0.12, sy: 0.06, rot: 0.2 }, // 3 theca
  { x: 0.28, y: -0.22, sx: 0.16, sy: 0.08, rot: -0.6 }, // 4 stroma a
  { x: 0.58, y: -0.36, sx: 0.11, sy: 0.08, rot: 0.4 }, // 5 stroma b
  { x: -0.38, y: -0.6, sx: 0.05, sy: 0.04, rot: 0 }, // 6 oocyte
  { x: 0.76, y: 0.12, sx: 0.06, sy: 0.1, rot: 0.2 }, // 7 endothelial
  { x: -0.02, y: -0.72, sx: 0.08, sy: 0.05, rot: -0.2 }, // 8 immune
];

export function makeAtlas(n = 9000, seed = 11): Atlas {
  const rand = mulberry32(seed);
  const follicles = placeFollicles(rand);

  const spatial = new Float32Array(n * 2);
  const umap = new Float32Array(n * 2);
  const cellType = new Uint8Array(n);
  const leiden = new Uint8Array(n);
  const expr = new Float32Array(n);
  const follicle = new Int16Array(n);

  let i = 0;
  let guard = 0;
  while (i < n && guard++ < n * 60) {
    // Slightly oversample the rim so the outline reads crisply.
    let x = rand() * 2 - 1;
    let y = rand() * 2 - 1;
    if (!insideTissue(x, y)) {
      // Scattered debris just outside the tissue edge, like a real section.
      if (rand() < 0.004 && Math.hypot(x, y) < boundary(Math.atan2(y, x)) + 0.06) {
        // keep as stroma/immune
      } else continue;
    }

    let type = STROMA;
    let fIdx = -1;
    let ringPos = 0;
    for (let f = 0; f < follicles.length; f++) {
      const fo = follicles[f];
      const d = Math.hypot(x - fo.cx, y - fo.cy) / fo.r;
      if (d >= 1.12) continue;
      fIdx = f;
      ringPos = d;
      if (d < 0.2 && (!fo.antral || rand() < 0.5)) type = OOCYTE;
      else if (fo.antral && d < 0.6) type = -1; // antrum: fluid, almost no cells
      else if (d < 0.9) type = GRANULOSA;
      else type = THECA;
      break;
    }

    if (type === -1) {
      if (rand() > 0.025) continue;
      type = GRANULOSA;
    }
    if (type === STROMA) {
      if (rand() > 0.62) continue;
      if (vesselDistance(x, y) < 0.022) type = ENDOTHELIAL;
      else if (rand() < 0.05) type = IMMUNE;
    }

    spatial[i * 2] = x;
    spatial[i * 2 + 1] = y;
    cellType[i] = type;
    follicle[i] = type === GRANULOSA || type === THECA || type === OOCYTE ? fIdx : -1;

    let cl: number;
    switch (type) {
      case GRANULOSA:
        cl = fIdx < 0 ? 1 : follicles[fIdx].antral ? 0 : fIdx % 2 === 0 ? 1 : 2;
        break;
      case THECA:
        cl = 3;
        break;
      case OOCYTE:
        cl = 6;
        break;
      case ENDOTHELIAL:
        cl = 7;
        break;
      case IMMUNE:
        cl = 8;
        break;
      default:
        cl = x + 0.2 * y > 0.05 ? 5 : 4;
    }
    leiden[i] = cl;

    const c = UMAP_CENTERS[cl];
    // Elongate along ring position so neighbouring tissue stays near in UMAP.
    const gx = gaussian(rand) * c.sx + (type === GRANULOSA ? (ringPos - 0.75) * 0.18 : 0);
    const gy = gaussian(rand) * c.sy;
    const cr = Math.cos(c.rot);
    const sr = Math.sin(c.rot);
    umap[i * 2] = c.x + gx * cr - gy * sr;
    umap[i * 2 + 1] = c.y + gx * sr + gy * cr;

    let e = 0.04 + rand() * 0.08;
    if (type === GRANULOSA) {
      const small = fIdx >= 0 && !follicles[fIdx].antral;
      e = (small ? 0.75 : 0.45) + rand() * 0.25 - (ringPos - 0.6) * 0.3;
    } else if (type === THECA) e = 0.12 + rand() * 0.15;
    expr[i] = Math.min(1, Math.max(0, e));
    i++;
  }

  return { n: i, spatial, umap, cellType, leiden, expr, follicle, follicles };
}

// ---------------------------------------------------------------- colors ---

export type RGB = [number, number, number];

export function hexToRgb(hex: string): RGB {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

/** The console's default continuous palette ("Solar Extra"). */
const RAMP: RGB[] = [
  "#313695",
  "#4a7bb7",
  "#80b7d6",
  "#bde2ee",
  "#eef8df",
  "#feeea5",
  "#fdbf71",
  "#f67b4a",
  "#da372a",
  "#a50026",
].map(hexToRgb);

export function ramp(t: number): RGB {
  const x = Math.min(0.9999, Math.max(0, t)) * (RAMP.length - 1);
  const k = Math.floor(x);
  const f = x - k;
  const a = RAMP[k];
  const b = RAMP[k + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

export type ColorBy = "cellType" | "leiden" | "expr";

/** Packs per-cell RGB (0–255) for a color-by choice. */
export function colorsFor(atlas: Atlas, by: ColorBy): Float32Array {
  const out = new Float32Array(atlas.n * 3);
  const types = CELL_TYPES.map((t) => hexToRgb(t.color));
  const clusters = LEIDEN_COLORS.map(hexToRgb);
  for (let i = 0; i < atlas.n; i++) {
    const c =
      by === "cellType" ? types[atlas.cellType[i]] : by === "leiden" ? clusters[atlas.leiden[i]] : ramp(atlas.expr[i]);
    out[i * 3] = c[0];
    out[i * 3 + 1] = c[1];
    out[i * 3 + 2] = c[2];
  }
  return out;
}

export function countBy(values: Uint8Array, k: number, mask?: Uint8Array): number[] {
  const out = new Array<number>(k).fill(0);
  for (let i = 0; i < values.length; i++) if (!mask || mask[i]) out[values[i]]++;
  return out;
}

// ----------------------------------------------------------------- lasso ---

export function pointInPolygon(x: number, y: number, poly: [number, number][]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Same rule the h5ad runtime uses: polygon contains the cell's embedding coords. */
export function lassoMask(positions: Vec2Array, n: number, poly: [number, number][]): Uint8Array {
  const mask = new Uint8Array(n);
  for (let i = 0; i < n; i++) mask[i] = pointInPolygon(positions[i * 2], positions[i * 2 + 1], poly) ? 1 : 0;
  return mask;
}

/** A hand-drawn-looking lasso around a follicle (wobbly ring, open → closed). */
export function lassoAround(f: Follicle, seed = 3, points = 22): [number, number][] {
  const rand = mulberry32(seed);
  const out: [number, number][] = [];
  for (let k = 0; k < points; k++) {
    const t = (k / points) * Math.PI * 2 - Math.PI * 0.7;
    const r = f.r * (1.22 + (rand() - 0.5) * 0.14);
    out.push([f.cx + Math.cos(t) * r * 1.04, f.cy + Math.sin(t) * r * 0.96]);
  }
  return out;
}

// ---------------------------------------------------------------- shared ---

let shared: Atlas | null = null;
/** One atlas for every scene so the same cells appear throughout the page. */
export function getAtlas(): Atlas {
  return (shared ??= makeAtlas());
}

/**
 * The animations draw ~9k cells; the real dataset had 121,536. Displayed
 * counts are scaled so the numbers read like the product did.
 */
export const DISPLAY_CELLS = 121_536;
export const DISPLAY_GENES = 2_537;
export const displayCount = (count: number, atlas: Atlas = getAtlas()) =>
  Math.round((count * DISPLAY_CELLS) / atlas.n);
