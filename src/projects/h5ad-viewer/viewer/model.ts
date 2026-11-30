// The viewer's AnnData, loaded from a packed dataset (format v2):
//  - "xenium-breast": 10x Xenium FFPE human breast cancer, a ~53k-cell crop with
//    its aligned H&E (scripts/convert_xenium.py), CC BY 4.0 — the public default.
//  - "mouse-brain": 10x Visium H&E coronal mouse brain via squidpy
//    (scripts/convert_squidpy.py), CC BY 4.0.
//  - "ovary": the plot the console rendered for the ovary notebook
//    (scripts/pack-real.mjs + migrate-ovary-v2.mjs).
// Mutations mirror mutate_obs in lplots/h5/h5ad.

/** The console's default categorical palette ("Stallion"). */
export const STALLION = [
  "#C33530", "#282E66", "#43884A", "#7E2F8A", "#E48341", "#FAE64D", "#8E9ECD", "#B570A8", "#E0C3DA", "#9FD3E2",
  "#96C56C", "#E38180", "#9584B9", "#C25434", "#63B9A8", "#694D99", "#33707A", "#731F1C", "#D0A970", "#3D3D3D",
];

/** For new categories once every Stallion colour is taken (design change, Nathan 2026-11-29: the
 *  console wraps round to Stallion's first colour, so a 21st category came out the same red as
 *  the 1st). Distinct from Stallion and from each other. */
const EXTRA = ["#1A9BD7", "#00A087", "#F39B7F", "#8491B4", "#B09C85", "#7E6148"];

/** The console's default continuous palette ("Solar Extra"). */
export const SOLAR_EXTRA = [
  "#313695", "#4a7bb7", "#80b7d6", "#bde2ee", "#eef8df", "#feeea5", "#fdbf71", "#f67b4a", "#da372a", "#a50026",
];

export const NULL_LABEL = "Null";

export interface CategoryRow {
  label: string;
  /** Full-dataset count, as the sidebar shows it. */
  count: number;
  color: string;
}

export interface CategoricalObs {
  kind: "categorical";
  /** Category label per code. */
  categories: string[];
  /** Plot color per code. */
  colors: string[];
  /** Code per plotted cell (-1 when the column has no data for this view). */
  codes: Int16Array;
  rows: CategoryRow[];
}

export interface ContinuousObs {
  kind: "continuous";
  values: Float32Array | null;
  min: number;
  max: number;
}

export type Obs = CategoricalObs | ContinuousObs;

export interface ImageControls {
  visible: boolean;
  /** Percent. */
  opacity: number;
  /** Percent. */
  scale: number;
  x: number;
  y: number;
  /** Degrees. */
  rotation: number;
}

export interface ImageLayer {
  name: string;
  /** Image URL (resolved by the loader). */
  src: string;
  /** Data-space center and edge of the (square) image, as the controls' initial values place it. */
  x: number;
  y: number;
  size: number;
  controls: ImageControls;
}

export interface Range2 {
  x: [number, number];
  y: [number, number];
}

export interface ObsmLayout {
  key: string;
  /** Raw data coordinates (Plotly x/y, y up). */
  x: Float32Array;
  y: Float32Array;
  /** Plotly's autorange for the console's default 639 × 661 plot. */
  autorange: Range2;
  image?: ImageLayer;
}

export interface AnnData {
  n: number;
  totals: { cells: number; genes: number };
  obsm: ObsmLayout[];
  obs: Map<string, Obs>;
  categoricalOrder: string[];
  continuousOrder: string[];
  /** Continuous columns shown under "Genes of Interest". */
  genes: string[];
  initialColorBy: string;
  initial: { expanded: string[]; hidden: Record<string, string[]>; sections: Record<string, boolean> };
  marker: { size: number; opacity: number; unselectedOpacity: number };
  credit?: string;
}

/**
 * A quantized numeric column (format v3, written by scripts/quantize-h5ad-datasets.mjs):
 * base64 u8/u16 codes, value = min + code × step, top code = NaN.
 */
interface QuantizedColumn {
  q: "u8" | "u16";
  min: number;
  max: number;
  step: number;
  data: string;
}

/** v2 columns are base64 float32; v3 columns are quantized. */
type PackedColumn = string | QuantizedColumn;

interface PackedObs {
  key: string;
  kind: "categorical" | "continuous";
  categories?: string[];
  colors?: Record<string, string>;
  rows?: { label: string; count: number; color: string | null }[];
  codes?: string;
  values?: PackedColumn;
}

interface Packed {
  version: 2 | 3;
  n: number;
  totals: { cells: number; genes: number };
  obsm: {
    key: string;
    x: PackedColumn;
    y: PackedColumn;
    autorange: Range2;
    image?: { name: string; x: number; y: number; size: number; controls: ImageControls };
  }[];
  marker: { size: number; opacity: number; unselectedOpacity?: number };
  colorBy: string;
  categoricalOrder: string[];
  continuousOrder: string[];
  genes?: string[];
  initial?: { expanded?: string[]; hidden?: Record<string, string[]>; sections?: Record<string, boolean> };
  credit?: string;
  obs: PackedObs[];
}

function decode<T>(b64: string, Ctor: new (buf: ArrayBuffer) => T): T {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Ctor(bytes.buffer);
}

function decodeColumn(col: PackedColumn): Float32Array {
  if (typeof col === "string") return decode(col, Float32Array);
  const codes = col.q === "u8" ? decode(col.data, Uint8Array) : decode(col.data, Uint16Array);
  const nan = col.q === "u8" ? 0xff : 0xffff;
  const out = new Float32Array(codes.length);
  for (let i = 0; i < codes.length; i++) out[i] = codes[i] === nan ? NaN : col.min + codes[i] * col.step;
  return out;
}

const rgbToHex = (c: string) => {
  if (c.startsWith("#")) return c.toUpperCase();
  const m = c.match(/\d+/g);
  if (!m) return c;
  return "#" + m.slice(0, 3).map((v) => Number(v).toString(16).padStart(2, "0")).join("").toUpperCase();
};

export function fromPacked(p: Packed, imageSrc: string): AnnData {
  const obs = new Map<string, Obs>();
  for (const o of p.obs) {
    if (o.kind === "categorical") {
      const categories = o.categories!;
      const codes = Int16Array.from(decode(o.codes!, Uint8Array));
      obs.set(o.key, {
        kind: "categorical",
        categories,
        colors: categories.map((c) => o.colors![c]),
        codes,
        // The console colors categories Stallion[rank by count]; rows that were
        // hidden when exported came without a swatch, so derive theirs the same way.
        rows: o.rows!.map((r, i) => ({ label: r.label, count: r.count, color: r.color ? rgbToHex(r.color) : STALLION[i % STALLION.length] })),
      });
    } else {
      const values = decodeColumn(o.values!);
      let min = Infinity;
      let max = -Infinity;
      for (const v of values) {
        if (!Number.isFinite(v)) continue;
        if (v < min) min = v;
        if (v > max) max = v;
      }
      obs.set(o.key, { kind: "continuous", values, min, max });
    }
  }
  // Columns the sidebar lists but that weren't exported: listed, not colorable.
  for (const key of p.categoricalOrder)
    if (!obs.has(key))
      obs.set(key, { kind: "categorical", categories: [], colors: [], codes: new Int16Array(p.n).fill(-1), rows: [] });
  for (const key of [...p.continuousOrder, ...(p.genes ?? [])])
    if (!obs.has(key)) obs.set(key, { kind: "continuous", values: null, min: 0, max: 1 });

  return {
    n: p.n,
    totals: p.totals,
    obsm: p.obsm.map((o) => ({
      key: o.key,
      x: decodeColumn(o.x),
      y: decodeColumn(o.y),
      autorange: o.autorange,
      image: o.image && { ...o.image, src: imageSrc },
    })),
    obs,
    categoricalOrder: p.categoricalOrder,
    continuousOrder: p.continuousOrder,
    genes: p.genes ?? [],
    initialColorBy: p.colorBy,
    initial: { expanded: p.initial?.expanded ?? [], hidden: p.initial?.hidden ?? {}, sections: p.initial?.sections ?? {} },
    credit: p.credit,
    // Plotly's default unselected opacity is 0.2 × marker opacity (0.16 here).
    marker: { ...p.marker, unselectedOpacity: p.marker.unselectedOpacity ?? p.marker.opacity * 0.2 },
  };
}

type Asset = string | { src: string };
const url = (m: { default: Asset }) => (typeof m.default === "string" ? m.default : m.default.src);

/** Bundled datasets, each split into its own lazy chunk. */
const DATASETS = {
  "xenium-breast": () =>
    Promise.all([import("./real/xenium-breast/dataset.json"), import("./real/xenium-breast/tissue.webp")]),
  "mouse-brain": () => Promise.all([import("./real/mouse-brain/dataset.json"), import("./real/mouse-brain/tissue.webp")]),
  ovary: () => Promise.all([import("./real/ovary/dataset.json"), import("./real/ovary/tissue.webp")]),
} as const;

export type DatasetName = keyof typeof DATASETS;

const cache = new Map<DatasetName, Promise<AnnData>>();
export function loadAnnData(name: DatasetName = "xenium-breast"): Promise<AnnData> {
  let p = cache.get(name);
  if (!p) {
    p = DATASETS[name]().then(([data, img]) => {
      const json = ((data as { default?: unknown }).default ?? data) as Packed;
      return fromPacked(json, url(img as { default: Asset }));
    });
    cache.set(name, p);
  }
  return p;
}

// ---------------------------------------------------------------- queries ---

export const colorable = (o: Obs | undefined) =>
  !!o && (o.kind === "categorical" ? o.categories.length > 0 : o.values != null);

export function hexToRgb(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

const RAMP = SOLAR_EXTRA.map(hexToRgb);

export interface Range {
  lo: number;
  hi: number;
}

/** Per-cell colors; `clamp` narrows the continuous color range (console ColorScale clamp). */
export function colorsFor(ad: AnnData, key: string, clamp?: Range | null): Float32Array {
  const out = new Float32Array(ad.n * 3).fill(200);
  const o = ad.obs.get(key);
  if (!o || !colorable(o)) return out;
  if (o.kind === "categorical") {
    const rgb = o.colors.map(hexToRgb);
    for (let i = 0; i < ad.n; i++) if (o.codes[i] >= 0) out.set(rgb[o.codes[i]], i * 3);
    return out;
  }
  const lo = clamp?.lo ?? o.min;
  const span = (clamp?.hi ?? o.max) - lo || 1;
  for (let i = 0; i < ad.n; i++) {
    const v = o.values![i];
    if (!Number.isFinite(v)) continue;
    const x = Math.min(0.9999, Math.max(0, (v - lo) / span)) * (RAMP.length - 1);
    const k = Math.floor(x);
    const f = x - k;
    const a = RAMP[k];
    const b = RAMP[k + 1];
    out[i * 3] = a[0] + (b[0] - a[0]) * f;
    out[i * 3 + 1] = a[1] + (b[1] - a[1]) * f;
    out[i * 3 + 2] = a[2] + (b[2] - a[2]) * f;
  }
  return out;
}

/** Samples the Solar Extra ramp at t ∈ [0, 1] as a CSS color. */
export function rampColor(t: number): string {
  const x = Math.min(0.9999, Math.max(0, t)) * (RAMP.length - 1);
  const k = Math.floor(x);
  const f = x - k;
  const [a, b] = [RAMP[k], RAMP[k + 1]];
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)}, ${Math.round(a[1] + (b[1] - a[1]) * f)}, ${Math.round(a[2] + (b[2] - a[2]) * f)})`;
}

/**
 * hidden: obs key → hidden labels; ranges: continuous obs key → kept range.
 * Returns 1 for plotted cells that pass every filter.
 */
export function filterMask(
  ad: AnnData,
  hidden: Map<string, Set<string>>,
  ranges: Map<string, Range> = new Map(),
): Uint8Array {
  const mask = new Uint8Array(ad.n).fill(1);
  for (const [key, r] of ranges) {
    const o = ad.obs.get(key);
    if (!o || o.kind !== "continuous" || !o.values) continue;
    for (let i = 0; i < ad.n; i++) {
      const v = o.values[i];
      if (!(v >= r.lo && v <= r.hi)) mask[i] = 0;
    }
  }
  for (const [key, labels] of hidden) {
    const o = ad.obs.get(key);
    if (!o || o.kind !== "categorical" || labels.size === 0) continue;
    const hiddenCodes = new Set(o.categories.flatMap((c, i) => (labels.has(c) ? [i] : [])));
    for (let i = 0; i < ad.n; i++) if (hiddenCodes.has(o.codes[i])) mask[i] = 0;
  }
  return mask;
}

// -------------------------------------------------------------- mutations ---

/**
 * Writes `value` into obs[key] for the selected cells, creating the column
 * and/or category as needed (mutate_obs_by_lasso). `null` writes Null.
 */
export function addCells(ad: AnnData, key: string, value: string | null, selected: Uint8Array): AnnData {
  const label = value ?? NULL_LABEL;
  const prev = ad.obs.get(key);
  const isNew = !prev || prev.kind !== "categorical" || prev.categories.length === 0;
  const col: CategoricalObs = isNew
    ? {
        kind: "categorical",
        categories: [NULL_LABEL],
        colors: [STALLION[0]],
        codes: new Int16Array(ad.n).fill(0),
        rows: [{ label: NULL_LABEL, count: ad.totals.cells, color: STALLION[0] }],
      }
    : {
        ...(prev as CategoricalObs),
        categories: [...(prev as CategoricalObs).categories],
        colors: [...(prev as CategoricalObs).colors],
        codes: (prev as CategoricalObs).codes.slice(),
        rows: (prev as CategoricalObs).rows.map((r) => ({ ...r })),
      };

  let code = col.categories.indexOf(label);
  if (code < 0) {
    const used = new Set([...col.colors, ...col.rows.map((r) => r.color)].map((c) => c.toUpperCase()));
    const color =
      STALLION.find((c) => !used.has(c)) ?? EXTRA.find((c) => !used.has(c)) ?? STALLION[col.categories.length % STALLION.length];
    col.categories.push(label);
    col.colors.push(color);
    code = col.categories.length - 1;
  }
  const rowOf = (l: string) => {
    let r = col.rows.find((x) => x.label === l);
    if (!r) col.rows.push((r = { label: l, count: 0, color: col.colors[col.categories.indexOf(l)] }));
    return r;
  };
  for (let i = 0; i < ad.n; i++) {
    if (!selected[i] || col.codes[i] === code) continue;
    if (col.codes[i] >= 0) rowOf(col.categories[col.codes[i]]).count--;
    rowOf(label).count++;
    col.codes[i] = code;
  }
  col.rows = col.rows.filter((r) => r.count > 0).sort((a, b) => b.count - a.count);
  // Design change (Nathan, 2026-11-29): every category keeps its colour when counts change (live,
  // the console recolours by rank, so an edit that moves one category past another swaps their
  // colours across the whole plot). Only a new category takes a colour: the next free one, above.

  const obs = new Map(ad.obs);
  obs.set(key, col);
  const categoricalOrder = ad.categoricalOrder.includes(key) ? ad.categoricalOrder : [...ad.categoricalOrder, key];
  return { ...ad, obs, categoricalOrder };
}

// ------------------------------------------------- obs menu operations ---
// The "…" menus in the sidebar (obsTree / categoricalItem in the console).

const renameIn = (list: string[], from: string, to: string) => list.map((k) => (k === from ? to : k));

/** Rename an obs column, keeping its place in the sidebar. */
export function renameObs(ad: AnnData, from: string, to: string): AnnData {
  if (!to || to === from || ad.obs.has(to)) return ad;
  const obs = new Map<string, Obs>();
  for (const [k, v] of ad.obs) obs.set(k === from ? to : k, v);
  return {
    ...ad,
    obs,
    categoricalOrder: renameIn(ad.categoricalOrder, from, to),
    continuousOrder: renameIn(ad.continuousOrder, from, to),
    genes: renameIn(ad.genes, from, to),
  };
}

/** Remove an obs column (del adata.obs[key]). */
export function dropObs(ad: AnnData, key: string): AnnData {
  const obs = new Map(ad.obs);
  obs.delete(key);
  const drop = (l: string[]) => l.filter((k) => k !== key);
  return { ...ad, obs, categoricalOrder: drop(ad.categoricalOrder), continuousOrder: drop(ad.continuousOrder), genes: drop(ad.genes) };
}

/**
 * Remap one category to another label (mutate_obs_by_value): renames it, or
 * merges it into an existing category. Mapping to NULL_LABEL is "Set to Null".
 */
export function remapCategory(ad: AnnData, key: string, from: string, to: string): AnnData {
  const prev = ad.obs.get(key);
  if (!prev || prev.kind !== "categorical" || !to || to === from) return ad;
  const col: CategoricalObs = {
    ...prev,
    categories: [...prev.categories],
    colors: [...prev.colors],
    codes: prev.codes.slice(),
    rows: prev.rows.map((r) => ({ ...r })),
  };
  const fromCode = col.categories.indexOf(from);
  let toCode = col.categories.indexOf(to);
  if (fromCode >= 0) {
    if (toCode < 0) {
      // Pure rename keeps the code.
      col.categories[fromCode] = to;
      toCode = fromCode;
    } else for (let i = 0; i < ad.n; i++) if (col.codes[i] === fromCode) col.codes[i] = toCode;
  }
  const src = col.rows.find((r) => r.label === from);
  const dst = col.rows.find((r) => r.label === to);
  if (src && dst) {
    dst.count += src.count;
    col.rows = col.rows.filter((r) => r !== src);
  } else if (src) src.label = to;
  col.rows.sort((a, b) => b.count - a.count);
  // Colours stay with their categories (see addCells); the merged-in row keeps its own.
  col.colors = col.categories.map((c) => col.rows.find((r) => r.label === c)?.color ?? STALLION[0]);
  const obs = new Map(ad.obs);
  obs.set(key, col);
  return { ...ad, obs };
}

export type CategorySort = "cellCount" | "alphabetically";

export function sortRows(rows: CategoryRow[], mode: CategorySort): CategoryRow[] {
  if (mode === "cellCount") return rows;
  return [...rows].sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
}

/**
 * Coloring palette override: a categorical obs colored with the continuous
 * ramp (by rank), or a continuous obs colored categorically (10 quantile bins).
 */
export function colorsWithPalette(ad: AnnData, key: string, palette: "continuous" | "categorical", clamp?: Range | null): Float32Array {
  const o = ad.obs.get(key);
  if (!o || !colorable(o)) return colorsFor(ad, key, clamp);
  const out = new Float32Array(ad.n * 3).fill(200);
  if (o.kind === "categorical" && palette === "continuous") {
    const rank = new Map(o.rows.map((r, i) => [r.label, o.rows.length > 1 ? i / (o.rows.length - 1) : 0]));
    const rgb = o.categories.map((c) => rampColor(rank.get(c) ?? 0).match(/\d+/g)!.map(Number));
    for (let i = 0; i < ad.n; i++) if (o.codes[i] >= 0) out.set(rgb[o.codes[i]], i * 3);
    return out;
  }
  if (o.kind === "continuous" && palette === "categorical") {
    const v = o.values!;
    const sorted = Array.from(v).filter(Number.isFinite).sort((a, b) => a - b);
    const edges = Array.from({ length: 9 }, (_, k) => sorted[Math.floor(((k + 1) / 10) * (sorted.length - 1))]);
    const rgb = STALLION.slice(0, 10).map(hexToRgb);
    for (let i = 0; i < ad.n; i++) {
      if (!Number.isFinite(v[i])) continue;
      let b = 0;
      while (b < 9 && v[i] > edges[b]) b++;
      out.set(rgb[b], i * 3);
    }
    return out;
  }
  return colorsFor(ad, key, clamp);
}
