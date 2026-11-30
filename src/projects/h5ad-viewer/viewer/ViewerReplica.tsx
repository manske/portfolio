"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useMotionValue } from "framer-motion";

import "../product/console.css";
import "../product/states.css";

import { pointInPolygon } from "../data/atlas";
import { ScatterCanvas } from "../engine/ScatterCanvas";
import { EXTENT, ScatterEngine } from "../engine/scatterEngine";
import {
  CategoricalItem,
  DropdownMenu,
  DropdownRow,
  DropdownSeparator,
  EllipsisTrigger,
  Section,
  Select,
  TextInput,
  Tooltips,
  TreeItem,
  cx,
} from "../product/components";
import { CategoryMenu, ImageMenu, ObsMenu } from "./menus";
import type { CategoricalObs } from "./model";
import { ContinuousBody } from "../product/histogram";
import { tween, typeText, useScene, type Timeline } from "../engine/timeline";
import { screenScale, useScriptedCursor } from "../ui/cursor";
import * as I from "../product/icons";
import {
  AnnData,
  NULL_LABEL,
  DatasetName,
  ImageControls,
  ObsmLayout,
  Range,
  addCells,
  colorable,
  colorsFor,
  colorsWithPalette,
  remapCategory,
  renameObs,
  sortRows,
  type CategorySort,
  filterMask,
  loadAnnData,
  rampColor,
} from "./model";
import cls from "./ViewerReplica.module.css";

type Tool = "Zoom" | "Pan" | "Lasso Select";

// Console numericFilterOperationOptions / operationSymbol.
type NumericOp = "geq" | "leq" | "g" | "l";
const NUMERIC_OPS: { value: NumericOp; label: string }[] = [
  { value: "geq", label: "Greater than or equal to" },
  { value: "leq", label: "Less than or equal to" },
  { value: "g", label: "Greater than" },
  { value: "l", label: "Less than" },
];
const OP_SYMBOL: Record<NumericOp, string> = { geq: "≥", leq: "≤", g: ">", l: "<" };
const OP_NAME: Record<NumericOp, string> = Object.fromEntries(NUMERIC_OPS.map((o) => [o.value, o.label])) as Record<NumericOp, string>;
const passes = (op: NumericOp, v: number, t: number) =>
  op === "geq" ? v >= t : op === "leq" ? v <= t : op === "g" ? v > t : v < t;
interface GoiFilter {
  id: number;
  keys: string[];
  op: NumericOp;
  value: number;
}

/** Categorical Observations "+" → "Create new obs" (console grabCreateObsDropdownPortalRef). */
function CreateObsForm({
  taken,
  close,
  removed,
  onRestore,
  onCreate,
}: {
  taken: (name: string) => boolean;
  close: () => void;
  removed: string[];
  onRestore: (key: string) => void;
  onCreate: (name: string, dtype: "category" | "bool") => void;
}) {
  const [name, setName] = React.useState("");
  const [dtype, setDtype] = React.useState<"category" | "bool">("category");
  const trimmed = name.trim();
  const exists = trimmed !== "" && taken(trimmed);
  const ok = trimmed !== "" && !exists;
  const create = () => {
    if (!ok) return;
    onCreate(trimmed, dtype);
    close();
  };
  return (
    <>
      <div className="Hm7vBW_dropdown-edit-container">
        <div className="Hm7vBW_dropdown-header">
          <button className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square" aria-label="Close" onClick={close}>
            <I.X />
          </button>
          Create new obs
        </div>
      </div>
      <DropdownSeparator />
      <div className="Hm7vBW_dropdown-edit-container">
        <TextInput value={name} placeholder="Enter obs name..." onChange={setName} onEnter={create} autoFocus />
        <Select
          options={[
            { value: "category" as const, label: "Category" },
            { value: "bool" as const, label: "Boolean" },
          ]}
          value={dtype}
          placeholder="Type"
          onSelect={setDtype}
        />
        {exists && <div className="Hm7vBW_missing-badge Fn2NZa_fontDetail">An obs named “{trimmed}” already exists</div>}
        <button className="lpFpfW_button lpFpfW_primary lpFpfW_tiny Hm7vBW_add-filter-button" disabled={!ok} onClick={create}>
          Create
        </button>
      </div>
      {removed.length > 0 && (
        <>
          <DropdownSeparator>Add back</DropdownSeparator>
          {removed.map((k) => (
            <DropdownRow
              key={k}
              icon={<I.RotateCcw />}
              onClick={() => {
                onRestore(k);
                close();
              }}
            >
              {k}
            </DropdownRow>
          ))}
        </>
      )}
    </>
  );
}

/** Genes of Interest → "Filter by average of genes" (console grabGoiFilterDropdownPortalRef). */
function GoiFilterForm({ genes, close, onAdd }: { genes: string[]; close: () => void; onAdd: (f: Omit<GoiFilter, "id">) => void }) {
  const [keys, setKeys] = React.useState<string[]>([]);
  const [op, setOp] = React.useState<NumericOp>("geq");
  const [text, setText] = React.useState("0");
  const value = parseFloat(text);
  const ok = keys.length > 0 && Number.isFinite(value);
  const add = () => {
    if (!ok) return;
    onAdd({ keys, op, value });
    close();
  };
  return (
    <>
      <div className="Hm7vBW_dropdown-edit-container">
        <div className="Hm7vBW_dropdown-header">
          <button className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square lpFpfW_danger" aria-label="Close" onClick={close}>
            <I.X />
          </button>
          Filter by average of genes
        </div>
      </div>
      <DropdownSeparator />
      <div className="Hm7vBW_dropdown-edit-container">
        <Select
          options={genes.map((g) => ({ value: g, label: g }))}
          value={null}
          values={keys}
          onValuesChange={setKeys}
          placeholder="Select genes to average…"
        />
        <Select options={NUMERIC_OPS} value={op} placeholder="Operation" onSelect={setOp} />
        <TextInput value={text} placeholder="0" onChange={setText} onEnter={add} />
        <button className="lpFpfW_button lpFpfW_primary lpFpfW_tiny Hm7vBW_add-filter-button" disabled={!ok} onClick={add}>
          Add
        </button>
      </div>
    </>
  );
}

const TOOLS: { tool: Tool; label: string; keys: string; icon: React.ReactNode }[] = [
  { tool: "Pan", label: "Pan", keys: "H", icon: <I.Hand /> },
  { tool: "Lasso Select", label: "Lasso select", keys: "L", icon: <I.Lasso /> },
  { tool: "Zoom", label: "Box zoom", keys: "Z", icon: <I.SquareDashedMousePointer /> },
];

/** Plot toolbar button: the console's tiny square link Button. */
function ToolButton({
  label,
  keys,
  active,
  onClick,
  children,
}: {
  label: string;
  /** Shortcut shown as key caps in the tooltip, space-separated alternatives. */
  keys?: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      data-tip={label}
      data-tip-keys={keys}
      aria-keyshortcuts={keys}
      aria-label={label}
      aria-pressed={active}
      className={cx("lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square", active && "lpFpfW_pressed h5m-tool-active")}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
type Pt = [number, number];

const NEW = "__new__";
const SET_NULL = "__null__";

/** The console's viewer cell is 880 × 710 at its default width. */
const ASPECT = "880 / 710";

/** The console's default plot area; datasets store Plotly's autorange for it. */
const PLOT_W = 639;
const PLOT_H = 661;

interface Frame {
  unit: number;
  /** Raw data coords (y up) → engine coords (y down, fitted like Plotly). */
  norm: (x: number, y: number) => Pt;
}

/** Fits an obsm's autorange into the engine's [-EXTENT, EXTENT] space like Plotly frames it. */
function frameFor(layout: ObsmLayout): Frame {
  const { x, y } = layout.autorange;
  const cx = (x[0] + x[1]) / 2;
  const cy = (y[0] + y[1]) / 2;
  const unit = (Math.max((x[1] - x[0]) / PLOT_W, (y[1] - y[0]) / PLOT_H) * Math.min(PLOT_W, PLOT_H)) / 2 / EXTENT;
  return { unit, norm: (px, py) => [(px - cx) / unit, -(py - cy) / unit] };
}

function positionsFor(layout: ObsmLayout, n: number): Float32Array {
  const { norm } = frameFor(layout);
  const p = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) [p[i * 2], p[i * 2 + 1]] = norm(layout.x[i], layout.y[i]);
  return p;
}

interface Selection {
  poly: Pt[];
  mask: Uint8Array;
  count: number;
}

interface AnnotateForm {
  obsKey: string | null;
  category: string | null;
  newObs: string;
  newCat: string;
}
/** The category the replay labels its duct with. */
const DEMO_LABEL = "DCIS_duct_1";

const FORM0: AnnotateForm = { obsKey: null, category: null, newObs: "", newCat: "" };

/** CRC-32 (PNG's), for the pHYs chunk below. */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
const crc32 = (bytes: Uint8Array) => {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

/** Records a resolution in a PNG (a pHYs chunk after IHDR), so layout apps place it at that
 *  dpi instead of the screen's 72. */
function withDpi(png: Uint8Array, dpi: number): Uint8Array {
  const ppm = Math.round(dpi / 0.0254);
  const chunk = new Uint8Array(21);
  const v = new DataView(chunk.buffer);
  v.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  v.setUint32(8, ppm);
  v.setUint32(12, ppm);
  chunk[16] = 1; // unit: metre
  v.setUint32(17, crc32(chunk.subarray(4, 17)));
  const ihdrEnd = 8 + 25; // signature, then IHDR (4 length + 4 type + 13 data + 4 crc)
  const out = new Uint8Array(png.length + chunk.length);
  out.set(png.subarray(0, ihdrEnd), 0);
  out.set(chunk, ihdrEnd);
  out.set(png.subarray(ihdrEnd), ihdrEnd + chunk.length);
  return out;
}

export interface ViewerReplicaProps {
  className?: string;
  /** Max width in px (the console renders it at 880). */
  width?: number;
  /** Bundled dataset; "xenium-breast" (public, CC BY 4.0) by default. */
  dataset?: DatasetName;
  /** Called with the plot's engine once it's ready (e.g. to map data coords to plot pixels). */
  onEngine?: (engine: ScatterEngine) => void;
  /** Scales the dataset's marker size, for embeds where the plot is drawn smaller (default 1). */
  markerScale?: number;
  /** Plays a looping scripted replay (lasso a DCIS duct, label it) instead of taking input: for
   *  phones, where the mouse-driven widget can't be used. */
  demo?: boolean;
  /** Loop the replay (default), or play it once and call onDemoDone (desktop's play button). */
  demoLoop?: boolean;
  onDemoDone?: () => void;
  /** A CSS height in place of the fixed 880:710 shape (e.g. to fit the window); the plot and
   *  the lists fill whatever height it gets. Ignored while full screen. */
  height?: string;
  /** A view for the page to set (a story step): applied whenever its id changes, through the
   *  widget's own state, so the sidebar shows it too and the reader can carry on from there. */
  view?: ViewerView;
  /** Touch screens: the whole widget shows but takes no input, so one finger scrolls the page
   *  and a pinch zooms the screen, wherever it lands (the sidebar too). */
  inert?: boolean;
}

/** What a story step shows: what the cells are coloured by and, per categorical obs, the only
 *  categories left visible (every other category of that obs is hidden). */
export interface ViewerView {
  id: string;
  colorBy: string;
  show?: Record<string, string[]>;
  /** The tissue image under the cells (default on): off, so pale colours read on white. */
  image?: boolean;
}

/**
 * Interactive 1:1 replica of the LatchBio h5ad viewer: lasso, pan, zoom,
 * color-by, category and range filters, embedding switch, the tissue image
 * layer and the Annotate flow, on the console's markup and compiled styles.
 */
export function ViewerReplica(props: ViewerReplicaProps) {
  const [ad, setAd] = React.useState<AnnData | null>(null);
  React.useEffect(() => {
    let live = true;
    setAd(null);
    loadAnnData(props.dataset).then((d) => live && setAd(d));
    return () => {
      live = false;
    };
  }, [props.dataset]);
  return (
    <div className={cx("h5m-product", cls.root, props.className)} style={{ maxWidth: props.width ?? 880 }}>
      <div className="W76ZHq_w-container Fn2NZa_fontDetail">
        {ad ? (
          <Viewer key={props.dataset} initial={ad} onEngine={props.onEngine} markerScale={props.markerScale} demo={props.demo} demoLoop={props.demoLoop} onDemoDone={props.onDemoDone} height={props.height} view={props.view} inert={props.inert} />
        ) : (
          <div className="Hm7vBW_container" style={props.height ? { height: props.height } : { height: "auto", aspectRatio: ASPECT }} />
        )}
      </div>
      {ad?.credit && <p className={cls.credit}>{ad.credit}</p>}
    </div>
  );
}

function Viewer({
  initial,
  onEngine,
  markerScale = 1,
  demo = false,
  demoLoop = true,
  onDemoDone,
  height,
  view,
  inert = false,
}: {
  initial: AnnData;
  onEngine?: (engine: ScatterEngine) => void;
  markerScale?: number;
  demo?: boolean;
  demoLoop?: boolean;
  onDemoDone?: () => void;
  height?: string;
  view?: ViewerView;
  inert?: boolean;
}) {
  const onDemoDoneRef = React.useRef(onDemoDone);
  onDemoDoneRef.current = onDemoDone;
  const [ad, setAd] = React.useState(initial);
  const [obsmOpen, setObsmOpen] = React.useState(false);
  const [colorBy, setColorBy] = React.useState(initial.initialColorBy);
  const spatial = initial.obsm.find((o) => o.image);
  const imageName = spatial?.image?.name;
  const [obsmIdx, setObsmIdx] = React.useState(0);
  const layout = initial.obsm[obsmIdx];
  const [expanded, setExpanded] = React.useState<Set<string>>(
    () => new Set([...initial.initial.expanded, ...(imageName ? [imageName] : [])]),
  );
  const [sections, setSections] = React.useState({
    categorical: true,
    continuous: false,
    genes: true,
    images: true,
    ...initial.initial.sections,
  });
  const [hidden, setHidden] = React.useState<Map<string, Set<string>>>(
    () => new Map(Object.entries(initial.initial.hidden).map(([k, v]) => [k, new Set(v)])),
  );
  // A story step from the page: its colour-by, and only its categories visible.
  const viewId = view?.id;
  const viewRef = React.useRef(view);
  viewRef.current = view;
  React.useEffect(() => {
    const v = viewRef.current;
    if (!v) return;
    setColorBy(v.colorBy);
    const next = new Map<string, Set<string>>();
    for (const [key, labels] of Object.entries(v.show ?? {})) {
      const o = initial.obs.get(key);
      if (o?.kind !== "categorical") continue;
      next.set(key, new Set(o.categories.filter((c) => !labels.includes(c))));
    }
    setHidden(next);
    setImage((im) => (im ? { ...im, visible: v.image ?? true } : im));
    // Open the step's colour-by, so a gene's histogram and colour scale show.
    setExpanded((s) => (s.has(v.colorBy) ? s : new Set(s).add(v.colorBy)));
    // Bring the step's colour-by into view in the sidebar (cell_type, or a gene further down),
    // once the change has rendered. Only the sidebar scrolls, never the page.
    const raf = requestAnimationFrame(() => {
      const root = rootRef.current;
      const list = root?.querySelector<HTMLElement>(".Hm7vBW_scroll-container");
      // The whole item, not its header: the header is sticky, so while its section is scrolled
      // it sits pinned at the top and its position says nothing about where the item starts.
      const item = [...(root?.querySelectorAll<HTMLElement>(".lpG4HW_header-title") ?? [])]
        .find((el) => el.textContent?.trim() === v.colorBy)
        ?.closest<HTMLElement>(".lpG4HW_h5-tree-item");
      if (!list || !item) return;
      const top = item.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop;
      // Less the section header that sticks above it.
      list.scrollTo({ top: Math.max(0, top - 41), behavior: "smooth" });
    });
    return () => cancelAnimationFrame(raf);
  }, [viewId, initial]);
  const [ranges, setRanges] = React.useState<Map<string, Range>>(() => new Map());
  const [clamps, setClamps] = React.useState<Map<string, Range>>(() => new Map());
  const [hoverRange, setHoverRange] = React.useState<{ key: string; range: Range } | null>(null);
  // "…" menu state: per-obs sorting, palette overrides, and obs removed from the sidebar
  // (kept in memory so the section "+" can bring them back).
  const [sorts, setSorts] = React.useState<Map<string, CategorySort>>(() => new Map());
  const [palettes, setPalettes] = React.useState<Map<string, "categorical" | "continuous">>(() => new Map());
  const [removed, setRemoved] = React.useState<Set<string>>(() => new Set());
  const [markerSize, setMarkerSize] = React.useState(initial.marker.size);
  const [markerOpacity, setMarkerOpacity] = React.useState(initial.marker.opacity);
  // Genes of Interest "Filter by average of genes" (console var filters).
  const [goiFilters, setGoiFilters] = React.useState<GoiFilter[]>([]);
  const [imageUrl, setImageUrl] = React.useState<string | undefined>(undefined);
  const [fullscreen, setFullscreen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [tool, setTool] = React.useState<Tool>("Pan");
  const [selection, setSelection] = React.useState<Selection | null>(null);
  const [drawing, setDrawing] = React.useState<Pt[] | null>(null);
  const [zoomBox, setZoomBox] = React.useState<[Pt, Pt] | null>(null);
  const [panelOpen, setPanelOpen] = React.useState(true);
  const [form, setForm] = React.useState<AnnotateForm>(FORM0);
  const image0 = spatial?.image?.controls;
  const [image, setImage] = React.useState<ImageControls | undefined>(image0);
  const [engine, setEngine] = React.useState<ScatterEngine | null>(null);
  const [, rerender] = React.useReducer((x: number) => x + 1, 0);
  const layerRef = React.useRef<HTMLDivElement>(null);
  // The Annotate panel can be dragged by its header; the offset persists across selections.
  const plotAreaRef = React.useRef<HTMLDivElement>(null);
  const panelX = useMotionValue(0);
  const panelY = useMotionValue(0);
  const startPanelDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || (e.target as Element).closest("button")) return;
    const panel = e.currentTarget.closest<HTMLElement>(".Hm7vBW_annotation-toolbar-container");
    const area = plotAreaRef.current;
    if (!panel || !area) return;
    e.preventDefault();
    const start = { x: e.clientX, y: e.clientY, px: panelX.get(), py: panelY.get() };
    const a = area.getBoundingClientRect();
    const r = panel.getBoundingClientRect();
    // Keep the whole panel inside the plot area.
    const minX = start.px - (r.left - a.left);
    const maxX = start.px + (a.right - r.right);
    const minY = start.py - (r.top - a.top);
    const maxY = start.py + (a.bottom - r.bottom);
    const move = (ev: PointerEvent) => {
      panelX.set(Math.min(maxX, Math.max(minX, start.px + ev.clientX - start.x)));
      panelY.set(Math.min(maxY, Math.max(minY, start.py + ev.clientY - start.y)));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const obsmRef = React.useRef<HTMLDivElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  // Per-instance id, so the active-tool pill never springs between two viewers.
  const pillId = `h5m-tool-pill-${React.useId()}`;
  // "Cells added" toast (console components/toast) + category row refs for "Show".
  const [toast, setToast] = React.useState<{ id: number; count: number; key: string; label: string } | null>(null);
  const rowRefs = React.useRef(new Map<string, HTMLElement>());
  const rowKey = (key: string, label: string) => `${key}\u0000${label}`;
  // Category rows that just appeared (a new category from Annotate, say): they animate in, so the
  // eye finds where the cells went. Found before paint, so the row never shows un-animated.
  const [enteringRows, setEnteringRows] = React.useState<Set<string>>(() => new Set());
  const prevRowsRef = React.useRef<Map<string, Set<string>> | null>(null);
  React.useLayoutEffect(() => {
    const cur = new Map<string, Set<string>>();
    ad.obs.forEach((o, key) => {
      if (o.kind === "categorical") cur.set(key, new Set(o.rows.map((r) => r.label)));
    });
    const prev = prevRowsRef.current;
    prevRowsRef.current = cur;
    if (!prev) return;
    const added: string[] = [];
    cur.forEach((labels, key) => {
      const before = prev.get(key);
      if (before) labels.forEach((l) => !before.has(l) && added.push(rowKey(key, l)));
    });
    if (added.length === 0) return;
    setEnteringRows((s) => new Set([...s, ...added]));
    const id = window.setTimeout(
      () =>
        setEnteringRows((s) => {
          const n = new Set(s);
          added.forEach((k) => n.delete(k));
          return n;
        }),
      1800,
    );
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ad]);
  const showAdded = (key: string, label: string) => {
    setSections((s) => ({ ...s, categorical: true }));
    setRemoved((r) => (r.has(key) ? new Set([...r].filter((k) => k !== key)) : r));
    setExpanded((s) => new Set(s).add(key));
    setColorBy(key);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const el = rowRefs.current.get(rowKey(key, label));
        if (!el) return;
        el.scrollIntoView({ block: "center", behavior: "smooth" });
        el.classList.remove("h5m-flash");
        void el.offsetWidth;
        el.classList.add("h5m-flash");
      }),
    );
  };

  const positions = React.useMemo(() => positionsFor(layout, ad.n), [layout, ad.n]);
  const initialPositions = React.useMemo(() => positionsFor(initial.obsm[0], initial.n), [initial]);
  const initialColors = React.useMemo(() => colorsFor(initial, initial.initialColorBy), [initial]);
  const filters = React.useMemo(() => {
    const mask = filterMask(ad, hidden, ranges);
    for (const f of goiFilters) {
      const cols = f.keys.flatMap((k) => {
        const o = ad.obs.get(k);
        return o?.kind === "continuous" && o.values ? [o.values] : [];
      });
      if (!cols.length) continue;
      for (let i = 0; i < ad.n; i++) {
        if (!mask[i]) continue;
        let sum = 0;
        for (const c of cols) sum += c[i];
        if (!passes(f.op, sum / cols.length, f.value)) mask[i] = 0;
      }
    }
    return mask;
  }, [ad, hidden, ranges, goiFilters]);
  const visible = React.useMemo(() => filters.reduce((a, b) => a + b, 0), [filters]);
  const activeFilters = [...hidden.values()].reduce((a, s) => a + s.size, 0) + ranges.size + goiFilters.length;
  const setIn = <T,>(set: React.Dispatch<React.SetStateAction<Map<string, T>>>, key: string, v: T | null) =>
    set((m) => {
      const next = new Map(m);
      if (v == null) next.delete(key);
      else next.set(key, v);
      return next;
    });
  const opacity = markerOpacity;
  const unselectedOpacity = markerOpacity * 0.2;
  const defaultPalette = (key: string) => (ad.obs.get(key)?.kind === "continuous" ? "continuous" : "categorical");
  const paletteOf = (key: string) => palettes.get(key) ?? defaultPalette(key);

  // ---- drive the canvas from state -----------------------------------------
  React.useEffect(() => {
    if (!colorable(ad.obs.get(colorBy))) return;
    const pal = palettes.get(colorBy);
    engine?.setColors(pal ? colorsWithPalette(ad, colorBy, pal, clamps.get(colorBy)) : colorsFor(ad, colorBy, clamps.get(colorBy)), {
      duration: 350,
    });
  }, [engine, ad, colorBy, clamps, palettes]);

  React.useEffect(() => {
    engine?.setSize(markerSize / initial.marker.size, { duration: 200 });
  }, [engine, markerSize, initial.marker.size]);

  React.useEffect(() => {
    if (!engine) return;
    const a = new Float32Array(ad.n);
    // Hovering a histogram bin highlights its cells (replica addition).
    const hv = hoverRange && ad.obs.get(hoverRange.key);
    const hvals = hv && hv.kind === "continuous" ? hv.values : null;
    for (let i = 0; i < ad.n; i++) {
      const dim =
        (selection && !selection.mask[i]) ||
        (hvals && !(hvals[i] >= hoverRange!.range.lo && hvals[i] <= hoverRange!.range.hi));
      a[i] = !filters[i] ? 0 : dim ? unselectedOpacity : opacity;
    }
    engine.setAlpha(a, { duration: hoverRange ? 90 : 220 });
  }, [engine, ad, filters, selection, opacity, unselectedOpacity, hoverRange]);

  // Switching embeddings morphs the cells to their new layout.
  const firstLayout = React.useRef(true);
  React.useEffect(() => {
    if (!engine) return;
    if (firstLayout.current) {
      firstLayout.current = false;
      return;
    }
    engine.setPositions(positions, { duration: 1100, stagger: 350, order: staggerOrder(ad.n) });
    engine.setView({ x: 0, y: 0, k: 1 }, 600);
    setSelection(null);
  }, [engine, positions, ad.n]);

  const imgEl = React.useMemo(() => {
    if (typeof Image === "undefined" || !spatial?.image) return null;
    const el = new Image();
    // "Add image" swaps in a local file; otherwise the dataset's tissue image.
    el.src = imageUrl ?? spatial.image.src;
    return el;
  }, [spatial, imageUrl]);

  // Full screen: the viewer expands to fill the window (an in-page overlay, so it
  // works inside iframes/embeds where the Fullscreen API is blocked). Esc exits.
  React.useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("._0xt7Xa_visible") && setFullscreen(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [fullscreen]);
  const toggleFullscreen = () => setFullscreen((f) => !f);
  // On narrow screens the page scales the viewer down with CSS zoom (LazySections FitToWidth),
  // and a fixed element inherits that zoom: full screen undoes it so it fills the window.
  const [unzoom, setUnzoom] = React.useState(1);
  React.useLayoutEffect(() => {
    if (!fullscreen) return;
    const parent = rootRef.current?.parentElement as (HTMLElement & { currentCSSZoom?: number }) | null;
    const z = parent?.currentCSSZoom ?? 1;
    setUnzoom(z > 0 ? 1 / z : 1);
  }, [fullscreen]);

  // Plot shortcuts, live while the pointer is over this viewer (or it's full screen),
  // so several viewers on a page don't fight over keys.
  const hot = React.useRef(false);
  const keyHandler = React.useRef<(e: KeyboardEvent) => void>(() => {});
  keyHandler.current = (e: KeyboardEvent) => {
    if (!hot.current && !fullscreen) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const k = e.key;
    const run = (fn: () => void) => {
      e.preventDefault();
      fn();
    };
    if (k === "h" || k === "H") run(() => setTool("Pan"));
    else if (k === "l" || k === "L") run(() => setTool("Lasso Select"));
    else if (k === "z" || k === "Z") run(() => setTool("Zoom"));
    else if (k === "+" || k === "=") run(() => onModebar("Zoom in"));
    else if (k === "-" || k === "_") run(() => onModebar("Zoom out"));
    else if (k === "0") run(autoscale);
    else if (k === "E" && e.shiftKey) run(exportPng);
    else if (k === "f" || k === "F") run(toggleFullscreen);
    else if (k === "," ) run(() => rootRef.current?.querySelector<HTMLButtonElement>('[aria-label="Plot settings"]')?.click());
  };
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const enter = () => (hot.current = true);
    const leave = () => (hot.current = false);
    const onKey = (e: KeyboardEvent) => keyHandler.current(e);
    root.addEventListener("pointerenter", enter);
    root.addEventListener("pointerleave", leave);
    window.addEventListener("keydown", onKey);
    return () => {
      root.removeEventListener("pointerenter", enter);
      root.removeEventListener("pointerleave", leave);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  React.useEffect(() => {
    if (!engine || !imgEl || !image || !image0 || !spatial?.image) return;
    const apply = () => {
      // The image belongs to the spatial layout; hide it on other embeddings.
      if (!layout.image) return engine.setBackground(null);
      const { norm, unit } = frameFor(layout);
      const [x, y] = norm(image.x, image.y);
      engine.setBackground({
        image: imgEl,
        x,
        y,
        size: ((spatial.image!.size / unit) * image.scale) / image0.scale,
        opacity: image.opacity / 100,
        visible: image.visible,
        rotation: ((image.rotation - image0.rotation) * Math.PI) / 180,
      });
    };
    if (imgEl.complete) apply();
    else imgEl.onload = apply;
  }, [engine, imgEl, image, image0, spatial, layout]);

  React.useEffect(() => {
    if (!engine) return;
    const off = engine.onView(rerender);
    return () => {
      off();
    };
  }, [engine]);

  // Plotly's scroll zoom, centered on the pointer.
  React.useEffect(() => {
    const el = layerRef.current;
    if (!el || !engine) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      engine.zoomAt(Math.exp(-e.deltaY * 0.0025), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [engine]);

  React.useEffect(() => {
    if (!obsmOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!obsmRef.current?.contains(e.target as Node)) setObsmOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [obsmOpen]);

  // ---- pointer interactions on the plot --------------------------------------
  const drag = React.useRef<Pt | null>(null);

  const local = (e: React.PointerEvent): Pt => {
    const r = layerRef.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (!engine || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = local(e);
    if (tool === "Pan") drag.current = p;
    else if (tool === "Lasso Select") setDrawing([engine.toData(...p)]);
    else setZoomBox([p, p]);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!engine) return;
    const p = local(e);
    if (tool === "Pan" && drag.current) {
      const [x0, y0] = engine.toData(...drag.current);
      const [x1, y1] = engine.toData(...p);
      const v = engine.getView();
      engine.setView({ x: v.x - (x1 - x0), y: v.y - (y1 - y0) });
      drag.current = p;
    } else if (tool === "Lasso Select" && drawing) {
      const last = engine.toScreen(...drawing[drawing.length - 1]);
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) > 3) setDrawing([...drawing, engine.toData(...p)]);
    } else if (tool === "Zoom" && zoomBox) setZoomBox([zoomBox[0], p]);
  };

  // Each new lasso opens the Annotate panel 8px in from the plot's top-left
  // corner (dragging can still move it until the next selection).
  React.useLayoutEffect(() => {
    const panel = panelRef.current;
    const area = plotAreaRef.current;
    if (!selection || !panel || !area) return;
    const A = area.getBoundingClientRect();
    // Client position of the panel at offset 0 (offsets ignore its transform).
    const parent = (panel.offsetParent as HTMLElement | null)?.getBoundingClientRect();
    if (!parent) return;
    panelX.set(A.left + 8 - (parent.left + panel.offsetLeft));
    panelY.set(A.top + 8 - (parent.top + panel.offsetTop));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection?.poly]);

  const onPointerUp = () => {
    if (!engine) return;
    drag.current = null;
    if (tool === "Lasso Select" && drawing) {
      if (drawing.length >= 3) {
        const mask = new Uint8Array(ad.n);
        let count = 0;
        for (let i = 0; i < ad.n; i++) {
          if (filters[i] && pointInPolygon(positions[i * 2], positions[i * 2 + 1], drawing)) {
            mask[i] = 1;
            count++;
          }
        }
        setSelection(count > 0 ? { poly: drawing, mask, count } : null);
        setPanelOpen(true);
      } else setSelection(null);
      setDrawing(null);
    }
    if (tool === "Zoom" && zoomBox) {
      const [[ax, ay], [bx, by]] = zoomBox;
      const bw = Math.abs(bx - ax);
      const bh = Math.abs(by - ay);
      if (bw > 6 && bh > 6) {
        const [zx, zy] = engine.toData((ax + bx) / 2, (ay + by) / 2);
        engine.setView({ x: zx, y: zy, k: engine.getView().k * Math.min(engine.width / bw, engine.height / bh) }, 450);
      }
      setZoomBox(null);
    }
  };

  const autoscale = () => engine?.setView({ x: 0, y: 0, k: 1 }, 450);

  const onModebar = (title: string) => {
    if (!engine) return;
    if (title === "Zoom" || title === "Pan" || title === "Lasso Select") setTool(title);
    else if (title === "Zoom in") engine.zoomAt(1.6, undefined, undefined, 300);
    else if (title === "Zoom out") engine.zoomAt(1 / 1.6, undefined, undefined, 300);
    else if (title === "Autoscale" || title === "Reset axes") autoscale();
    else if (title === "Export plot as png") exportPng();
  };

  /** Every categorical obs per plotted cell, as the console's annotations export. */
  const exportCsv = () => {
    const keys = categoricalKeys.filter((k) => !removed.has(k));
    const cols = keys.map((k) => ad.obs.get(k) as CategoricalObs);
    const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    const lines = [["cell", ...keys].map(esc).join(",")];
    for (let i = 0; i < ad.n; i++)
      lines.push([String(i), ...cols.map((c) => (c.codes[i] >= 0 ? c.categories[c.codes[i]] : ""))].map(esc).join(","));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = "obs_annotations.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  /**
   * Export plot as PNG. Design change (Nathan, 2026-11-29): live, the console opens an "Export
   * Plot" dialog (file name, include color legend, white/transparent background, fast/full res)
   * and draws its legend with plotLegend.ts ("Observation:" + key, 40px circles, a thick-framed
   * colour bar with min/max and the mean, "+ N more" past 28 categories). Here there's no
   * dialog, and it saves a figure ready for a paper, in the style of a scanpy/matplotlib figure: the plot on white with no frame, and its legend beside it (the
   * visible categories in the sidebar's order as round markers, in up to two columns, or a
   * colour bar with ticks over the clamped range). Arial/Helvetica, sized to read at about 7–8pt
   * when the image is placed at 300 dpi (which the file records), and a name that says what it
   * is and when it was made.
   */
  const exportPng = () => {
    const layers = [...(layerRef.current?.parentElement?.querySelectorAll("canvas") ?? [])];
    if (layers.length === 0) return;
    const plotPxW = layers[0].width;
    const plotW = layers[0].clientWidth || plotPxW;
    const plotH = layers[0].clientHeight || layers[0].height;
    // The plot's own pixels (the screen's density, at least 2×); the type scales with it.
    const k = Math.max(2, plotPxW / plotW);

    const FONT = "Helvetica, Arial, sans-serif";
    const INK = "#000";
    const MARGIN = 16;
    const GAP = 18;
    const TEXT = 15;
    const ROW = 22;
    const MARK = 10;

    const o = ad.obs.get(colorBy);
    const hid = hidden.get(colorBy) ?? new Set<string>();
    let rows: { label: string; color: string }[] = [];
    let scale: { lo: number; hi: number } | null = null;
    if (o?.kind === "categorical") {
      const asRamp = palettes.get(colorBy) === "continuous";
      const rank = new Map(o.rows.map((r, i) => [r.label, o.rows.length > 1 ? i / (o.rows.length - 1) : 0]));
      rows = sortRows(o.rows, sorts.get(colorBy) ?? "cellCount")
        .filter((r) => !hid.has(r.label))
        .map((r) => ({ label: r.label, color: asRamp ? rampColor(rank.get(r.label) ?? 0) : r.color }));
    } else if (o?.kind === "continuous") {
      const c = clamps.get(colorBy);
      scale = { lo: c?.lo ?? o.min, hi: c?.hi ?? o.max };
    }

    const measure = document.createElement("canvas").getContext("2d")!;
    measure.font = `${TEXT}px ${FONT}`;
    const legendTitleH = TEXT + 10;

    // Legend size: rows fill a column the plot's height, then a second (as scanpy's ncol).
    let legendW = 0;
    let perCol = rows.length;
    let cols = 1;
    let colW = 0;
    const BAR = { w: 14, h: Math.min(240, plotH - legendTitleH) };
    if (scale) {
      legendW = BAR.w + 8 + 6 + measure.measureText("0000.00").width;
    } else if (rows.length) {
      const fit = Math.max(1, Math.floor((plotH - legendTitleH) / ROW));
      cols = rows.length > fit ? 2 : 1;
      perCol = Math.ceil(rows.length / cols);
      colW = MARK + 8 + Math.max(...rows.map((r) => measure.measureText(r.label).width)) + 16;
      legendW = cols * colW;
    }
    measure.font = `bold ${TEXT}px ${FONT}`;
    legendW = Math.max(legendW, measure.measureText(colorBy).width);

    const legendH = legendTitleH + (scale ? BAR.h : perCol * ROW);
    const W = MARGIN + plotW + (legendW ? GAP + legendW : 0) + MARGIN;
    const H = MARGIN + Math.max(plotH, legendH) + MARGIN;

    const out = document.createElement("canvas");
    out.width = Math.round(W * k);
    out.height = Math.round(H * k);
    const g = out.getContext("2d")!;
    g.scale(k, k);
    g.fillStyle = "#fff";
    g.fillRect(0, 0, W, H);

    // The plot: the tissue image and point layers, composited as Plotly's export does.
    for (const c of layers) g.drawImage(c, MARGIN, MARGIN, plotW, plotH);

    // Legend, top-aligned with the plot: its title (the colour-by key), then the key itself.
    const lx = MARGIN + plotW + GAP;
    const ly = MARGIN;
    g.fillStyle = INK;
    g.textBaseline = "middle";
    g.font = `bold ${TEXT}px ${FONT}`;
    g.fillText(colorBy, lx, ly + TEXT / 2);
    g.font = `${TEXT}px ${FONT}`;
    if (scale) {
      // matplotlib's colorbar: the ramp, a thin outline, ticks on the right at round values.
      const by = ly + legendTitleH;
      const grad = g.createLinearGradient(0, by + BAR.h, 0, by);
      for (let i = 0; i <= 20; i++) grad.addColorStop(i / 20, rampColor(i / 20));
      g.fillStyle = grad;
      g.fillRect(lx, by, BAR.w, BAR.h);
      g.strokeStyle = INK;
      g.lineWidth = 0.8;
      g.strokeRect(lx, by, BAR.w, BAR.h);
      const span = scale.hi - scale.lo || 1;
      const raw = span / 4;
      const p10 = 10 ** Math.floor(Math.log10(raw));
      const step = [1, 2, 2.5, 5, 10].map((m) => m * p10).find((v) => v >= raw) ?? raw;
      const digits = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
      g.fillStyle = INK;
      for (let v = Math.ceil(scale.lo / step) * step; v <= scale.hi + step * 1e-6; v += step) {
        const y = by + BAR.h - ((v - scale.lo) / span) * BAR.h;
        g.beginPath();
        g.moveTo(lx + BAR.w, y);
        g.lineTo(lx + BAR.w + 4, y);
        g.stroke();
        g.fillText(v.toFixed(digits), lx + BAR.w + 8, y);
      }
    } else {
      rows.forEach((r, i) => {
        const col = Math.floor(i / perCol);
        const x = lx + col * colW;
        const y = ly + legendTitleH + (i % perCol) * ROW + ROW / 2;
        g.fillStyle = r.color;
        g.beginPath();
        g.arc(x + MARK / 2, y, MARK / 2, 0, Math.PI * 2);
        g.fill();
        // A faint outline (as the console's legend has), so pale colours still read on white.
        g.strokeStyle = "rgba(0, 0, 0, 0.3)";
        g.lineWidth = 0.6;
        g.stroke();
        g.fillStyle = INK;
        g.fillText(r.label, x + MARK + 8, y);
      });
    }

    // A name that says what it is, and when: cell_type_spatial_2026-11-29_1432.png.
    const now = new Date();
    const pad2 = (n: number) => String(n).padStart(2, "0");
    const when = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}_${pad2(now.getHours())}${pad2(now.getMinutes())}`;
    const safe = (x: string) => x.replace(/[^\w.-]+/g, "-");
    out.toBlob(async (blob) => {
      if (!blob) return;
      const png = withDpi(new Uint8Array(await blob.arrayBuffer()), 300);
      const url = URL.createObjectURL(new Blob([png], { type: "image/png" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${safe(colorBy)}_${safe(layout.key)}_${when}.png`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    }, "image/png");
  };

  // ---- sidebar actions ---------------------------------------------------------
  const toggle = (key: string) =>
    setExpanded((s) => {
      const next = new Set(s);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const setHiddenFor = (key: string, labels: Set<string>) => setHidden((m) => new Map(m).set(key, labels));

  const toggleLabel = (key: string, label: string) => {
    const cur = new Set(hidden.get(key) ?? []);
    if (cur.has(label)) cur.delete(label);
    else cur.add(label);
    setHiddenFor(key, cur);
  };

  const only = (key: string, label: string, all: string[]) => {
    const cur = hidden.get(key);
    const isOnly = cur && cur.size === all.length - 1 && !cur.has(label);
    setHiddenFor(key, isOnly ? new Set() : new Set(all.filter((l) => l !== label)));
  };

  const canSubmit =
    form.obsKey != null &&
    (form.obsKey !== NEW || form.newObs.trim() !== "") &&
    (form.obsKey === NEW || form.category != null) &&
    (!(form.category === NEW || form.obsKey === NEW) || form.newCat.trim() !== "");

  const submit = (override?: { obsKey: string; value: string | null }) => {
    if (!selection) return;
    let key: string;
    let value: string | null;
    if (override) ({ obsKey: key, value } = override);
    else {
      if (!canSubmit) return;
      key = form.obsKey === NEW ? form.newObs.trim() : form.obsKey!;
      value =
        form.obsKey === NEW || form.category === NEW
          ? form.newCat.trim()
          : form.category === SET_NULL
            ? null
            : form.category;
    }
    setAd((cur) => addCells(cur, key, value, selection.mask));
    setToast({ id: Date.now(), count: selection.count, key, label: value ?? NULL_LABEL });
    setColorBy(key);
    setExpanded((s) => new Set(s).add(key));
    setSelection(null);
    setForm(FORM0);
  };

  // ---- "…" menu actions -----------------------------------------------------------
  const removeObs = (key: string) => {
    setRemoved((r) => new Set(r).add(key));
    if (colorBy === key) setColorBy(ad.initialColorBy !== key ? ad.initialColorBy : ad.categoricalOrder.find((k) => k !== key) ?? key);
    setIn(setRanges, key, null);
    setHiddenFor(key, new Set());
  };
  const restoreObs = (key: string) =>
    setRemoved((r) => {
      const next = new Set(r);
      next.delete(key);
      return next;
    });
  const rename = (from: string, to: string) => {
    if (ad.obs.has(to)) return;
    setAd((cur) => renameObs(cur, from, to));
    const move = <T,>(m: Map<string, T>) => {
      if (!m.has(from)) return m;
      const next = new Map(m);
      next.set(to, next.get(from)!);
      next.delete(from);
      return next;
    };
    setHidden(move);
    setRanges(move);
    setClamps(move);
    setSorts(move);
    setPalettes(move);
    setExpanded((e) => (e.has(from) ? new Set([...e].map((k) => (k === from ? to : k))) : e));
    if (colorBy === from) setColorBy(to);
  };
  // A named inner function, so React (and the react/display-name lint) has a component name.
  const obsMenu = (key: string, kind: "categorical" | "continuous", removeLabel = "Remove") =>
    function ObsMenuFor(close: () => void) {
      return (
    <ObsMenu
      name={key}
      kind={kind}
      close={close}
      sort={sorts.get(key) ?? "cellCount"}
      onSort={(v) => setIn(setSorts, key, v)}
      palette={paletteOf(key)}
      onPalette={(v) => {
        setIn(setPalettes, key, v === defaultPalette(key) ? null : v);
        setColorBy(key);
      }}
      onFilter={(r) => setIn(setRanges, key, r)}
      onRename={(to) => rename(key, to)}
      onRemove={() => removeObs(key)}
      removeLabel={removeLabel}
    />
      );
    };
  const restoreMenu = (keys: string[]) =>
    keys.length === 0
      ? () => <DropdownRow>Nothing removed to add back</DropdownRow>
      : (close: () => void) => (
          <>
            <DropdownSeparator>Add back</DropdownSeparator>
            {keys.map((k) => (
              <DropdownRow
                key={k}
                icon={<I.Plus />}
                onClick={() => {
                  restoreObs(k);
                  close();
                }}
              >
                {k}
              </DropdownRow>
            ))}
          </>
        );
  const plusButton = (keys: string[]) => {
    const menu = restoreMenu(keys);
    return (
      <DropdownMenu
        trigger={({ open, toggle, ref }) => (
          <div className="_0xt7Xa_portal-container">
            <button
              ref={ref}
              data-tip="Add back a removed column"
              className={cx("lpFpfW_button lpFpfW_link lpFpfW_tiny lpFpfW_square", open && "lpFpfW_pressed")}
              onClick={toggle}
            >
              <I.Plus />
            </button>
          </div>
        )}
      >
        {(close) => menu?.(close)}
      </DropdownMenu>
    );
  };

  // ---- render ---------------------------------------------------------------------
  const renderContinuous = (key: string, title: string, isGene = false) => {
                  if (removed.has(key)) return null;
                  const o = ad.obs.get(key);
                  const values = o && o.kind === "continuous" ? o.values : null;
                  return (
                    <TreeItem
                      key={key}
                      name={key}
                      title={title}
                      expanded={expanded.has(key)}
                      expandable={values != null}
                      filtered={ranges.has(key)}
                      onClearFilter={() => setIn(setRanges, key, null)}
                      onToggle={() => toggle(key)}
                      colorBy={colorBy === key}
                      onColorBy={() => colorable(o) && setColorBy(key)}
                      menu={obsMenu(key, "continuous", isGene ? "Remove from genes of interest" : "Remove")}
                    >
                      {values && (
                        <ContinuousBody
                          values={values}
                          colorAt={rampColor}
                          colored={colorBy === key}
                          clamp={clamps.get(key) ?? null}
                          onClampChange={(r) => {
                            setIn(setClamps, key, r);
                            if (r) setColorBy(key);
                          }}
                          filter={ranges.get(key) ?? null}
                          onFilterChange={(r) => setIn(setRanges, key, r)}
                          onHoverRange={(r) => setHoverRange(r ? { key, range: r } : null)}
                        />
                      )}
                    </TreeItem>
                  );
  };

  const toScreen = (p: Pt) => (engine ? engine.toScreen(p[0], p[1]) : p);
  // ---- scripted replay (demo) -----------------------------------------------------
  // The widget plays itself (on phones, in a loop; on desktop, once): lasso tool, a loop round one
  // DCIS duct (carcinoma still inside its duct, ringed by myoepithelial cells), then Annotate into
  // cell_type with a new category ("DCIS_duct_1"), and the duct's cells take its colour: a
  // scientist marking one duct to compare it with the others later. (Not a new observation: like
  // the console, that starts every other cell as "Null", which takes the first palette colour and
  // turns the whole plot red.) Every step goes through the widget's own state, so it's the real UI.
  /** The replay's scripted focus ring on a text field. */
  const [demoUi, setDemoUi] = React.useState<{ focus: "obs" | "cat" | null }>({ focus: null });
  const demoEls = React.useRef<Record<string, HTMLElement | null>>({});
  const demoRef = (k: string) => (el: HTMLElement | null) => {
    demoEls.current[k] = el;
  };
  const cursor = useScriptedCursor(rootRef);
  /**
   * A hand-drawn loop round one DCIS duct, in the plot's data coordinates: on a coarse grid, the
   * connected patches of DCIS cells (categories named DCIS*), and of those of a duct's size, the
   * one most ringed by myoepithelial cells (Myoepi*), away from the plot's edges and the toolbar.
   * The loop follows the duct's DCIS cells, just inside the ring.
   */
  const demoPoly = React.useMemo((): Pt[] | null => {
    if (!demo) return null;
    const obs = initial.obs.get(initial.initialColorBy);
    if (!obs || obs.kind !== "categorical") return null;
    const isDcis = obs.categories.map((c) => c.startsWith("DCIS"));
    const isMyo = obs.categories.map((c) => c.startsWith("Myoepi"));
    const pos = positionsFor(initial.obsm[0], initial.n);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < initial.n; i++) {
      x0 = Math.min(x0, pos[i * 2]); x1 = Math.max(x1, pos[i * 2]);
      y0 = Math.min(y0, pos[i * 2 + 1]); y1 = Math.max(y1, pos[i * 2 + 1]);
    }
    const G = 60, w = (x1 - x0) / G, h = (y1 - y0) / G;
    const binOf = (i: number) =>
      Math.min(G - 1, Math.floor((pos[i * 2 + 1] - y0) / h)) * G + Math.min(G - 1, Math.floor((pos[i * 2] - x0) / w));
    const dc = new Uint16Array(G * G), my = new Uint16Array(G * G);
    for (let i = 0; i < initial.n; i++) {
      const c = obs.codes[i];
      if (c < 0) continue;
      if (isDcis[c]) dc[binOf(i)]++;
      else if (isMyo[c]) my[binOf(i)]++;
    }
    // Connected patches of DCIS-dense bins.
    const seen = new Uint8Array(G * G);
    let best: number[] | null = null, bestScore = 0;
    for (let b0 = 0; b0 < G * G; b0++) {
      if (seen[b0] || dc[b0] < 3) continue;
      const comp: number[] = [];
      const stack = [b0];
      seen[b0] = 1;
      while (stack.length) {
        const b = stack.pop()!;
        comp.push(b);
        const bx = b % G, by = Math.floor(b / G);
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const nx = bx + dx, ny = by + dy;
            if (nx < 0 || ny < 0 || nx >= G || ny >= G) continue;
            const nb = ny * G + nx;
            if (!seen[nb] && dc[nb] >= 3) {
              seen[nb] = 1;
              stack.push(nb);
            }
          }
      }
      const cells = comp.reduce((a, b) => a + dc[b], 0);
      if (cells < 120 || cells > 500) continue;
      // Away from the edges, and from the toolbar (top right; data y is up).
      const mx = comp.reduce((a, b) => a + (b % G), 0) / comp.length;
      const myy = comp.reduce((a, b) => a + Math.floor(b / G), 0) / comp.length;
      if (mx < 4 || myy < 4 || mx > G - 5 || myy > G - 5 || (mx > G * 0.55 && myy > G * 0.82)) continue;
      // Myoepithelial cells in and just round the patch.
      let ring = 0;
      const counted = new Set<number>();
      for (const b of comp) {
        const bx = b % G, by = Math.floor(b / G);
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const nb = (by + dy) * G + bx + dx;
            if (nb < 0 || nb >= G * G || counted.has(nb)) continue;
            counted.add(nb);
            ring += my[nb];
          }
      }
      const score = ring / cells;
      if (score > bestScore) [best, bestScore] = [comp, score];
    }
    if (!best) return null;
    const inBest = new Set(best);
    const near: Pt[] = [];
    for (let i = 0; i < initial.n; i++) {
      const c = obs.codes[i];
      if (c >= 0 && isDcis[c] && inBest.has(binOf(i))) near.push([pos[i * 2], pos[i * 2 + 1]]);
    }
    if (near.length < 8) return null;
    const cx = near.reduce((a, p) => a + p[0], 0) / near.length;
    const cy = near.reduce((a, p) => a + p[1], 0) / near.length;
    // Star-shaped loop: in each direction, just past the duct's DCIS cells, smoothed and a little wobbly.
    const N = 36;
    const reach = new Array<number>(N).fill(0);
    for (const p of near) {
      const a = Math.atan2(p[1] - cy, p[0] - cx);
      const k = ((Math.round((a / (Math.PI * 2)) * N) % N) + N) % N;
      reach[k] = Math.max(reach[k], Math.hypot(p[0] - cx, p[1] - cy));
    }
    for (let pass = 0; pass < 4; pass++)
      for (let k = 0; k < N; k++) if (!reach[k]) reach[k] = Math.max(reach[(k + N - 1) % N], reach[(k + 1) % N]) * 0.9;
    const smooth = reach.map((_, k) => (reach[(k + N - 1) % N] + 2 * reach[k] + reach[(k + 1) % N]) / 4);
    const pad = 0.05 * Math.max(...smooth);
    return smooth.map((rr0, k) => {
      const a = (k / N) * Math.PI * 2;
      const rr = rr0 + pad * (1 + 0.3 * Math.sin(k * 2.3));
      return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr] as Pt;
    });
  }, [demo, initial]);
  // Stopped mid-replay: clear whatever it left half-done (a lasso, the open panel).
  React.useEffect(() => {
    if (demo) return;
    setDrawing(null);
    setSelection(null);
    setForm(FORM0);
    setTool("Pan");
    setDemoUi({ focus: null });
  }, [demo]);
  /** A data point, in the root's own layout px (for the cursor). */
  const dataToRoot = (x: number, y: number): [number, number] => {
    const root = rootRef.current, layer = layerRef.current;
    if (!engine || !root || !layer) return [0, 0];
    const [sx, sy] = engine.toScreen(x, y);
    const a = root.getBoundingClientRect(), b = layer.getBoundingClientRect();
    const k = screenScale(root);
    return [(b.left - a.left) / k + sx, (b.top - a.top) / k + sy];
  };
  useScene(
    rootRef,
    async (tl: Timeline) => {
      if (!engine || !demoPoly) return;
      const { wait } = tl;
      const e = demoEls.current;
      const root = rootRef.current!;
      // Reset to the opening view.
      setAd(initial);
      setColorBy(initial.initialColorBy);
      setSelection(null);
      setDrawing(null);
      setForm(FORM0);
      setTool("Pan");
      setDemoUi({ focus: null });
      cursor.x.set(root.offsetWidth * 0.7);
      cursor.y.set(root.offsetHeight + 30);
      cursor.setVisible(true);
      await wait(800);

      // The lasso tool.
      await cursor.moveToEl(tl, root.querySelector('[aria-label="Lasso select"]'), 0.9);
      await cursor.click(tl);
      setTool("Lasso Select");
      await wait(250);

      // Draw round the duct.
      const poly = demoPoly;
      const [sx, sy] = dataToRoot(...poly[0]);
      await cursor.moveTo(tl, sx, sy, 0.7);
      await tween(tl, 1800, (p) => {
        const t = p * (poly.length - 1);
        const j = Math.floor(t), f = t - j;
        const a = poly[j], b = poly[Math.min(j + 1, poly.length - 1)];
        const head: Pt = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
        setDrawing([...poly.slice(0, j + 1), head]);
        const [px, py] = dataToRoot(...head);
        cursor.x.set(px);
        cursor.y.set(py);
      });
      await cursor.moveTo(tl, sx, sy, 0.2);
      const mask = new Uint8Array(ad.n);
      let count = 0;
      for (let i = 0; i < ad.n; i++)
        if (pointInPolygon(positions[i * 2], positions[i * 2 + 1], poly)) {
          mask[i] = 1;
          count++;
        }
      setDrawing(null);
      setSelection({ poly, mask, count });
      setPanelOpen(true);
      await wait(900);

      // Annotate: the cell_type observation, a new category. (The menus aren't opened: they render
      // in a portal outside the scaled-down widget, so on a phone they'd come up full size.)
      const key = initial.initialColorBy;
      await cursor.moveToEl(tl, e.obsSelect, 0.7);
      await cursor.click(tl);
      setForm({ ...FORM0, obsKey: key });
      await wait(450);
      await cursor.moveToEl(tl, e.catSelect, 0.45);
      await cursor.click(tl);
      setForm((f) => ({ ...f, category: NEW, newCat: "" }));
      await wait(350);
      await cursor.moveToEl(tl, e.catInput, 0.4, -30);
      await cursor.click(tl);
      setDemoUi({ focus: "cat" });
      await typeText(tl, DEMO_LABEL, (t) => setForm((f) => ({ ...f, newCat: t })));
      await wait(300);

      // Add cells: the duct's cells land in the new category and take its colour.
      await cursor.moveToEl(tl, e.addBtn, 0.5);
      await cursor.click(tl);
      setDemoUi({ focus: null });
      setAd((cur) => addCells(cur, key, DEMO_LABEL, mask));
      setToast({ id: Date.now(), count, key, label: DEMO_LABEL });
      setSelection(null);
      setForm(FORM0);
      setTool("Pan");
      await wait(500);
      await cursor.moveTo(tl, root.offsetWidth * 0.7, root.offsetHeight + 30, 0.9);
      cursor.setVisible(false);
      // Looping, hold on the result before starting over; played once, hand back the widget with
      // the new label in place to explore.
      if (demoLoop) await wait(3600);
      else onDemoDoneRef.current?.();
    },
    { ready: demo && engine != null && demoPoly != null, loop: demoLoop },
  );

  const lassoPts = (drawing ?? selection?.poly)?.map(toScreen);
  const handles = selection && !drawing ? simplify(selection.poly, 14).map(toScreen) : [];
  const formObs = form.obsKey && form.obsKey !== NEW ? ad.obs.get(form.obsKey) : null;
  const formRows = formObs && formObs.kind === "categorical" ? formObs.rows : [];
  const categoricalKeys = ad.categoricalOrder.filter((k) => ad.obs.get(k)?.kind === "categorical");

  return (
    <>
    <Tooltips rootRef={rootRef} />
    <AnimatePresence>
      {fullscreen && (
        <motion.div
          className="h5m-fullscreen-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          style={{ zoom: unzoom }}
          onClick={() => setFullscreen(false)}
        />
      )}
    </AnimatePresence>
    <div
      ref={rootRef}
      className={cx("Hm7vBW_container", fullscreen && "h5m-fullscreen", inert && "h5m-touch-inert")}
      // In the replay the widget takes no input, so a thumb on it just scrolls the page.
      // No inline position while full screen: it would beat the fixed position in states.css.
      style={{
        ...(height && !fullscreen ? { height, aspectRatio: "auto" } : { height: "auto", aspectRatio: ASPECT }),
        ...(fullscreen ? { zoom: unzoom } : { position: "relative" as const }),
        ...(demo && { pointerEvents: "none", touchAction: "auto" }),
      }}
    >
      {demo && cursor.element}
      {/* ---------------- header ---------------- */}
      <div className="Hm7vBW_header-left Hm7vBW_header" ref={obsmRef} style={{ position: "relative" }}>
        <div className="h5mj-container-88 h5mj-center-90 Hm7vBW_obs-select-button-grow">
          <div className="_0xt7Xa_portal-container Hm7vBW_obs-select-button-grow">
            <button
              className={cx("lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_sm Hm7vBW_obs-select-button-grow", obsmOpen && "lpFpfW_pressed")}
              onClick={() => setObsmOpen((o) => !o)}
            >
              <div className="Hm7vBW_obs-select-button-text">{layout.key}</div>
              <div className="pushdown" />
              <I.ChevronDown />
            </button>
          </div>
        </div>
        {obsmOpen && (
          <div className="h5mj-pickerContentContainer-176" style={{ position: "absolute", top: "calc(100% - 4px)", left: 8, minWidth: 220, zIndex: 30 }}>
            {ad.obsm.map((o, i) => (
              <div
                key={o.key}
                className="h5mj-pickerRow-178"
                onClick={() => {
                  setObsmIdx(i);
                  setObsmOpen(false);
                }}
              >
                <div className="h5mj-rowSubContainer-181">
                  <div className="h5mj-checkIconPlacehodler-182">{i === obsmIdx && <I.Check />}</div>
                  {o.key}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="Hm7vBW_header-right Hm7vBW_header">
        <div className="Hm7vBW_metadata Fn2NZa_fontDetail">
          {ad.totals.cells.toLocaleString("en-US")} cells × {ad.totals.genes.toLocaleString("en-US")} genes
        </div>
        <div className="pushdown" />
        <DropdownMenu
          trigger={({ open, toggle, ref }) => (
            <div className="h5mj-container-88 h5mj-center-90" data-tip="More actions">
              <EllipsisTrigger open={open} toggle={toggle} refCb={ref} />
            </div>
          )}
        >
          {(close) => {
            const run = (fn: () => void) => () => {
              fn();
              close();
            };
            return (
              <>
                <DropdownRow icon={<I.RotateCcw />} onClick={run(autoscale)}>
                  Reset view
                </DropdownRow>
                <DropdownRow icon={<I.X />} disabled={!selection} onClick={run(() => setSelection(null))}>
                  Clear selection
                </DropdownRow>
                <DropdownRow
                  icon={<I.FunnelX />}
                  disabled={activeFilters === 0}
                  onClick={run(() => {
                    setHidden(new Map());
                    setRanges(new Map());
                    setGoiFilters([]);
                  })}
                >
                  Clear all filters
                </DropdownRow>
                <DropdownRow
                  icon={<I.Gradient />}
                  disabled={clamps.size === 0 && palettes.size === 0}
                  onClick={run(() => {
                    setClamps(new Map());
                    setPalettes(new Map());
                  })}
                >
                  Reset color scales
                </DropdownRow>
              </>
            );
          }}
        </DropdownMenu>
        <DropdownMenu
          trigger={({ open, toggle, ref }) => (
            <div className="h5mj-container-88 h5mj-center-90" data-tip="Save to Latch Data">
              <button ref={ref} className={cx("lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square", open && "lpFpfW_pressed")} onClick={toggle}>
                <I.Download />
              </button>
            </div>
          )}
        >
          {(close) => (
            <>
              <DropdownRow
                icon={<I.ImageIcon />}
                onClick={() => {
                  exportPng();
                  close();
                }}
              >
                Plot as PNG
              </DropdownRow>
              <DropdownRow
                icon={<I.Logs />}
                onClick={() => {
                  exportCsv();
                  close();
                }}
              >
                Annotations as CSV
              </DropdownRow>
            </>
          )}
        </DropdownMenu>
        <div className="h5mj-container-88 h5mj-center-90" data-tip={fullscreen ? "Exit full screen" : "Full screen"} data-tip-keys={fullscreen ? "Esc" : "F"}>
          <button
            className={cx("lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square Hm7vBW_full-screen-button", fullscreen && "lpFpfW_pressed")}
            onClick={toggleFullscreen}
          >
            {fullscreen ? <I.Minimize /> : <I.Maximize />}
          </button>
        </div>
      </div>

      {/* ---------------- metadata column ---------------- */}
      <div className="Hm7vBW_metadata-column Hm7vBW_border-right">
        <div
          className="Hm7vBW_metadata-resize-container -o34Ca_resize-container -o34Ca_left-right -o34Ca_right-drag-area"
          style={{ width: 240 }}
        >
          <div className="Hm7vBW_scroll-container-outer">
            <div className="Hm7vBW_scroll-container" style={{ overflowAnchor: "none" }}>
              <Section
                icon={<I.Shapes />}
                title="Categorical Observations"
                open={sections.categorical}
                onToggle={() => setSections((s) => ({ ...s, categorical: !s.categorical }))}
                actions={
                  <DropdownMenu
                    minWidth={240}
                    trigger={({ open, toggle, ref }) => (
                      <div className="_0xt7Xa_portal-container" data-tip="Create new obs">
                        <button
                          ref={ref}
                          className={cx("lpFpfW_button lpFpfW_link lpFpfW_tiny lpFpfW_square", open && "lpFpfW_pressed")}
                          onClick={toggle}
                        >
                          <I.Plus />
                        </button>
                      </div>
                    )}
                  >
                    {(close) => (
                      <CreateObsForm
                        taken={(name) => ad.obs.has(name)}
                        close={close}
                        removed={categoricalKeys.filter((k) => removed.has(k))}
                        onRestore={restoreObs}
                        onCreate={(name, dtype) => {
                          const all = new Uint8Array(ad.n).fill(1);
                          // mutate_obs: a new column, every cell Null (Boolean starts False).
                          setAd((cur) => addCells(cur, name, dtype === "bool" ? "False" : null, all));
                          setSections((s) => ({ ...s, categorical: true }));
                          setExpanded((s) => new Set(s).add(name));
                        }}
                      />
                    )}
                  </DropdownMenu>
                }
              >
                {categoricalKeys.map((key) => {
                  const o = ad.obs.get(key)!;
                  if (o.kind !== "categorical" || removed.has(key)) return null;
                  const asRamp = palettes.get(key) === "continuous";
                  const rankColor = new Map(o.rows.map((r, i) => [r.label, rampColor(o.rows.length > 1 ? i / (o.rows.length - 1) : 0)]));
                  const hid = hidden.get(key) ?? new Set<string>();
                  const labels = o.rows.map((r) => r.label);
                  return (
                    <TreeItem
                      key={key}
                      name={key}
                      title={`Category: ${key} with ${o.rows.length} unique values`}
                      expanded={expanded.has(key)}
                      colorBy={colorBy === key}
                      filtered={hid.size > 0}
                      onClearFilter={() => setHiddenFor(key, new Set())}
                      selecting={selection != null}
                      onToggle={() => toggle(key)}
                      onColorBy={() => colorable(o) && setColorBy(key)}
                      menu={obsMenu(key, "categorical")}
                      onAddCells={() => {
                        setPanelOpen(true);
                        setForm({ ...FORM0, obsKey: key });
                      }}
                    >
                      {sortRows(o.rows, sorts.get(key) ?? "cellCount").map((r) => (
                        <CategoricalItem
                          key={r.label}
                          rowRef={(el) => {
                            if (el) rowRefs.current.set(rowKey(key, r.label), el);
                            else rowRefs.current.delete(rowKey(key, r.label));
                          }}
                          label={r.label}
                          entering={enteringRows.has(rowKey(key, r.label))}
                          count={r.count.toLocaleString("en-US")}
                          color={colorBy === key ? (hid.has(r.label) ? null : asRamp ? rankColor.get(r.label)! : r.color) : undefined}
                          hidden={hid.has(r.label)}
                          selecting={selection != null}
                          onToggleHidden={() => toggleLabel(key, r.label)}
                          onOnly={() => only(key, r.label, labels)}
                          onAddCells={() => submit({ obsKey: key, value: r.label === NULL_LABEL ? null : r.label })}
                          menu={(close) => (
                            <CategoryMenu
                              label={r.label}
                              isNull={r.label === NULL_LABEL}
                              hidden={hid.has(r.label)}
                              close={close}
                              onToggle={() => toggleLabel(key, r.label)}
                              onHideOthers={() => setHiddenFor(key, new Set(labels.filter((l) => l !== r.label)))}
                              onRemap={(to) => {
                                setAd((cur) => remapCategory(cur, key, r.label, to));
                                if (hid.has(r.label)) setHiddenFor(key, new Set([...hid].map((l) => (l === r.label ? to : l))));
                              }}
                              onSetNull={() => setAd((cur) => remapCategory(cur, key, r.label, NULL_LABEL))}
                            />
                          )}
                        />
                      ))}
                    </TreeItem>
                  );
                })}
              </Section>
              <Section
                icon={<I.Hash />}
                title="Continuous Observations"
                open={sections.continuous}
                onToggle={() => setSections((s) => ({ ...s, continuous: !s.continuous }))}
                actions={(() => {
                  // Continuous has nothing to add by default, so its "+" only appears
                  // once a column has been removed (to bring it back).
                  const gone = ad.continuousOrder.filter((k) => removed.has(k));
                  return gone.length ? plusButton(gone) : null;
                })()}
              >
                {ad.continuousOrder.map((key) => renderContinuous(key, `Decimal: ${key}`))}
              </Section>
              <Section
                icon={<I.Dna />}
                title="Genes of Interest"
                open={sections.genes}
                onToggle={() => setSections((s) => ({ ...s, genes: !s.genes }))}
                actions={
                  <>
                    <DropdownMenu
                      minWidth={260}
                      trigger={({ open, toggle, ref }) => (
                        <div className="h5mj-container-88 h5mj-center-90" data-tip="Filter by average of selected genes">
                          <button
                            ref={ref}
                            className={cx("lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square", open && "lpFpfW_pressed")}
                            onClick={toggle}
                          >
                            <I.Funnel />
                          </button>
                        </div>
                      )}
                    >
                      {(close) => (
                        <GoiFilterForm
                          genes={ad.genes.filter((g) => !removed.has(g))}
                          close={close}
                          onAdd={(f) => setGoiFilters((fs) => [...fs, { ...f, id: Date.now() }])}
                        />
                      )}
                    </DropdownMenu>
                    <DropdownMenu trigger={({ open, toggle, ref }) => <EllipsisTrigger open={open} toggle={toggle} refCb={ref} />}>
                      {(close) => (
                        <>
                          <DropdownRow
                            icon={<I.ExpandAll2 />}
                            onClick={() => {
                              setExpanded((e) => new Set([...e, ...ad.genes]));
                              close();
                            }}
                          >
                            Expand all
                          </DropdownRow>
                          <DropdownRow
                            icon={<I.CollapseAll2 />}
                            onClick={() => {
                              setExpanded((e) => new Set([...e].filter((k) => !ad.genes.includes(k))));
                              close();
                            }}
                          >
                            Collapse all
                          </DropdownRow>
                        </>
                      )}
                    </DropdownMenu>
                    {/* No "+" here: the replica only carries the panel's genes, so there's
                        nothing new to add; removed genes still come back via this menu. */}
                    {(() => {
                      const gone = ad.genes.filter((g) => removed.has(g));
                      return gone.length ? plusButton(gone) : null;
                    })()}
                  </>
                }
              >
                {goiFilters.length > 0 && (
                  <div className="h5m-goi-filters">
                    {goiFilters.map((f) => (
                      <div key={f.id} className="Hm7vBW_active-filter Fn2NZa_fontDetail">
                        <I.Filter />
                        <span className="h5m-ellipsis" data-tip={`${OP_NAME[f.op]}: ${f.value}`}>
                          {f.keys.length > 1 ? `Avg(${f.keys.join(", ")})` : f.keys[0]} {OP_SYMBOL[f.op]} {f.value}
                        </span>
                        <button
                          className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square Hm7vBW_tiny-button-square"
                          data-tip="Remove filter"
                          aria-label="Remove filter"
                          onClick={() => setGoiFilters((fs) => fs.filter((x) => x.id !== f.id))}
                        >
                          <I.X />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {ad.genes.length > 0 ? (
                  ad.genes.map((g) => renderContinuous(g, `Gene: ${g}`, true))
                ) : (
                  <div className="Hm7vBW_metadata-not-found">No genes of interest selected...</div>
                )}
              </Section>
              <Section
                icon={<I.ImageIcon />}
                title="Images"
                open={sections.images}
                onToggle={() => setSections((s) => ({ ...s, images: !s.images }))}
                actions={
                  <>
                    <DropdownMenu trigger={({ open, toggle, ref }) => <EllipsisTrigger open={open} toggle={toggle} refCb={ref} />}>
                      {(close) =>
                        image && image0 ? (
                          <ImageMenu
                            visible={image.visible}
                            close={close}
                            onToggle={() => setImage({ ...image, visible: !image.visible })}
                            onReset={() => {
                              setImage(image0);
                              setImageUrl(undefined);
                            }}
                          />
                        ) : (
                          <DropdownRow>No images</DropdownRow>
                        )
                      }
                    </DropdownMenu>
                    <div className="h5mj-container-88 h5mj-center-90" data-tip="Add image">
                      <button
                        className="lpFpfW_button lpFpfW_link lpFpfW_tiny lpFpfW_square"
                        disabled={!image}
                        onClick={(e) => {
                          e.stopPropagation();
                          fileRef.current?.click();
                        }}
                      >
                        <I.ImagePlus />
                      </button>
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        hidden
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          setImageUrl(URL.createObjectURL(f));
                          if (image) setImage({ ...image, visible: true });
                          e.target.value = "";
                        }}
                      />
                    </div>
                  </>
                }
              >
                {imageName && image && (
                  <ImageItem
                    name={imageName}
                    src={imageUrl ?? spatial!.image!.src}
                    expanded={expanded.has(imageName)}
                    onToggle={() => toggle(imageName)}
                    image={image}
                    setImage={setImage as React.Dispatch<React.SetStateAction<ImageControls>>}
                    onReset={() => {
                      if (image0) setImage(image0);
                      setImageUrl(undefined);
                    }}
                  />
                )}
              </Section>
            </div>
            {activeFilters > 0 && (
              <div className="Hm7vBW_active-filters-bottom-container">
                <div tabIndex={0} role="button">
                  <button className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny">
                    <I.Filter />
                    {activeFilters} active filter{activeFilters === 1 ? "" : "s"}{" "}
                  </button>
                </div>
                <div className="pushdown" />
                <button
                  className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_danger lpFpfW_danger-on-hover lpFpfW_square"
                  onClick={() => {
                    setHidden(new Map());
                    setRanges(new Map());
                    setGoiFilters([]);
                  }}
                >
                  <I.FunnelX />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ---------------- plot column ---------------- */}
      <div className="Hm7vBW_plot-column">
        <div className="Hm7vBW_plotly-container" ref={plotAreaRef}>
          <div className="Hm7vBW_data-container">
            <ScatterCanvas
              n={ad.n}
              positions={initialPositions}
              colors={initialColors}
              pointSize={ad.marker.size * markerScale}
              shape="circle"
              webgl
              zoomScaling={{ exponent: 0.5, max: 4 }}
              maxZoom={3}
              onReady={(eng) => {
                eng.jump({ alpha: ad.marker.opacity });
                setEngine(eng);
                onEngine?.(eng);
              }}
            >
              <svg className={cls.overlay} aria-hidden>
                {lassoPts && lassoPts.length > 1 && (
                  <path className="h5m-lasso" d={`M${lassoPts.map((p) => p.join(",")).join("L")}${drawing ? "" : "Z"}`} />
                )}
                {handles.map(([x, y], k) => (
                  <circle key={k} className="h5m-lasso-vertex" cx={x} cy={y} r={4.5} />
                ))}
                {zoomBox && (
                  <rect
                    x={Math.min(zoomBox[0][0], zoomBox[1][0])}
                    y={Math.min(zoomBox[0][1], zoomBox[1][1])}
                    width={Math.abs(zoomBox[1][0] - zoomBox[0][0])}
                    height={Math.abs(zoomBox[1][1] - zoomBox[0][1])}
                    className={cls.zoomBox}
                  />
                )}
              </svg>
              <div
                ref={layerRef}
                className={cls.layer}
                style={{ cursor: tool === "Pan" ? "move" : "crosshair" }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onDoubleClick={autoscale}
              />
            </ScatterCanvas>
          </div>

          <ol className="h5m-toast-viewport" aria-live="polite">
            <AnimatePresence>
              {toast && (
                <AddedToast
                  key={toast.id}
                  count={toast.count}
                  obsKey={toast.key}
                  label={toast.label}
                  color={(() => {
                    const o = ad.obs.get(toast.key);
                    return o?.kind === "categorical" ? o.rows.find((r) => r.label === toast.label)?.color : undefined;
                  })()}
                  onShow={() => showAdded(toast.key, toast.label)}
                  onDismiss={() => setToast((t) => (t?.id === toast.id ? null : t))}
                />
              )}
            </AnimatePresence>
          </ol>

          <div className="Hm7vBW_top-left-toolbar-container">
            <AnimatePresence>
              {selection && (
                <motion.div
                  ref={panelRef}
                  className="Hm7vBW_annotation-toolbar-container Hm7vBW_plot-overlay"
                  style={{ pointerEvents: "auto", transformOrigin: "top left", width: "max-content", minWidth: 200, x: panelX, y: panelY }}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.15 }}
                >
                  <div
                    className={cx("Hm7vBW_annotation-toolbar-header Fn2NZa_fontDetail h5m-drag-handle", panelOpen && "Hm7vBW_expanded")}
                    onPointerDown={startPanelDrag}
                  >
                    <button
                      className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square"
                      style={{ transform: panelOpen ? undefined : "rotate(-90deg)" }}
                      onClick={() => setPanelOpen((o) => !o)}
                    >
                      <I.ChevronDown />
                    </button>
                    <p>
                      <I.Lasso />
                      {selection.count.toLocaleString("en-US")} cells selected
                    </p>
                    <div className="pushdown" />
                    <div className="h5mj-container-88 h5mj-center-90">
                      <button
                        className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_danger lpFpfW_square"
                        onClick={() => {
                          setSelection(null);
                          setForm(FORM0);
                        }}
                      >
                        <I.X />
                      </button>
                    </div>
                  </div>
                  {panelOpen && (
                    <div className="LlHlKq_container">
                      <div className="LlHlKq_content">
                        <div className="LlHlKq_content-header Fn2NZa_fontDetail">
                          <I.AddCells /> <p>Annotate</p>
                        </div>
                        <Select
                          placeholder="Select observation..."
                          value={form.obsKey}
                          {...(demo && { open: false, controlRef: demoRef("obsSelect") })}
                          options={[
                            { value: NEW, label: "New observation...", icon: <I.SquarePlus />, divider: categoricalKeys.length > 0 },
                            ...categoricalKeys.map((k) => ({ value: k, label: k })),
                          ]}
                          onSelect={(v) => setForm({ ...FORM0, obsKey: v })}
                        />
                        {form.obsKey === NEW && (
                          <TextInput
                            value={form.newObs}
                            placeholder="New observation name..."
                            onChange={(v) => setForm((f) => ({ ...f, newObs: v }))}
                            autoFocus={!demo}
                            focus={demo && demoUi.focus === "obs"}
                          />
                        )}
                        {form.obsKey && form.obsKey !== NEW && (
                          <Select
                            placeholder="Select category…"
                            value={form.category}
                            {...(demo && { open: false, controlRef: demoRef("catSelect") })}
                            options={[
                              { value: NEW, label: "Add new category...", icon: <I.SquarePlus />, divider: formRows.length > 0 },
                              ...formRows.map((r) =>
                                r.label === NULL_LABEL
                                  ? { value: SET_NULL, label: "Set to null", icon: <I.Ban /> }
                                  : { value: r.label, label: r.label },
                              ),
                            ]}
                            onSelect={(v) => setForm((f) => ({ ...f, category: v, newCat: "" }))}
                          />
                        )}
                        {(form.obsKey === NEW || form.category === NEW) && (
                          <TextInput
                            value={form.newCat}
                            placeholder="New category name..."
                            onChange={(v) => setForm((f) => ({ ...f, newCat: v }))}
                            onEnter={() => submit()}
                            autoFocus={!demo && form.category === NEW}
                            focus={demo && demoUi.focus === "cat"}
                            inputRef={demo ? demoRef("catInput") : undefined}
                          />
                        )}
                        <button
                          ref={demo ? demoRef("addBtn") : undefined}
                          className={cx("lpFpfW_button lpFpfW_primary lpFpfW_tiny LlHlKq_submit-button", !canSubmit && "lpFpfW_disabled")}
                          disabled={!canSubmit}
                          onClick={() => submit()}
                        >
                          Add cells
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="Hm7vBW_top-right-toolbar-container">
            <div className="Hm7vBW_plot-overlay h5m-plot-toolbar" role="toolbar" aria-label="Plot tools">
              <div className="h5m-plot-toolbar-group">
                {TOOLS.map((t) => (
                  <ToolButton key={t.tool} label={t.label} keys={t.keys} active={tool === t.tool} onClick={() => setTool(t.tool)}>
                    {tool === t.tool && <motion.span layoutId={pillId} className="h5m-tool-pill" transition={{ type: "spring", stiffness: 520, damping: 38 }} />}
                    {t.icon}
                  </ToolButton>
                ))}
              </div>
              <span className="h5m-plot-toolbar-divider" />
              <div className="h5m-plot-toolbar-group h5m-zoom-group">
                <ToolButton label="Zoom in" keys="+" onClick={() => onModebar("Zoom in")}>
                  <I.ZoomIn />
                </ToolButton>
                <ToolButton label="Zoom out" keys="−" onClick={() => onModebar("Zoom out")}>
                  <I.ZoomOut />
                </ToolButton>
                <ToolButton label="Fit to cells" keys="0" onClick={autoscale}>
                  <I.Scan />
                </ToolButton>
              </div>
              <span className="h5m-plot-toolbar-divider" />
              <div className="h5m-plot-toolbar-group">
                <ToolButton label="Export plot as PNG" keys="⇧ E" onClick={exportPng}>
                  <I.ImageDown />
                </ToolButton>
            <DropdownMenu
              align="right"
              minWidth={240}
              trigger={({ open, toggle, ref }) => (
                <button
                  ref={ref}
                  data-tip="Plot settings"
                  data-tip-keys=","
                  aria-label="Plot settings"
                  className={cx("lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square", open && "lpFpfW_pressed")}
                  onClick={toggle}
                >
                  <I.Cog />
                </button>
              )}
            >
              {() => (
                // Detail type, as the sidebar's image controls have (the menu renders outside
                // the sidebar, so its inputs otherwise took the page's 16px).
                <div className="Hm7vBW_dropdown-edit-container h5m-settings Fn2NZa_fontDetail">
                  <div className="Hm7vBW_dropdown-header h5m-settings-header">
                    <span className="h5m-settings-title Fn2NZa_fontDetail">Cell markers</span>
                    <button
                      className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny"
                      disabled={markerSize === initial.marker.size && markerOpacity === initial.marker.opacity}
                      onClick={() => {
                        setMarkerSize(initial.marker.size);
                        setMarkerOpacity(initial.marker.opacity);
                      }}
                    >
                      <I.RotateCcw />
                      Reset
                    </button>
                  </div>
                  <div className="Hm7vBW_image-alignment-controls">
                    <ScrubField
                      label="Size"
                      icon={<I.Scale />}
                      value={markerSize}
                      min={0.5}
                      max={12}
                      step={0.05}
                      format={(v) => `${v.toFixed(1)}px`}
                      onChange={setMarkerSize}
                    />
                    <ScrubField
                      label="Opacity"
                      icon={<I.Opacity />}
                      value={markerOpacity * 100}
                      min={5}
                      max={100}
                      format={(v) => `${Math.round(v)}%`}
                      onChange={(v) => setMarkerOpacity(v / 100)}
                    />
                  </div>
                </div>
              )}
            </DropdownMenu>
              </div>
            </div>
          </div>

          <div className="Hm7vBW_bottom-left-toolbar-container">
            <div>
              <div className="Hm7vBW_plot-overlay-text Hm7vBW_plot-overlay Fn2NZa_fontDetail">
                <I.Cells />
                {visible.toLocaleString("en-US")} cells
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  );
}

// ------------------------------------------------------------- Images section ---

type ImageState = ImageControls;

/** After "Add cells": a dark pill naming the obs column the cells were written to,
 *  as the notebook would read it. Clicking it reveals the row in the sidebar. */
function AddedToast({
  count,
  obsKey,
  label,
  color,
  onShow,
  onDismiss,
}: {
  count: number;
  obsKey: string;
  label: string;
  color?: string;
  onShow: () => void;
  onDismiss: () => void;
}) {
  // 4s auto-dismiss, paused while hovered.
  const [paused, setPaused] = React.useState(false);
  const remaining = React.useRef(4000);
  const dismiss = React.useRef(onDismiss);
  dismiss.current = onDismiss;
  React.useEffect(() => {
    if (paused) return;
    const start = Date.now();
    const t = window.setTimeout(() => dismiss.current(), remaining.current);
    return () => {
      window.clearTimeout(t);
      remaining.current -= Date.now() - start;
    };
  }, [paused]);
  return (
    <motion.li
      className="h5m-toast"
      role="status"
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
    >
      <button
        type="button"
        className="h5m-toast-pill"
        data-tip="Show in sidebar"
        onClick={() => {
          onShow();
          onDismiss();
        }}
      >
        <span className="h5m-toast-icon">
          <I.Check />
        </span>
        <code>adata.obs[&quot;{obsKey}&quot;]</code>
        <span>
          {count.toLocaleString("en-US")} cell{count === 1 ? "" : "s"} →{" "}
          {color && <span className="h5m-toast-swatch" style={{ backgroundColor: color }} />}
          <b>{label}</b>
        </span>
      </button>
    </motion.li>
  );
}

/** Header thumbnail for an image row; hovering opens a larger preview. */
function ImageThumb({ src, name, visible, rotation }: { src: string; name: string; visible: boolean; rotation: number }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [at, setAt] = React.useState<{ x: number; y: number } | null>(null);
  const [dims, setDims] = React.useState<[number, number] | null>(null);
  return (
    <>
      <span
        ref={ref}
        className={cx("h5m-image-thumb", !visible && "is-hidden")}
        onPointerEnter={() => {
          const r = ref.current!.getBoundingClientRect();
          setAt({ x: r.left, y: r.bottom + 6 });
        }}
        onPointerLeave={() => setAt(null)}
      >
        <img src={src} alt="" draggable={false} style={{ transform: `rotate(${rotation}deg)` }} />
      </span>
      {typeof document !== "undefined" &&
        createPortal(
          <div className="h5m-product h5m-portal">
            <AnimatePresence>
              {at && (
                <motion.div
                  className="_0xt7Xa_container _0xt7Xa_visible h5m-image-preview"
                  style={{ position: "fixed", left: at.x, top: at.y, zIndex: 1000 }}
                  initial={{ opacity: 0, scale: 0.96, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98, y: -2, transition: { duration: 0.1 } }}
                  transition={{ type: "spring", stiffness: 500, damping: 34 }}
                >
                  <div className="h5m-image-preview-frame">
                    <img
                      src={src}
                      alt={name}
                      draggable={false}
                      style={{ transform: `rotate(${rotation}deg)`, opacity: visible ? 1 : 0.4 }}
                      onLoad={(e) => setDims([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])}
                    />
                  </div>
                  <div className="h5m-image-preview-caption Fn2NZa_fontDetail">
                    <span className="h5m-ellipsis">{name}</span>
                    {dims && <span className="Hm7vBW_missing-badge h5m-nowrap">{dims[0].toLocaleString("en-US")} × {dims[1].toLocaleString("en-US")}</span>}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>,
          document.body,
        )}
    </>
  );
}

function ImageItem({
  name,
  src,
  expanded,
  onToggle,
  image,
  setImage,
  onReset,
}: {
  onReset: () => void;
  src: string;
  expanded: boolean;
  onToggle: () => void;
  name: string;
  image: ImageState;
  setImage: React.Dispatch<React.SetStateAction<ImageState>>;
}) {
  const set = (k: keyof ImageState) => (v: number) => setImage((s) => ({ ...s, [k]: v }));
  return (
    <div className="lpG4HW_h5-tree-item Hm7vBW_show-on-hover-container">
      <div className="lpG4HW_header">
        <div className="lpG4HW_header-left Fn2NZa_fontBodySm">
          <button className={cx("lpG4HW_h5-tree-item-toggle", !expanded && "lpG4HW_collapsed")} onClick={onToggle}>
            <I.ChevronRight />
          </button>
          <ImageThumb src={src} name={name} visible={image.visible} rotation={image.rotation} />
          <div className="lpG4HW_header-title lpG4HW_clickable" onClick={onToggle} title={name}>
            {name}
          </div>
        </div>
        <div className="lpG4HW_header-actions">
          <DropdownMenu
            trigger={({ open, toggle, ref }) => (
              <div className={cx("Hm7vBW_show-on-hover", open && "Hm7vBW_force-show")}>
                <EllipsisTrigger open={open} toggle={toggle} refCb={ref} />
              </div>
            )}
          >
            {(close) => (
              <ImageMenu visible={image.visible} close={close} onToggle={() => setImage((s) => ({ ...s, visible: !s.visible }))} onReset={onReset} />
            )}
          </DropdownMenu>
          <div className="h5mj-container-88 h5mj-center-90" data-tip={image.visible ? "Hide image" : "Show image"}>
            <button
              className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square"
              onClick={() => setImage((s) => ({ ...s, visible: !s.visible }))}
            >
              {image.visible ? <I.Eye /> : <I.EyeClosed />}
            </button>
          </div>
        </div>
      </div>
      {expanded && (
        <div className="lpG4HW_body">
          <div className="Hm7vBW_background-image-controls">
            <div className="Hm7vBW_image-alignment-controls">
              <div className="Hm7vBW_full-span">
                <button className="lpFpfW_button lpFpfW_secondary lpFpfW_tiny">
                  <I.AutoAlign />
                  Run Auto Alignment
                </button>
              </div>
              <ScrubField label="Opacity" icon={<I.Opacity />} value={image.opacity} min={1} max={100} format={(v) => `${Math.round(v)}%`} onChange={set("opacity")} />
              <ScrubField label="Scale" icon={<I.Scale />} value={image.scale} min={1} format={(v) => `${Math.round(v)}%`} onChange={set("scale")} />
              <ScrubField label="Position " icon={<I.PositionX />} value={image.x} step={10} format={(v) => `${Math.round(v)}`} onChange={set("x")} />
              <div className="Hm7vBW_align-bottom-controls">
                <ScrubField icon={<I.PositionY />} value={image.y} step={10} format={(v) => `${Math.round(v)}`} onChange={set("y")} />
              </div>
              <ScrubField label="Rotation" icon={<I.Rotation />} value={image.rotation} format={(v) => `${Math.round(v)}°`} onChange={set("rotation")} />
              <div className="Hm7vBW_align-bottom-controls">
                <button
                  className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square"
                  onClick={() => setImage((s) => ({ ...s, rotation: s.rotation + 90 }))}
                >
                  <I.RotateCwSquare />
                </button>
                <button className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square">
                  <I.CenterlineH />
                </button>
                <button className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square">
                  <I.CenterlineV />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** components/formInput/numberScrubbable: drag the icon to change the value, or type. */
function ScrubField({
  label,
  icon,
  value,
  onChange,
  format,
  min = -Infinity,
  max = Infinity,
  step = 1,
}: {
  label?: string;
  icon: React.ReactNode;
  value: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
  min?: number;
  max?: number;
  step?: number;
}) {
  const [text, setText] = React.useState<string | null>(null);
  const start = React.useRef<{ x: number; v: number } | null>(null);
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  return (
    <div className="h5mj-container-202 h5mj-sm-207">
      {label && <label className="h5mj-title-205">{label}</label>}
      <div className="h5mj-subContainer-204">
        <div className="RUvsbq_input-container RUvsbq_sm RUvsbq_has-icon-left">
          <div className="RUvsbq_icon-left-container RUvsbq_icon-container">
            <div
              className="_3BugMW_icon-drag-wrapper"
              title="Drag to change value"
              role="slider"
              aria-valuenow={value}
              tabIndex={-1}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                start.current = { x: e.clientX, v: value };
              }}
              onPointerMove={(e) => {
                if (start.current) onChange(clamp(start.current.v + (e.clientX - start.current.x) * step));
              }}
              onPointerUp={() => (start.current = null)}
            >
              {icon}
            </div>
          </div>
          <input
            className="RUvsbq_input RUvsbq_grey"
            step="any"
            type="text"
            value={text ?? format(value)}
            onChange={(e) => setText(e.target.value)}
            onBlur={() => {
              const v = parseFloat(text ?? "");
              if (Number.isFinite(v)) onChange(clamp(v));
              setText(null);
            }}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          />
        </div>
      </div>
    </div>
  );
}

/** Evenly spaced subset of a polygon, for Plotly-style vertex handles. */
function simplify(poly: Pt[], n: number): Pt[] {
  if (poly.length <= n) return poly;
  return Array.from({ length: n }, (_, k) => poly[Math.floor((k * poly.length) / n)]);
}

/** Deterministic per-cell stagger for embedding morphs. */
function staggerOrder(n: number): Float32Array {
  const out = new Float32Array(n);
  let a = 5;
  for (let i = 0; i < n; i++) {
    a = (a * 1664525 + 1013904223) >>> 0;
    out[i] = a / 4294967296;
  }
  return out;
}
