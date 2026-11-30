"use client";

// Data → IGV, looped: a workflow's BAM lands in the Data tree, it's selected (the sidebar swaps
// to its info and provenance), Open, the console asks for a reference genome (its "Select
// Reference Genome" modal, as on a file's first view), and the IGV viewer builds up track by
// track: coverage rises, the reads stack in, the gene model draws across.
//
// Choreography (one lead per beat; the shell never moves):
//   land    the new row arrives and the rows below make room (transform only)
//   select  the cursor clicks it; the sidebar crossfades in place
//   open    the cursor presses Open; the page swaps under the shell ("No Reference")
//   genome  the modal comes up; the cursor opens the list, picks Mouse (GRCm39/mm39), Save
//   build   the browser fades in, then coverage → reads → genes, each as the last settles
//   hold    ~3s on the finished viewer, then crossfade back to the start
// Runs only while on screen. With reduced motion it rests on the finished viewer.

import classNames from "classnames";
import * as React from "react";

import { ConsoleRoot } from "../ConsoleRoot";
import { LANDED_FILE, LANDED_FILE_EVENTS, ROOT_ITEMS, SELECTED_FILE } from "../demo";
import { AppShell } from "../shell/AppShell";
import { PageHeader } from "../shell/PageHeader";
import { DataButtonBar } from "../screens/DataScreen";
import { DataIgvPage } from "../screens/DataIgvScreen";
import { DataSidebar } from "../screens/data/DataSidebar";
import { DataTree, type Node, type RowExtra } from "../screens/data/DataTree";
import { GenomeSelectModal } from "../screens/data/GenomeSelectModal";
import page from "../vendor/pages/LatchData/index.module.css";
import a from "./data.module.css";

const W = 1280;
const H = 800;
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

/** Beat times (ms from the start of a loop). The cursor takes 650ms to travel. */
const T = {
  land: 700,
  cursorIn: 1300,
  toRow: 1450,
  clickRow: 2150,
  toOpen: 2700,
  clickOpen: 3350,
  open: 3500,
  modalIn: 3750,
  toSelect: 4050,
  clickSelect: 4750,
  toGenome: 5150,
  clickGenome: 5900,
  toSave: 6250,
  clickSave: 6950,
  build: 7100,
  reset: 12300,
  back: 12500,
  clearIgv: 13000,
  loop: 13500,
} as const;
const TRAVEL = 650;
const PRESS = 110;

/** igv's coverage band at the top of the alignment track (igv's default coverage height). */
const COVERAGE_H = 50;

const CURSOR_START: [number, number] = [760, 560];
const GENOME = "mm39";
const REFERENCE = "Mouse (GRCm39/mm39)";

type State = {
  landed: boolean;
  selected: "h5ad" | "bam";
  page: "data" | "igv";
  cursor: [number, number];
  cursorShown: boolean;
  pressed: boolean;
  openPressed: boolean;
  modalOpen: boolean;
  dropdownOpen: boolean;
  hoverId?: string;
  genome?: string;
  /** The file's saved reference (set on Save; the header chip shows it). */
  reference?: string;
  /** igv's browser is showing (it stays hidden until a reference is picked). */
  igvShown: boolean;
};
const INITIAL: State = {
  landed: false,
  selected: "h5ad",
  page: "data",
  cursor: CURSOR_START,
  cursorShown: false,
  pressed: false,
  openPressed: false,
  modalOpen: false,
  dropdownOpen: false,
  igvShown: false,
};
const FINAL: State = { ...INITIAL, landed: true, selected: "bam", page: "igv", genome: GENOME, reference: GENOME, igvShown: true };

// The root column, with the landed file sorted in after the folders.
const [SHARED, ...REST] = ROOT_ITEMS;
const FOLDERS = REST.filter((x) => x.kind === "folder");
const FILES = REST.filter((x) => x.kind !== "folder");
const NEW_INDEX = FOLDERS.length; // index among the positioned rows (Shared sits above them)

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(m.matches);
    const on = () => setReduced(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** Reveals igv's alignment and gene tracks (inside its shadow root), starting `delay` ms from now. */
function revealIgv(root: ShadowRoot, delay: number): Animation[] {
  const cc = root.querySelector(".igv-column-container");
  if (cc == null) return [];
  const anims: Animation[] = [];
  // No browser shows until a reference is picked: it fades in, then the tracks build.
  anims.push(root.host.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay, easing: EASE_OUT, fill: "both" }));
  delay += 300;
  const columns = [...cc.children].filter((c) => /\bigv-[a-z-]*column\b/.test(c.className));
  // Cover rises, then the reads stack top-down, then the gene model wipes left to right.
  const cov = 650;
  const reads = 850;
  const genes = 600;
  const genesAt = delay + cov + reads - 250;
  for (const col of columns) {
    const rows = col.classList.contains("igv-column")
      ? [...col.querySelectorAll<HTMLElement>(":scope > .igv-viewport")]
      : ([...col.children] as HTMLElement[]);
    if (rows.length < 2) continue;
    const [alignment, gene] = rows.slice(-2);
    const clips = col.classList.contains("igv-column") || col.classList.contains("igv-axis-column");
    if (clips) {
      const hPx = alignment.offsetHeight;
      anims.push(
        alignment.animate(
          [
            { clipPath: `inset(${COVERAGE_H}px 0 ${hPx - COVERAGE_H}px 0)`, offset: 0, easing: EASE_OUT },
            { clipPath: `inset(0 0 ${hPx - COVERAGE_H}px 0)`, offset: cov / (cov + reads), easing: EASE_OUT },
            { clipPath: "inset(0 0 0 0)", offset: 1 },
          ],
          { duration: cov + reads, delay, fill: "both" },
        ),
        gene.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], {
          duration: genes,
          delay: genesAt,
          easing: EASE_OUT,
          fill: "both",
        }),
      );
    } else {
      // Track chrome (gear, drag handle, scrollbar) appears as its track finishes.
      anims.push(
        alignment.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 200,
          delay: delay + cov + reads - 100,
          fill: "both",
        }),
        gene.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: genesAt + genes - 100, fill: "both" }),
      );
    }
  }
  return anims;
}

/** Classic pointer, drawn at 1x; its tip is at (2, 1). */
const Pointer = () => (
  <svg width="18" height="22" viewBox="0 0 18 22" aria-hidden>
    <path
      d="M2 1.5v16.2l4.3-4.1 2.9 6.6 2.7-1.2-2.8-6.4h6z"
      fill="#111"
      stroke="#fff"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  </svg>
);

export function DataAnimation({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  const [s, setS] = React.useState<State>(INITIAL);
  const frame = React.useRef<HTMLDivElement>(null);
  const igvRoot = React.useRef<ShadowRoot | null>(null);
  const anims = React.useRef<Animation[]>([]);
  /** A point on an element, in the frame's own 1280×800 px (whatever scale it's shown at). */
  const point = React.useCallback((sel: string, fx = 0.5, fy = 0.5, dx = 0, dy = 0): [number, number] | null => {
    const el = frame.current;
    const t = el?.querySelector(sel);
    if (el == null || t == null) return null;
    const box = el.getBoundingClientRect();
    const k = box.width / W || 1;
    const r = t.getBoundingClientRect();
    return [
      Math.round((r.left - box.left + r.width * fx) / k + dx),
      Math.round((r.top - box.top + r.height * fy) / k + dy),
    ];
  }, []);

  // The loop, only while the frame is on screen.
  React.useEffect(() => {
    if (reduced) {
      setS(FINAL);
      return;
    }
    const el = frame.current;
    if (el == null) return;
    let timers: number[] = [];
    const clear = () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers = [];
    };
    const cancelIgv = () => {
      anims.current.forEach((x) => x.cancel());
      anims.current = [];
    };
    const at = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
    const set = (patch: Partial<State>) => setS((x) => ({ ...x, ...patch }));
    const moveTo = (sel: string, fx?: number, fy?: number, dx?: number, dy?: number) => {
      const p = point(sel, fx, fy, dx, dy);
      if (p != null) set({ cursor: p });
    };
    const click = (ms: number, then: Partial<State>, extra?: Partial<State>) => {
      at(ms, () => set({ pressed: true, ...extra }));
      at(ms + PRESS, () => set({ pressed: false, ...then }));
    };
    const cycle = () => {
      at(T.land, () => set({ landed: true }));
      at(T.cursorIn, () => set({ cursorShown: true }));
      // Select the new file, then Open it.
      at(T.toRow, () => moveTo("[data-anim=new-row]", 0, 0.5, 96));
      click(T.clickRow, { selected: "bam" });
      at(T.toOpen, () => moveTo("[data-anim=bam-sidebar] [data-testid=sb-open]", 0.5, 0.5, -8, 2));
      click(T.clickOpen, { openPressed: false }, { openPressed: true });
      at(T.open, () => {
        set({ page: "igv" });
        cancelIgv();
      });
      // First view of the file: the console asks for a reference genome.
      at(T.modalIn, () => set({ modalOpen: true }));
      at(T.toSelect, () => moveTo("[data-testid=genome-select]", 0.3, 0.5));
      click(T.clickSelect, { dropdownOpen: true });
      at(T.toGenome, () => moveTo(`[data-genome=${GENOME}]`, 0, 0.5, 64));
      at(T.toGenome + TRAVEL - 60, () => set({ hoverId: GENOME }));
      click(T.clickGenome, { genome: GENOME, dropdownOpen: false, hoverId: undefined });
      at(T.toSave, () => moveTo("[data-testid=genome-save]", 0.5, 0.5, 0, 2));
      click(T.clickSave, { modalOpen: false, cursorShown: false, reference: GENOME });
      // The browser loads on the chosen genome and builds.
      at(T.build, () => {
        set({ igvShown: true });
        if (igvRoot.current != null) anims.current = revealIgv(igvRoot.current, 0);
      });
      at(T.reset, () => set({ landed: false, selected: "h5ad", cursor: CURSOR_START, igvShown: false }));
      at(T.back, () => set({ page: "data" }));
      // Once the viewer is out of sight, put it back to its first-view state.
      at(T.clearIgv, () => {
        cancelIgv();
        set({ genome: undefined, reference: undefined, modalOpen: false, dropdownOpen: false });
      });
      at(T.loop, () => {
        timers = [];
        cycle();
      });
    };
    const io = new IntersectionObserver(
      ([e]) => {
        clear();
        cancelIgv();
        setS(INITIAL);
        if (e.isIntersecting) cycle();
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clear();
      cancelIgv();
    };
  }, [reduced, point]);

  const sel = (name: string): Partial<Node> => {
    const on = (s.selected === "h5ad" && name === SELECTED_FILE.name) || (s.selected === "bam" && name === LANDED_FILE.name);
    return { selected: on, final: on };
  };
  const nodes: Node[] = [
    { name: SHARED.name, kind: SHARED.kind },
    ...FOLDERS.map((x) => ({ name: x.name, kind: x.kind })),
    { name: LANDED_FILE.name, kind: "file" as const, ...sel(LANDED_FILE.name) },
    ...FILES.map((x) => ({ name: x.name, kind: x.kind, ...sel(x.name) })),
  ];
  const landed = String(s.landed);
  const rowExtra: RowExtra = (_n, i) => {
    if (i < NEW_INDEX) return undefined;
    const isNew = i === NEW_INDEX;
    return {
      className: classNames(a.rowMoves, isNew ? a.rowNew : a.rowBelow),
      attrs: { "data-landed": landed, ...(isNew && { "data-anim": "new-row" }) },
    };
  };
  const [cx, cy] = s.cursor;

  return (
    <ConsoleRoot width={W} height={H} className={className}>
      <div ref={frame} className={a.frame}>
        <AppShell active="data">
          <div className={a.stage}>
            <div className={a.layerData} data-on={String(s.page === "data")}>
              <div className={page["container"]}>
                <div className={page["work-area"]}>
                  <PageHeader title="Data" actions={<DataButtonBar />} />
                  <div className={page["fs-container"]}>
                    <DataTree columns={[nodes]} className={page["fs"]} rowExtra={rowExtra} />
                  </div>
                </div>
                <div className={a.sidebarStack}>
                  <div className={a.swap} data-shown={String(s.selected === "h5ad")}>
                    <DataSidebar file={SELECTED_FILE} />
                  </div>
                  <div
                    className={classNames(a.swap, a.sidebarOver)}
                    data-shown={String(s.selected === "bam")}
                    data-open-pressed={String(s.openPressed)}
                    data-anim="bam-sidebar"
                  >
                    <DataSidebar file={LANDED_FILE} events={LANDED_FILE_EVENTS} />
                  </div>
                </div>
              </div>
            </div>
            <div className={a.layerIgv} data-on={String(s.page === "igv")} data-igv-shown={String(s.igvShown)}>
              <DataIgvPage
                onIgvReady={(r) => (igvRoot.current = r)}
                referenceLabel={s.reference != null ? REFERENCE : "No Reference"}
              />
            </div>
          </div>
        </AppShell>
        <GenomeSelectModal
          state={{ value: s.genome, dropdownOpen: s.dropdownOpen, hoverId: s.hoverId }}
          overlayClassName={a.modalOverlay}
          dialogClassName={a.modalDialog}
          overlayStyle={{ pointerEvents: "none" }}
          open={s.modalOpen}
        />
        <div
          className={a.cursor}
          data-shown={String(s.cursorShown)}
          data-pressed={String(s.pressed)}
          style={{ transform: `translate(${cx - 2}px, ${cy - 1}px)` }}
          aria-hidden
        >
          <Pointer />
        </div>
      </div>
    </ConsoleRoot>
  );
}
