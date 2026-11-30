"use client";

// Data → Plots, looped: a notebook cell reads a file straight out of Data. The cell's
// w_ldata_picker ("AnnData file") is empty; the cursor presses its Select File, and the console's
// Data picker comes up (components/ldataSelector LDataSelectorModal: the same Miller-column tree
// and info sidebar as the Data page). The cursor picks mouse_brain.h5ad (the sidebar swaps from
// the workspace root to the file, and Select enables, as it does once an acceptable node is
// selected), then Select. The picker fills with the file's latch:// path, the change re-runs the
// cell, and its w_h5 opens the file in the h5 viewer: it comes up under "Updating…", then the
// viewer fades up.
//
// Choreography (one lead per beat; the shell never moves):
//   open     the cursor presses Select File; the Data modal comes up over the frame
//   pick     the cursor clicks mouse_brain.h5ad; the row highlights, the sidebar crossfades
//   select   the cursor presses Select; the modal goes, the path lands in the picker
//   run      the cell shows Running; the h5 viewer enters, held back under "Updating…"
//   render   the viewer fades up
//   hold     ~3s on the viewer, then crossfade back to the empty picker
// Design changes (Nathan, 2026-11-27), as in the Plots animation: no Edit Mode shell in the
// header, and the outline is collapsed.
// Runs only while on screen. With reduced motion it rests on the rendered plot.

import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { ConsoleRoot } from "../../ConsoleRoot";
import { NOTEBOOK, ROOT_ITEMS, SELECTED_FILE } from "../../demo";
import { DataSidebar } from "../../screens/data/DataSidebar";
import { DataTree, type Node, type RowExtra } from "../../screens/data/DataTree";
import sideJss from "../../screens/data/sidebar.module.css";
import { CodeCell, MarkdownCell, NewCellBarInline, NewCellBarLastRow } from "../../screens/plots/cells";
import { NotebookHeader } from "../../screens/plots/NotebookHeader";
import { NotebookNavtree, type OutlineNode } from "../../screens/plots/NotebookNavtree";
import { Tip } from "../../screens/plots/notebookParts";
import { H5Widget } from "../../screens/plots/H5Widget";
import { CollapsedSidebar } from "../../screens/PlotsScreen";
import { AppShell } from "../../shell/AppShell";
import { Button } from "../../vendor/components/button";
import field from "../../vendor/components/formInput/index.module.css";
import modal from "../../vendor/components/newModal/index.module.css";
import widgets from "../../vendor/components/plots/transform/widgets/index.module.css";
import info from "../../vendor/components/sidebar/info/index.module.css";
import side from "../../vendor/components/sidebar/index.module.css";
import theme from "../../vendor/css/theme.module.css";
import page from "../../vendor/pages/PlotsNotebook/index.module.css";
import { CELL_NAME, CELL_SOURCE, INTRO, INTRO_SOURCE, PICKER_LABEL, ROOT_NODE, WIDGET_LABEL } from "./dataPlotsDemo";
import a from "./dataPlots.module.css";

const W = 1280;
const H = 800;
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

/** Beat times (ms from the start of a loop). The cursor takes 650ms to travel. */
const T = {
  cursorIn: 450,
  toPicker: 550,
  clickPicker: 1250,
  modalIn: 1360,
  toRow: 1700,
  clickRow: 2400,
  toSelect: 2750,
  clickSelect: 3450,
  run: 3750,
  render: 4950,
  reset: 9700,
  settle: 10150,
  loop: 10300,
} as const;
const PRESS = 110;

const CURSOR_START: [number, number] = [900, 560];
const FILE = SELECTED_FILE.name;

type Cell = "idle" | "running" | "ran";
type State = {
  cursor: [number, number];
  cursorShown: boolean;
  pressed: boolean;
  pickerPressed: boolean;
  selectPressed: boolean;
  modalOpen: boolean;
  /** The file is selected in the modal's tree. */
  picked: boolean;
  /** The picker's value (the file's latch:// path once Select is pressed). */
  value: string;
  cell: Cell;
  /** Crossfading back to the start (the live cells fade over a copy at the start state). */
  resetting: boolean;
};
const INITIAL: State = {
  cursor: CURSOR_START,
  cursorShown: false,
  pressed: false,
  pickerPressed: false,
  selectPressed: false,
  modalOpen: false,
  picked: false,
  value: "",
  cell: "idle",
  resetting: false,
};
const FINAL: State = { ...INITIAL, picked: true, value: SELECTED_FILE.path, cell: "ran" };

const OUTLINE: OutlineNode[] = [{ kind: "cell", name: CELL_NAME, icon: <Icon.Hammer />, hasWidgets: true }];

/** Elements an insertion pushes down; they glide (or, pushed far, show up in place). */
const FLIP = [
  "[data-layer=live] [data-anim=cell] [class*=transform-output-container]",
  "[data-layer=live] [data-anim=cell] [class*=cell-out-bottom]",
  "[data-layer=live] [data-anim=last-row]",
];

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

// >>> The cell's widgets

/** The ldata_picker widget (components/plots/transform/widgets, the "ldata_picker" branch):
 *  doWrapWithTooltip's container, then FormInputText with its "Select File" side action. */
function LDataPicker({ value, disabled }: { value: string; disabled: boolean }) {
  return (
    <Tip className={classNames(widgets["w-tooltip-container"], widgets["w-component-base-container"])}>
      <div
        className={classNames(widgets["w-container"], theme["fontDetail"], widgets["highlightable"])}
        data-cell-id="picker"
      >
        <div className={a.formRow}>
          <label className={a.formTitle}>{PICKER_LABEL}</label>
          <div className={a.formSub}>
            <div className={classNames(field["input-container"], field["md"])}>
              <input
                type="text"
                className={classNames(field["input"], widgets["w-input"], field["grey"], {
                  [field["disabled"]]: disabled,
                })}
                value={value}
                readOnly
                tabIndex={-1}
                data-anim="picker-input"
              />
              <Button
                disabled={disabled}
                variant="secondary"
                iconLeft={<Icon.File />}
                data-testid="picker-select-file"
              >
                Select File
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Tip>
  );
}

/** The notebook's cells at one state. Rendered twice: live, and a copy at the start state that
 *  the loop crossfades back to. */
function Cells({ s, layer }: { s: State; layer: "live" | "start" }) {
  const running = s.cell === "running";
  const plotShown = s.cell !== "idle";
  return (
    <div
      className={classNames(page["cells-container"], a.cells)}
      data-layer={layer}
      data-picker-pressed={String(s.pickerPressed)}
      aria-hidden={layer === "start" || undefined}
    >
      {/* The notebook's note above the picker: what it is and what to do. */}
      <NewCellBarInline id="new-cell-bar-0" />
      <MarkdownCell cellId="intro" source={INTRO_SOURCE} testId="markdown-cell">
        <h2>{INTRO.title}</h2>
        <p>{INTRO.body}</p>
      </MarkdownCell>
      {/* No insert bar between the note and the picker's cell, so the two read as one. */}
      <div data-anim="cell">
        <CodeCell
          cellId="clusters"
          tfId={1}
          runCount={s.cell === "ran" ? 2 : 1}
          name={CELL_NAME}
          source={CELL_SOURCE}
          collapsed
          // Design change (Nathan, 2026-11-27): just the cell's widgets: no outline (only on
          // hover), no header, no output rows.
          outlineOnHover
          bare
          outputs={s.cell === "ran" ? ["adata", "picker"] : ["picker"]}
          running={running}
          widgets={
            <>
              <LDataPicker value={s.value} disabled={running} />
              {plotShown && (
                <H5Widget running={running} className={a.widget} data-drawn={String(s.cell === "ran")} />
              )}
            </>
          }
          testId="code-cell"
        />
      </div>

      <div data-anim="last-row">
        <NewCellBarLastRow id="new-cell-bar-2" />
      </div>
    </div>
  );
}

// >>> The Data picker modal

/** components/sidebar/info KeyValuePair. */
function KeyValue({ k, value }: { k: string; value: string }) {
  return (
    <div className={info["meta-entry"]}>
      <div className={info["key"]}>
        <div className={info["key-text"]}>{k}</div>
      </div>
      <div className={info["value"]}>
        <div className={info["value-text"]}>{value}</div>
      </div>
    </div>
  );
}

/** LDataSidebar inModal for the workspace root (what the tree selects before a pick): no
 *  collapse button, no actions; "Account Root", its Workspace Id and Data Id. */
function RootSidebar() {
  return (
    <div className={side["collapse-container"]} role="button" tabIndex={0} aria-expanded>
      <div className={side["container"]}>
        <div className={side["data-container"]}>
          <div className={side["data-layout-container"]}>
            <div className={side["title-container"]}>
              <div className={side["title"]}>{ROOT_NODE.name}</div>
              <div className={side["description"]}>
                <div className={sideJss.description}>Account Root</div>
              </div>
            </div>
            <div className={classNames(info["basic-section"], info["lone-basic-section"], sideJss.metadata)}>
              <KeyValue k="Workspace Id" value={ROOT_NODE.workspaceId} />
              <KeyValue k="Data Id" value={ROOT_NODE.dataId} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const [SHARED, ...REST] = ROOT_ITEMS;

/** LDataSelectorModal (components/ldataSelector) as the ldata_picker opens it: titled with the
 *  widget's label, file_type "file", no extra controls. The modal's JSS is in the CSS module. */
function LDataSelectorModal({ s }: { s: State }) {
  const nodes: Node[] = [
    { name: SHARED.name, kind: SHARED.kind },
    ...REST.map((x) => ({
      name: x.name,
      kind: x.kind,
      selected: s.picked && x.name === FILE,
      final: s.picked && x.name === FILE,
    })),
  ];
  const rowExtra: RowExtra = (n) => (n.name === FILE ? { attrs: { "data-anim": "pick-row" } } : undefined);
  return (
    <div
      className={classNames(modal["overlay"], a.modalOverlay)}
      style={{ display: "flex", pointerEvents: "none" }}
      data-open={String(s.modalOpen)}
    >
      <div className={classNames(modal["modal"], a.selectorModal)} role="dialog" aria-label={PICKER_LABEL}>
        <div className={classNames(modal["modal-vert-flow"], a.selectorVert, a.modalDialog)}>
          <div className={a.modalContent}>
            <div className={a.selector}>
              <div className={a.topButtonRow}>
                <div className={a.subControlsRow}>
                  <p className={a.selectorTitle}>{PICKER_LABEL}</p>
                </div>
                <div className={a.subControlsRow}>
                  <Tip>
                    <Button ariaLabel="Search Data" iconLeft={<Icon.Search className="icon" />} variant="secondary" />
                  </Tip>
                  <Tip>
                    <Button
                      ariaLabel="Create Folder"
                      iconLeft={<Icon.FolderPlus className="icon" />}
                      variant="secondary"
                    />
                  </Tip>
                  <Button ariaLabel="Upload Data" iconLeft={<Icon.UploadCloud className="icon" />} variant="secondary">
                    Upload Files
                  </Button>
                  <Button ariaLabel="Close Modal" iconLeft={<Icon.X className="icon" />} variant="text" />
                </div>
              </div>
              <div className={a.selectorBody}>
                <div className={a.ldataContainer}>
                  <DataTree columns={[nodes]} className={a.ldataTree} rowExtra={rowExtra} />
                </div>
                <div className={a.sidebarStack}>
                  <div className={a.swap} data-shown={String(!s.picked)}>
                    <RootSidebar />
                  </div>
                  <div className={classNames(a.swap, a.sidebarOver, a.inModal)} data-shown={String(s.picked)}>
                    <DataSidebar file={SELECTED_FILE} />
                  </div>
                </div>
              </div>
              <div className={a.controlsRow} data-select-pressed={String(s.selectPressed)}>
                <div className={a.subControlsRow} />
                <div className={a.subControlsRow}>
                  <Button variant="secondary" size="md">
                    Cancel
                  </Button>
                  <Button size="md" disabled={!s.picked} data-testid="selector-select">
                    Select
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// >>> The animation

export function DataPlotsAnimation({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  const [s, setS] = React.useState<State>(INITIAL);
  const frame = React.useRef<HTMLDivElement>(null);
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
      at(T.cursorIn, () => set({ cursorShown: true }));
      // Select File opens the Data picker.
      at(T.toPicker, () => moveTo("[data-layer=live] [data-testid=picker-select-file]", 0.5, 0.5, -6, 2));
      click(T.clickPicker, { pickerPressed: false }, { pickerPressed: true });
      at(T.modalIn, () => set({ modalOpen: true }));
      // Pick the file in the tree, then Select.
      at(T.toRow, () => moveTo("[data-anim=pick-row]", 0, 0.5, 92));
      click(T.clickRow, { picked: true });
      at(T.toSelect, () => moveTo("[data-testid=selector-select]", 0.5, 0.5, -4, 2));
      click(
        T.clickSelect,
        { selectPressed: false, modalOpen: false, cursorShown: false, value: SELECTED_FILE.path },
        { selectPressed: true },
      );
      // The new value re-runs the cell; its plot renders from the file.
      at(T.run, () => set({ cell: "running" }));
      at(T.render, () => set({ cell: "ran" }));
      // Back to the start: crossfade to the start copy, reset under it, swap back.
      at(T.reset, () => set({ resetting: true }));
      at(T.settle, () => set({ ...INITIAL, resetting: true }));
      at(T.loop, () => {
        set({ resetting: false });
        timers = [];
        cycle();
      });
    };
    const io = new IntersectionObserver(
      ([e]) => {
        clear();
        setS(INITIAL);
        if (e.isIntersecting) cycle();
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clear();
    };
  }, [reduced, point]);

  // FLIP: what the plot pushes down glides to its new place (transform only).
  const lastTops = React.useRef(new Map<string, number>());
  React.useLayoutEffect(() => {
    const el = frame.current;
    if (el == null) return;
    const k = el.getBoundingClientRect().width / W || 1;
    const seen = new Map<string, number>();
    for (const sel of FLIP) {
      el.querySelectorAll<HTMLElement>(sel).forEach((n, i) => {
        const key = `${sel}#${i}`;
        const top = n.getBoundingClientRect().top / k;
        seen.set(key, top);
        const before = lastTops.current.get(key);
        if (reduced || s.resetting || before == null || Math.abs(before - top) < 0.5) return;
        if (Math.abs(before - top) > 160) {
          // Pushed past a whole figure: it shows up in its new place rather than sliding across it.
          n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 160, easing: EASE_OUT, fill: "backwards" });
          return;
        }
        n.animate([{ transform: `translateY(${before - top}px)` }, { transform: "none" }], {
          duration: 420,
          easing: EASE_OUT,
        });
      });
    }
    lastTops.current = seen;
  });

  const [cx, cy] = s.cursor;

  return (
    <ConsoleRoot width={W} height={H} className={className}>
      <div ref={frame} className={a.frame}>
        <AppShell active="plots">
          <div style={{ display: "flex", flex: 1, minHeight: 0, minWidth: 0 }}>
            <div className={page["page-container"]}>
              <div className={page["container"]} data-testid="notebook-container">
                <NotebookHeader
                  title={NOTEBOOK}
                  colors={["#327E09", "#FFC6A9"]}
                  tabs={["Spatial", "Marker genes"]}
                  activeTab={0}
                  editMode={false}
                />
                <div className={page["work-area"]}>
                  <NotebookNavtree outline={OUTLINE} collapsed />
                  <div className={`${page["plot-layout"]} ${page["dev-mode"]}`} data-testid="plot-layout">
                    <div className={a.cellsStack} data-resetting={String(s.resetting)}>
                      <Cells s={s} layer="live" />
                      <Cells s={INITIAL} layer="start" />
                    </div>
                  </div>
                </div>
              </div>
              <CollapsedSidebar />
            </div>
          </div>
        </AppShell>
        <LDataSelectorModal s={s} />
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
