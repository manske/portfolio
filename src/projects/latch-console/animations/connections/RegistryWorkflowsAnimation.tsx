"use client";

// Registry → Workflows, looped: nf-core/rnaseq's launch form has an empty samplesheet. The cursor
// picks Import Rows → From Registry, and the console's Registry picker (components/catalog/
// catalogParamInputModal) opens on the "Mouse brain samples" table: the record grid, read-only,
// with a checkbox per record. Select all, Next; the "Match Columns" step shows each samplesheet
// column already matched to a table property (the console's own defaults: the closest compatible
// column by name). Import ("Importing…"), and the records land in the samplesheet as its rows.
//
// The console's picker has three steps (Select Table → records → Match Columns). The first is
// skipped here, as the console skips it when the samplesheet param allows a single table
// (allowed_tables): the picker then opens straight on that table, with no Previous button.
//
// Choreography (one lead per beat; the shell never moves):
//   import   the cursor opens Import Rows and picks From Registry
//   picker   the scrim and the records dialog come up over the form (one entrance), on every
//            record in the study's table
//   filter   "+ Filter" → Assay → its value select → Bulk RNA-seq: the other records fade, and
//            the run's six close up (the same filter as the Registry loop)
//   select   the cursor checks the header's select-all; every row's box checks with it, Next enables
//   match    Next: the dialog swaps to Match Columns in place (a short crossfade, as the console's
//            instant modal swap); the cursor travels to Import while the mapping reads
//   import   Import → "Importing…"; the dialog closes and the rows arrive in the sheet as one
//            block, the content below making room (transform and clip only); the errors clear
//   hold     ~3s on the filled form, then crossfade back to the start
// Runs only while on screen. With reduced motion it rests on the filled form.

import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { ConsoleRoot } from "../../ConsoleRoot";
import { REGISTRY_RECORDS, REGISTRY_TABLE, fastq, type RegistryRecord } from "../../demo";
import { EnumBean, FilterToolbar, type RegistryFilterUi } from "../../screens/RegistryScreen";
import { WorkflowsScreen, type WorkflowsAnimState } from "../../screens/WorkflowsScreen";
import { SelectIcon, SequenceFileIcon } from "../../screens/registry/icons";
import j from "../../screens/registry/registry.module.css";
import lg from "../../screens/workflows/legacy.module.css";
import { Button } from "../../vendor/components/button";
import cb from "../../vendor/components/checkbox/index.module.css";
import dd from "../../vendor/components/dropdown/index.module.css";
import { Input as InputIcon } from "../../vendor/components/icons/input";
import { Loader } from "../../vendor/components/icons/loader";
import jb from "../../vendor/components/jellybean/index.module.css";
import modal from "../../vendor/components/newModal/index.module.css";
import spin from "../../vendor/components/spinner/index.module.css";
import theme from "../../vendor/css/theme.module.css";
import { glideScroll, scrollTopToReveal } from "../scroll";
import a from "./registryWorkflows.module.css";

const W = 1280;
const H = 800;
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

/** The filter: Assay is Bulk RNA-seq, which leaves the run's six samples.
 *  Design change (Nathan, 2026-11-29): the picker shows every record in the study, and its filter
 *  is an enum select (see RegistryScreen's FilterToolbar). */
const FILTER_COLUMN = "assay";
const FILTER_VALUE = "Bulk RNA-seq";
const OPTIONS = [...new Set(REGISTRY_RECORDS.map((r) => r.assay!))];
const EXCLUDED: ReadonlySet<string> = new Set(REGISTRY_RECORDS.filter((r) => r.assay !== FILTER_VALUE).map((r) => r.id));
const NONE: ReadonlySet<string> = new Set();

/** Beat times (ms from the start of a loop). The cursor takes 650ms to travel. */
const T = {
  cursorIn: 450,
  toImport: 500,
  clickImport: 1250,
  toRegistry: 1500,
  clickRegistry: 2250,
  toAdd: 2800,
  clickAdd: 3550,
  toColumn: 3900,
  clickColumn: 4700,
  toSelect: 5050,
  clickSelect: 5850,
  toOption: 6200,
  clickOption: 7000,
  /** Once the value is picked: the other records fade, then the six close up. */
  dim: 7150,
  close: 7400,
  toAll: 7900,
  clickAll: 8650,
  toNext: 9050,
  clickNext: 9800,
  toImportBtn: 10300,
  clickImportBtn: 11050,
  land: 11600,
  /** Once the rows have landed, the form scrolls so the whole sheet is in view. */
  reveal: 12200,
  reset: 15100,
  back: 15450,
  show: 15500,
  loop: 16100,
} as const;
const TRAVEL = 650;
const PRESS = 110;
/** The sheet opening to its rows (and everything below making room). */
const ARRIVE = 480;

const CURSOR_START: [number, number] = [700, 470];

type Dialog = "none" | "records" | "match";
type State = WorkflowsAnimState & {
  dialog: Dialog;
  /** Every record is checked (the header's select-all). */
  checked: boolean;
  /** The cursor rests on the select-all box (the checkbox's hover). */
  allHover: boolean;
  /** Import was pressed: the console's "Importing…" while it fetches the records. */
  importing: boolean;
  /** The primary button the cursor rests on (the console's primary hover). */
  hoverBtn?: "next" | "import";
  /** The picker's filter toolbar, and the records it fades and removes. */
  filter: RegistryFilterUi;
  dimmed: ReadonlySet<string>;
  removed: ReadonlySet<string>;
  cursor: [number, number];
  cursorShown: boolean;
  pressed: boolean;
  /** The dropdown row being pressed (the console's option-row :active scale). */
  pressRow: boolean;
  /** The page is faded out for the loop's reset. */
  fading: boolean;
};
const INITIAL: State = {
  filled: false,
  importOpen: false,
  registryHover: false,
  launchReady: true,
  launchHover: false,
  launchLit: false,
  dialog: "none",
  checked: false,
  allHover: false,
  importing: false,
  filter: {},
  dimmed: NONE,
  removed: NONE,
  cursor: CURSOR_START,
  cursorShown: false,
  pressed: false,
  pressRow: false,
  fading: false,
};
const FINAL: State = { ...INITIAL, filled: true };

type Box = { top: number; bottom: number };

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

// --- the records dialog's grid (components/catalog/catalogTableGrid, readonly, with checkboxes) ---
// Markup and classes as the Registry replica (screens/RegistryScreen), which isn't split into
// exportable parts; the styles are its own module. In the picker the grid is read-only: the
// checkbox and data cells take the grid's uneditableData background, there's no add-row strip
// and no add-column control.

const COL_W = 224;
const ROW_H = 34;
const LINE = "rgb(223, 225, 230)";

type Col = { key: string; name: string; icon: React.ReactNode };
const COLS: Col[] = [
  { key: "region", name: "Region", icon: <SelectIcon /> },
  { key: "assay", name: "Assay", icon: <SelectIcon /> },
  { key: "replicate", name: "Replicate", icon: <Icon.Hash className="icon" /> },
  { key: "animal", name: "Animal", icon: <SelectIcon /> },
  { key: "rin", name: "RIN", icon: <Icon.Hash className="icon" /> },
  { key: "r1", name: "FASTQ R1", icon: <Icon.File className="icon" /> },
  { key: "r2", name: "FASTQ R2", icon: <Icon.File className="icon" /> },
  { key: "strandedness", name: "Strandedness", icon: <SelectIcon /> },
];

const vLines = (n: number, from = 0) =>
  Array.from({ length: n }, (_, i) => {
    const x = from + i * COL_W;
    return `transparent ${x - 1}px, ${LINE} ${x - 1}px, ${LINE} ${x}px, transparent ${x}px`;
  }).join(", ");
const hLine = `linear-gradient(transparent 0px, transparent ${ROW_H - 1}px, ${LINE} ${ROW_H - 1}px)`;

/** components/checkbox, size sm (its check glyph as the console draws it). */
const Checkbox = ({ checked, hover = false }: { checked: boolean; hover?: boolean }) => (
  <div className={cb["wrapper"]}>
    <div
      tabIndex={0}
      role="checkbox"
      aria-checked={checked}
      className={classNames(cb["container"], cb["sm"])}
    >
      <div
        className={classNames(
          cb["button"],
          checked ? cb["checked"] : cb["un-checked"],
          hover && a.cbHover,
          hover && checked && a.cbHoverChecked,
        )}
      >
        {checked && (
          <svg viewBox="0 0 10 9" fill="none" className={classNames(cb["check-svg"], "icon")}>
            <path
              d="M3.60536 8.22193L3.58774 8.23955L0.187897 4.8397L1.62057 3.40703L3.60542 5.39188L8.37944 0.617859L9.81211 2.05054L3.62304 8.23961L3.60536 8.22193Z"
              fill="currentcolor"
            />
          </svg>
        )}
      </div>
    </div>
  </div>
);

const CellShell = ({
  children,
  style,
  className,
  attrs,
}: {
  children?: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
  attrs?: Record<string, string>;
}) => (
  <div className={classNames(j.cell_311, j.container_463, className)} role="button" tabIndex={0} style={style} {...attrs}>
    <div className={j.searchMatchHighlight_472} />
    <div className={classNames(j.highlighterContainer_468, j.noHighlight_481)}>
      <div className={j.highlighter_469} />
    </div>
    <div className={j.value_475}>{children}</div>
  </div>
);

const TextValue = ({ children }: { children: React.ReactNode }) => (
  <div className={classNames(j.textValue_478, j.ellipsis_477)}>{children}</div>
);

const FileBean = ({ name }: { name: string }) => (
  <div className={classNames(jb["bean"], jb["primary"])}>
    <SequenceFileIcon />
    <div className={j.textContainer_485}>
      <div className={j.text_486}>{name}</div>
    </div>
  </div>
);

const ColumnHeader = ({ col, style }: { col: { name: string; icon: React.ReactNode }; style?: React.CSSProperties }) => (
  <div className={classNames(j.sampleGridHeader_331, j.headerBaseStyling_330)} style={style}>
    <div className={j.borderRight_354} />
    <div className={classNames(j.container_149, j.center_151, j.tooltipContainer_334, j.iconContainer_335)}>
      {col.icon}
      <span className={j.displayNameOverflow_345}>{col.name}</span>
    </div>
    <div className={j.pushdown_336} />
    <div className={dd["portal-container"]}>
      <Button variant="text" size="tiny" className={j.dropdownButton_338} iconLeft={<Icon.Ellipsis className="icon" />} />
    </div>
    <div className={j.resizeDragArea_339} />
  </div>
);

const cellValue = (s: RegistryRecord, key: string): React.ReactNode => {
  switch (key) {
    case "region":
      return <EnumBean text={s.region} />;
    case "assay":
      return s.assay == null ? null : <EnumBean text={s.assay} />;
    case "replicate":
      return <TextValue>{s.replicate}</TextValue>;
    case "animal":
      return <EnumBean text={s.animal} />;
    case "rin":
      return <TextValue>{s.rin.toFixed(1)}</TextValue>;
    case "r1":
      return <FileBean name={fastq(s.id, 1)} />;
    case "r2":
      return <FileBean name={fastq(s.id, 2)} />;
    case "strandedness":
      return <EnumBean text="auto" />;
  }
};

function RecordsGrid({
  checked,
  allHover,
  dimmed,
  removed,
}: {
  checked: boolean;
  allHover: boolean;
  dimmed: ReadonlySet<string>;
  removed: ReadonlySet<string>;
}) {
  const shown = REGISTRY_RECORDS.filter((r) => !removed.has(r.id));
  const rows = shown.length;
  /** Hooks on every part of a record's row: excluded ones fade, the rest slide up. */
  const rowAttrs = (id: string) => ({ "data-reg-row": id, "data-dimmed": String(dimmed.has(id)) });
  const contentW = COLS.length * COL_W;
  const allLines = `linear-gradient(to right, transparent 0px, ${vLines(COLS.length + 1)}), ${hLine}`;
  return (
    <div className={j.container_309} data-anim="records-grid">
      <div className={classNames(j.topLeftContainer_319, j.topContainerBase_317)}>
        <div className={j.checkboxCell_313} data-anim="select-all">
          <Checkbox checked={checked} hover={allHover} />
        </div>
        <ColumnHeader col={{ name: "Sample", icon: <Icon.FingerprintPattern className="icon" /> }} style={{ width: COL_W }} />
      </div>
      <div className={classNames(j.topContainer_318, j.topContainerBase_317)} style={{ width: contentW }}>
        {COLS.map((c, i) => (
          <ColumnHeader key={c.key} col={c} style={{ position: "absolute", left: i * COL_W, width: COL_W }} />
        ))}
      </div>
      <div className={j.topShader_316}>
        <div />
      </div>

      {/* Pinned name column: checkbox + sample id. */}
      <div
        className={j.leftContainer_315}
        style={{
          height: rows * ROW_H,
          backgroundColor: "var(--bg-surface)",
          backgroundImage: `linear-gradient(to right, transparent 0px, transparent ${COL_W - 1}px, ${LINE} ${COL_W - 1}px, ${LINE} ${COL_W}px, transparent ${COL_W}px), ${hLine}`,
          backgroundSize: `100% ${ROW_H}px`,
          backgroundPositionX: 32,
          backgroundRepeat: "no-repeat repeat",
        }}
      >
        {shown.map((s, r) => (
          <div key={s.id} className={j.cellRow_314} style={{ position: "absolute", top: r * ROW_H, height: ROW_H }} {...rowAttrs(s.id)}>
            <div
              className={classNames(j.checkboxCell_313, j.cell_311, j.container_459, a.uneditable)}
              tabIndex={0}
              role="button"
            >
              <div className={j.focusDisplayContainer_457}>
                <Checkbox checked={checked} />
              </div>
            </div>
            <CellShell style={{ position: "relative", width: COL_W }}>
              <TextValue>{s.id}</TextValue>
            </CellShell>
          </div>
        ))}
      </div>

      <div className={j.content_310} style={{ backgroundImage: allLines, backgroundSize: `100% ${ROW_H}px` }}>
        {shown.map((s, r) =>
          COLS.map((c, i) => (
            <CellShell
              key={`${s.id}-${c.key}`}
              className={a.uneditable}
              style={{ position: "absolute", top: r * ROW_H, left: i * COL_W, width: COL_W, height: ROW_H }}
              attrs={rowAttrs(s.id)}
            >
              {cellValue(s, c.key)}
            </CellShell>
          )),
        )}
      </div>
      <div
        style={{ gridArea: "bottom", backgroundImage: `linear-gradient(to right, transparent 0px, ${vLines(COLS.length + 1)})` }}
      />
      <div className={j.rightGridLines_328} />
    </div>
  );
}

// --- Match Columns (components/catalog/columnMatcher) ---------------------------------------
// The samplesheet's fields (nf-core/rnaseq: sample, fastq_1, fastq_2, strandedness) against the
// table's properties. The console pre-matches each field to the closest compatible column by
// name (Levenshtein over the castable ones), so all four arrive matched: Sample, FASTQ R1,
// FASTQ R2, Strandedness. Param icons are flyteTypeToCatalogIcon's: text for a string, file for a
// blob; it has none for an enum, so strandedness shows none.

const MATCHES: { param: string; paramIcon?: React.ReactNode; column: string; columnIcon: React.ReactNode }[] = [
  {
    param: "sample",
    paramIcon: <Icon.TextAlignStart className="icon" />,
    column: "Sample",
    columnIcon: <Icon.FingerprintPattern />,
  },
  { param: "fastq_1", paramIcon: <Icon.File className="icon" />, column: "FASTQ R1", columnIcon: <Icon.File className="icon" /> },
  { param: "fastq_2", paramIcon: <Icon.File className="icon" />, column: "FASTQ R2", columnIcon: <Icon.File className="icon" /> },
  { param: "strandedness", column: "Strandedness", columnIcon: <SelectIcon /> },
];
/** The select's min width: its (hidden) option list's width, as components/select measures it. */
const SELECT_MIN_W = 168;

/** components/select Select (closed, md) in its FormRowBase: the matched column's icon + name. */
const ColumnSelect = ({ title, icon }: { title: string; icon: React.ReactNode }) => (
  <div className={lg.formContainer}>
    <div className={lg.formSubContainer}>
      <div
        tabIndex={0}
        role="button"
        className={classNames(lg.styledControl, lg.buttonContainer, lg.md)}
        style={{ minWidth: SELECT_MIN_W }}
      >
        <div className={lg.buttonTitle}>
          <div className={a.selectIcon}>{icon}</div>
          {title}
        </div>
        <Icon.ChevronDown className={classNames(lg.chevron, "nopointer", "icon")} />
      </div>
    </div>
  </div>
);

function MatchColumns() {
  const el = classNames(a.matchElement, theme.fontBodySm);
  return (
    <div className={a.matchContainer}>
      <div className={classNames(el, a.matchHeader)}>Workflow Parameters</div>
      <div className={classNames(el, a.matchHeader, a.matchSpacer)}>
        <Icon.ArrowRight className="icon" />
      </div>
      <div className={classNames(el, a.matchHeader)}>Table Properties</div>
      {MATCHES.map((m) => (
        <React.Fragment key={m.param}>
          <div className={el}>
            {m.paramIcon}
            {m.param}
          </div>
          <div className={classNames(el, a.matchSpacer)}>
            <Icon.ArrowRight className="icon" />
          </div>
          <div className={el}>
            <ColumnSelect title={m.column} icon={m.columnIcon} />
            <Button iconLeft={<Icon.X />} danger variant="text" />
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}

/** components/spinner Spinner, as the Import button's icon while importing. */
const Spinner = () => (
  <div className={classNames(spin["upload-spinner"], spin["active"])}>
    <Loader />
  </div>
);

export function RegistryWorkflowsAnimation({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  const [s, setS] = React.useState<State>(INITIAL);
  const frame = React.useRef<HTMLDivElement>(null);
  const anims = React.useRef<Animation[]>([]);
  /** The sheet and the content below it just before the rows arrive (for the FLIP). */
  const before = React.useRef<{ sheet: Box; below: Box } | null>(null);

  /** An element's box, in the frame's own 1280×800 px (whatever scale it's shown at). */
  const box = React.useCallback((sel: string): (Box & { left: number; width: number; height: number }) | null => {
    const el = frame.current;
    const t = el?.querySelector(sel);
    if (el == null || t == null) return null;
    const f = el.getBoundingClientRect();
    const k = f.width / W || 1;
    const r = t.getBoundingClientRect();
    return {
      top: (r.top - f.top) / k,
      bottom: (r.bottom - f.top) / k,
      left: (r.left - f.left) / k,
      width: r.width / k,
      height: r.height / k,
    };
  }, []);
  /** A point on an element, in frame px. */
  const point = React.useCallback(
    (sel: string, fx = 0.5, fy = 0.5, dx = 0, dy = 0): [number, number] | null => {
      const b = box(sel);
      if (b == null) return null;
      return [Math.round(b.left + b.width * fx + dx), Math.round(b.top + b.height * fy + dy)];
    },
    [box],
  );

  // The rows arrive (as in the Workflows animation): the sheet opens from its empty height to its
  // rows (clip), the rows fade in as one block, and everything below slides down to make room
  // (transform), all on one curve.
  React.useLayoutEffect(() => {
    const was = before.current;
    const el = frame.current;
    if (!s.filled || was == null || el == null) return;
    before.current = null;
    const sheet = box("[data-anim=sheet]");
    const below = box("[data-anim=below]");
    if (sheet == null || below == null) return;
    const grow = sheet.bottom - was.sheet.bottom;
    const dy = below.top - was.below.top;
    const opts = { duration: ARRIVE, easing: EASE_OUT, fill: "backwards" as const };
    const list: Animation[] = [];
    const q = (sel: string) => [...el.querySelectorAll<HTMLElement>(sel)];
    q("[data-anim=sheet]").forEach((x) =>
      list.push(
        x.animate([{ clipPath: `inset(0 0 ${grow}px 0 round 3px)` }, { clipPath: "inset(0 0 0 0 round 3px)" }], opts),
      ),
    );
    q("[data-anim=sheet-rows]").forEach((x) =>
      list.push(x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: EASE_OUT, fill: "backwards" })),
    );
    q("[data-anim=samples-card]").forEach((x) =>
      list.push(
        x.animate([{ clipPath: `inset(-16px -16px ${dy}px -16px)` }, { clipPath: "inset(-16px -16px 0px -16px)" }], opts),
      ),
    );
    q("[data-anim=below]").forEach((x) =>
      list.push(x.animate([{ transform: `translateY(${-dy}px)` }, { transform: "none" }], opts)),
    );
    anims.current = list;
  }, [s.filled, box]);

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
    let stopScroll = () => {};
    /** The launch form's scrolling pane (pages/WorkflowParams .work-area). */
    const scroller = () => el.querySelector<HTMLElement>('[class*="WorkflowParams_work-area"]');
    const cancelAnims = () => {
      anims.current.forEach((x) => x.cancel());
      anims.current = [];
      before.current = null;
      stopScroll();
      const sc = scroller();
      if (sc != null) sc.scrollTop = 0;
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
      // Import Rows → From Registry.
      at(T.toImport, () => moveTo("[data-anim=import-rows]", 0.45, 0.55));
      click(T.clickImport, { importOpen: true });
      at(T.toRegistry, () => moveTo("[data-anim=from-registry]", 0, 0.5, 72));
      at(T.toRegistry + TRAVEL - 60, () => set({ registryHover: true }));
      click(T.clickRegistry, { importOpen: false, pressRow: false, registryHover: false, dialog: "records" }, { pressRow: true });
      // Filter: + Filter → Assay → its value select → Bulk RNA-seq.
      const setFilter = (f: (x: RegistryFilterUi) => RegistryFilterUi) => setS((x) => ({ ...x, filter: f(x.filter) }));
      const card = (patch: Partial<NonNullable<RegistryFilterUi["card"]>>) =>
        setFilter((f) => ({
          ...f,
          card: { column: FILTER_COLUMN, value: "", open: true, options: OPTIONS, ...f.card, ...patch },
        }));
      at(T.toAdd, () => moveTo("[data-anim=add-filter]", 0.4, 0.55));
      at(T.clickAdd, () => set({ pressed: true }));
      at(T.clickAdd + PRESS, () => {
        set({ pressed: false });
        setFilter((f) => ({ ...f, addOpen: true }));
      });
      at(T.toColumn, () => moveTo(`[data-anim=add-filter-${FILTER_COLUMN}]`, 0, 0.5, 48));
      at(T.toColumn + TRAVEL - 60, () => setFilter((f) => ({ ...f, addHover: FILTER_COLUMN })));
      at(T.clickColumn, () => set({ pressed: true, pressRow: true }));
      at(T.clickColumn + PRESS, () => {
        set({ pressed: false, pressRow: false });
        setFilter(() => ({ addOpen: false, card: { column: FILTER_COLUMN, value: "", open: true, options: OPTIONS } }));
      });
      at(T.toSelect, () => moveTo("[data-anim=filter-select]", 0.5, 0.5));
      at(T.clickSelect, () => set({ pressed: true }));
      at(T.clickSelect + PRESS, () => {
        set({ pressed: false });
        card({ selectOpen: true });
      });
      at(T.toOption, () => moveTo(`[data-anim="filter-option-${FILTER_VALUE}"]`, 0, 0.5, 64));
      at(T.toOption + TRAVEL - 60, () => card({ optionHover: FILTER_VALUE }));
      at(T.clickOption, () => set({ pressed: true, pressRow: true }));
      at(T.clickOption + PRESS, () => {
        set({ pressed: false, pressRow: false });
        card({ value: FILTER_VALUE, selectOpen: false, optionHover: undefined });
      });
      at(T.dim, () => set({ dimmed: EXCLUDED }));
      at(T.close, () => set({ removed: EXCLUDED, dimmed: NONE }));
      // The records: select all (which also closes the filter card), Next.
      at(T.toAll, () => moveTo("[data-anim=select-all] [role=checkbox]", 0.5, 0.5, 1, 1));
      at(T.toAll + TRAVEL - 60, () => set({ allHover: true }));
      click(T.clickAll, { checked: true });
      at(T.clickAll + PRESS, () =>
        setS((x) => ({ ...x, filter: { ...x.filter, card: x.filter.card && { ...x.filter.card, open: false } } })),
      );
      at(T.toNext, () => {
        set({ allHover: false });
        moveTo("[data-testid=records-next]", 0.45, 0.6);
      });
      at(T.toNext + TRAVEL - 60, () => set({ hoverBtn: "next" }));
      click(T.clickNext, { hoverBtn: undefined, dialog: "match" });
      // Match Columns: already matched; Import.
      at(T.toImportBtn, () => moveTo("[data-testid=match-import]", 0.55, 0.6));
      at(T.toImportBtn + TRAVEL - 60, () => set({ hoverBtn: "import" }));
      click(T.clickImportBtn, { importing: true });
      // The dialog closes as the rows arrive (and the errors clear with them).
      at(T.land, () => {
        const sheet = box("[data-anim=sheet]");
        const below = box("[data-anim=below]");
        before.current = sheet != null && below != null ? { sheet, below } : null;
        set({ filled: true, dialog: "none", cursorShown: false, hoverBtn: undefined });
      });
      // Scroll the sheet fully into view, as a user would.
      at(T.reveal, () => {
        const sc = scroller();
        const sheet = el.querySelector<HTMLElement>("[data-anim=sheet]");
        if (sc != null && sheet != null) stopScroll = glideScroll(sc, scrollTopToReveal(sc, sheet), 600);
      });
      // Crossfade back to the start.
      at(T.reset, () => set({ fading: true }));
      at(T.back, () => {
        cancelAnims();
        setS({ ...INITIAL, fading: true });
      });
      at(T.show, () => set({ fading: false }));
      at(T.loop, () => {
        timers = [];
        cycle();
      });
    };
    const io = new IntersectionObserver(
      ([e]) => {
        clear();
        cancelAnims();
        setS(INITIAL);
        if (e.isIntersecting) cycle();
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clear();
      cancelAnims();
    };
  }, [reduced, point, box]);

  const [cx, cy] = s.cursor;
  return (
    <ConsoleRoot width={W} height={H} className={className}>
      <div
        ref={frame}
        className={a.frame}
        data-fading={String(s.fading)}
        data-press-row={String(s.pressRow)}
        data-hover-btn={s.hoverBtn ?? "none"}
        data-dialog={s.dialog}
      >
        <WorkflowsScreen anim={s} />

        {/* The picker (components/newModal): one scrim; the console swaps its steps' modals in place. */}
        <div
          className={classNames(modal["overlay"], a.overlay)}
          style={{ display: "flex", pointerEvents: "none" }}
          data-open={String(s.dialog !== "none")}
        >
          {/* Step 2 (step 1, Select Table, is skipped for a single allowed table). */}
          <div className={classNames(modal["modal"], a.recordsModal)} data-shown={String(s.dialog === "records")}>
            <div
              className={classNames(modal["modal-vert-flow"], a.dialog, a.recordsVert)}
              role="dialog"
              aria-label={`Select records from ${REGISTRY_TABLE}`}
            >
              <div className={modal["children-container"]}>
                <div className={a.topBar}>
                  <div className={a.filterBar}>
                    <FilterToolbar ui={s.filter} columns={COLS.map((c) => c.key)} />
                  </div>
                  <Button size="tiny" variant="link" iconLeft={<Icon.Search />} />
                </div>
                <RecordsGrid checked={s.checked} allHover={s.allHover} dimmed={s.dimmed} removed={s.removed} />
              </div>
              <div className={modal["controls-row"]}>
                <Button size="md" variant="secondary">
                  Cancel
                </Button>
                <div className={modal["pushdown"]} />
                <Button
                  iconRight={<Icon.ChevronRight className="icon" />}
                  size="md"
                  disabled={!s.checked}
                  data-testid="records-next"
                >
                  Next
                </Button>
              </div>
            </div>
          </div>

          {/* Step 3: Match Columns. */}
          <div className={classNames(modal["modal"], a.matchModal)} data-shown={String(s.dialog === "match")}>
            <div className={classNames(modal["modal-vert-flow"], a.dialog, a.matchVert)} role="dialog" aria-label="Match Columns">
              <div className={modal["title-row"]}>
                <div className={modal["title-stack"]}>
                  <h1 className={classNames(modal["title"], a.title)}>Match Columns</h1>
                </div>
                <div className={modal["pushdown"]} />
                <Button ariaLabel="Close dialog" iconLeft={<Icon.X />} variant="text" />
              </div>
              <div className={modal["children-container"]}>
                <MatchColumns />
              </div>
              <div className={modal["controls-row"]}>
                <Button variant="secondary">Cancel</Button>
                <div className={modal["pushdown"]} />
                <Button variant="secondary">Previous</Button>
                <Button
                  iconLeft={s.importing ? <Spinner /> : <InputIcon className="icon" />}
                  disabled={s.importing}
                  data-testid="match-import"
                >
                  {s.importing ? "Importing…" : "Import"}
                </Button>
              </div>
            </div>
          </div>
        </div>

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
