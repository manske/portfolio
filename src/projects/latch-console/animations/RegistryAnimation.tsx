"use client";

// Registry, looped: the "Mouse brain samples" table loads, scrolls, and is filtered.
//   1. Its rows fill in under the headers, with each FASTQ cell showing a skeleton of its file chip
//      while the grid fetches the files those cells point at (catalogTableGrid prefetches the blobs
//      from Data). Then the files resolve and the chips drop in.
//   2. The table glides down and right, through more records and the columns past the files (sex,
//      age, RIN, sequencing batch), as someone looking through it would, then back.
//   3. The cursor adds a filter (catalogFilter): "+ Filter", the Region column, then picks
//      "Hippocampus" from the card's value select. The other records fade out, and the four that
//      match close up under the headers.
//   4. The cursor clicks a record's Animal cell (which closes the card; the chip stays), clicks it
//      again to edit, and picks the right mouse from its values: MB_hippocampus_rep3 was entered
//      as M04, and is M03 (catalogInput's enum editor: the value, a search box, then the values).
// Design change (Nathan, 2026-11-27): live, a loading cell shows <Spinner />; here it's the
// console's skeleton loader (components/skeletonLoaders SkeletonBaseLoader), one width for every
// cell, since the file names aren't known until they load.
// Design change (Nathan, 2026-11-29): 20 records (every region and mouse in the study) and more
// columns, so the table can scroll and filter. The record count stays the table's total, as the
// console shows it (sampleCount).
//
// Runs only while on screen. With reduced motion it rests on the filtered table.

import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { ConsoleRoot } from "../ConsoleRoot";
import { REGISTRY_RECORDS } from "../demo";
import { EnumBean, RegistryScreen, type RegistryFilterUi } from "../screens/RegistryScreen";
import j from "../screens/registry/registry.module.css";
import dd from "../vendor/components/dropdown/index.module.css";
import fi from "../vendor/components/formInput/index.module.css";
import a from "./registry.module.css";

const W = 1280;
const H = 800;
/** Region and Animal, the files (the loading beat), then what the scroll reveals. */
const COLUMNS = ["region", "animal", "r1", "r2", "assay", "sex", "age", "rin", "batch", "strandedness"];
const FILTER_COLUMN = "region";
const FILTER_VALUE = "Hippocampus";
/** The column's values, for the select (in the table's order). */
const OPTIONS = [...new Set(REGISTRY_RECORDS.map((r) => r.region))];
const EXCLUDED = new Set(REGISTRY_RECORDS.filter((r) => r.region !== FILTER_VALUE).map((r) => r.id));
const NONE: ReadonlySet<string> = new Set();
/** The record the edit fixes: entered with the wrong mouse, corrected to the right one. */
const EDIT_ID = "MB_hippocampus_rep3";
const EDIT_FROM = "M04";
const EDIT_TO = "M03";
const ANIMALS = [...new Set(REGISTRY_RECORDS.map((r) => r.animal))];
/** The records before the edit (one mislabelled) and after. */
const BEFORE = REGISTRY_RECORDS.map((r) => (r.id === EDIT_ID ? { ...r, animal: EDIT_FROM } : r));

/** Beat times (ms from the start of a loop). The cursor takes 650ms to travel. */
const T = {
  rows: 600,
  chips: 2100,
  cursorIn: 2900,
  scroll: 3100,
  scrollBack: 5300,
  toAdd: 5500,
  clickAdd: 6300,
  toColumn: 6650,
  clickColumn: 7450,
  toSelect: 7800,
  clickSelect: 8600,
  toOption: 8950,
  clickOption: 9750,
  /** Once the value is picked: the excluded records fade, then the rest close up. */
  dim: 9900,
  close: 10150,
  /** The Animal cell: one click focuses it (and closes the card), a second opens its editor. */
  toCell: 10700,
  clickCell: 11450,
  clickEdit: 11950,
  toAnimal: 12300,
  clickAnimal: 13100,
  reset: 15800,
  back: 16150,
  show: 16200,
  loop: 16800,
} as const;
const TRAVEL = 650;
const PRESS = 110;
/** Where the scroll reveals: the last records, and the columns past the files. */
const SCROLL_TO = { left: 560, top: 170 };

const CURSOR_START: [number, number] = [880, 700];

type State = {
  /** The record rows are showing (the load). */
  rows: boolean;
  /** The file cells' blobs are loaded: chips instead of skeletons. */
  files: boolean;
  filter: RegistryFilterUi;
  dimmed: ReadonlySet<string>;
  removed: ReadonlySet<string>;
  /** The Animal cell being edited: focused (its outline), editing (its values open), the value
   *  the cursor is on, and whether the fix has been made. */
  focused: boolean;
  editing: boolean;
  animalHover?: string;
  edited: boolean;
  cursor: [number, number];
  cursorShown: boolean;
  pressed: boolean;
  /** The menu row being pressed (the console's option-row :active scale). */
  pressRow: boolean;
  /** The page is faded out for the loop's reset. */
  fading: boolean;
};
const INITIAL: State = {
  rows: false,
  files: false,
  filter: {},
  dimmed: NONE,
  removed: NONE,
  focused: false,
  editing: false,
  edited: false,
  cursor: CURSOR_START,
  cursorShown: false,
  pressed: false,
  pressRow: false,
  fading: false,
};
const FINAL: State = {
  ...INITIAL,
  rows: true,
  files: true,
  filter: { card: { column: FILTER_COLUMN, value: FILTER_VALUE, open: false, options: OPTIONS } },
  removed: EXCLUDED,
  edited: true,
};

/** cubic-bezier(0.77, 0, 0.175, 1) is close to easeInOutQuart (as scroll.ts). */
const easeInOut = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

/** Glides a pane's scroll in both directions at once. Returns a cancel function. */
function glide(el: HTMLElement, to: { left: number; top: number }, ms: number): () => void {
  const from = { left: el.scrollLeft, top: el.scrollTop };
  const start = performance.now();
  let raf = 0;
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / ms);
    const e = easeInOut(t);
    el.scrollLeft = from.left + (to.left - from.left) * e;
    el.scrollTop = from.top + (to.top - from.top) * e;
    if (t < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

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

export function RegistryAnimation({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  const [s, setS] = React.useState<State>(INITIAL);
  const frame = React.useRef<HTMLDivElement>(null);

  /** A point on an element, in the frame's own 1280×800 px (whatever scale it's shown at). */
  const point = React.useCallback((sel: string, fx = 0.5, fy = 0.5, dx = 0, dy = 0): [number, number] | null => {
    const el = frame.current;
    const t = el?.querySelector(sel);
    if (el == null || t == null) return null;
    const f = el.getBoundingClientRect();
    const k = f.width / W || 1;
    const r = t.getBoundingClientRect();
    return [Math.round((r.left - f.left) / k + (r.width / k) * fx + dx), Math.round((r.top - f.top) / k + (r.height / k) * fy + dy)];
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
    let stopScroll = () => {};
    const table = () => el.querySelector<HTMLElement>("[data-v=table]");
    const resetScroll = () => {
      stopScroll();
      const t = table();
      if (t != null) {
        t.scrollLeft = 0;
        t.scrollTop = 0;
      }
    };
    const at = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
    const set = (patch: Partial<State>) => setS((x) => ({ ...x, ...patch }));
    const setFilter = (f: (x: RegistryFilterUi) => RegistryFilterUi) => setS((x) => ({ ...x, filter: f(x.filter) }));
    const moveTo = (sel: string, fx?: number, fy?: number, dx?: number, dy?: number) => {
      const p = point(sel, fx, fy, dx, dy);
      if (p != null) set({ cursor: p });
    };
    const click = (ms: number, then: () => void, row = false) => {
      at(ms, () => set({ pressed: true, pressRow: row }));
      at(ms + PRESS, () => {
        set({ pressed: false, pressRow: false });
        then();
      });
    };
    const cycle = () => {
      // 1. Load.
      at(T.rows, () => set({ rows: true }));
      at(T.chips, () => set({ files: true }));
      // 2. Look through the table, then back to its start.
      at(T.cursorIn, () => set({ cursorShown: true, cursor: [760, 560] }));
      at(T.scroll, () => {
        const t = table();
        if (t != null) stopScroll = glide(t, SCROLL_TO, 1500);
      });
      at(T.scrollBack, () => {
        const t = table();
        if (t != null) stopScroll = glide(t, { left: 0, top: 0 }, 900);
      });
      // 3. Filter: + Filter → Region → type the value.
      at(T.toAdd, () => moveTo("[data-anim=add-filter]", 0.4, 0.55));
      click(T.clickAdd, () => setFilter((f) => ({ ...f, addOpen: true })));
      at(T.toColumn, () => moveTo(`[data-anim=add-filter-${FILTER_COLUMN}]`, 0, 0.5, 48));
      at(T.toColumn + TRAVEL - 60, () => setFilter((f) => ({ ...f, addHover: FILTER_COLUMN })));
      const card = (patch: Partial<NonNullable<RegistryFilterUi["card"]>>) =>
        setFilter((f) => ({
          ...f,
          card: { column: FILTER_COLUMN, value: "", open: true, options: OPTIONS, ...f.card, ...patch },
        }));
      click(
        T.clickColumn,
        () => setFilter(() => ({ addOpen: false, card: { column: FILTER_COLUMN, value: "", open: true, options: OPTIONS } })),
        true,
      );
      // The value select → Hippocampus.
      at(T.toSelect, () => moveTo("[data-anim=filter-select]", 0.5, 0.5));
      click(T.clickSelect, () => card({ selectOpen: true }));
      at(T.toOption, () => moveTo(`[data-anim="filter-option-${FILTER_VALUE}"]`, 0, 0.5, 64));
      at(T.toOption + TRAVEL - 60, () => card({ optionHover: FILTER_VALUE }));
      click(T.clickOption, () => card({ value: FILTER_VALUE, selectOpen: false, optionHover: undefined }), true);
      at(T.dim, () => set({ dimmed: EXCLUDED }));
      at(T.close, () => set({ removed: EXCLUDED, dimmed: NONE }));
      // 4. Edit: the Animal cell (focus, then edit) → the right mouse.
      at(T.toCell, () => moveTo("[data-anim=edit-cell]", 0.42, 0.5));
      click(T.clickCell, () => {
        setFilter((f) => ({ ...f, card: f.card == null ? undefined : { ...f.card, open: false } }));
        set({ focused: true });
      });
      click(T.clickEdit, () => set({ editing: true }));
      at(T.toAnimal, () => moveTo(`[data-anim="edit-option-${EDIT_TO}"]`, 0, 0.5, 56));
      at(T.toAnimal + TRAVEL - 60, () => set({ animalHover: EDIT_TO }));
      click(T.clickAnimal, () => set({ edited: true, editing: false, animalHover: undefined }), true);
      // Crossfade back to the start.
      at(T.reset, () => set({ fading: true, cursorShown: false }));
      at(T.back, () => {
        resetScroll();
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
        resetScroll();
        setS(INITIAL);
        if (e.isIntersecting) cycle();
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clear();
      resetScroll();
    };
  }, [reduced, point]);

  const files = String(s.files);
  const [cx, cy] = s.cursor;
  return (
    <ConsoleRoot width={W} height={H} className={className}>
      <div
        ref={frame}
        className={a.frame}
        data-rows={String(s.rows)}
        data-files={files}
        data-fading={String(s.fading)}
        data-press-row={String(s.pressRow)}
      >
        <RegistryScreen
          columns={COLUMNS}
          records={s.edited ? REGISTRY_RECORDS : BEFORE}
          dimmed={s.dimmed}
          removed={s.removed}
          filter={s.filter}
          rows={{ className: a.rows, attrs: { "data-shown": String(s.rows) } }}
          cellHighlighter={({ row, key }) => {
            const shownIds = REGISTRY_RECORDS.filter((r) => !s.removed.has(r.id)).map((r) => r.id);
            if (key !== "animal" || shownIds[row] !== EDIT_ID) return undefined;
            const value = s.edited ? EDIT_TO : EDIT_FROM;
            return (
              <div
                className={classNames(j.highlighterContainer_468, a.focus)}
                data-anim="edit-cell"
                data-shown={String(s.focused)}
                data-editing={String(s.editing)}
              >
                <div className={classNames(j.highlighter_469, a.highlighter)} />
                {/* catalogInput/primitives/enum (cell context): the value, a search box, then the values. */}
                <div className={a.editor}>
                  <div className={a.memberContainer}>
                    <EnumBean text={value} />
                  </div>
                  <div className={a.search}>
                    <div className={classNames(fi["input-container"], fi["sm"])}>
                      <input className={fi["input"]} placeholder="Desired Option Name" readOnly tabIndex={-1} />
                    </div>
                  </div>
                  <div className={a.options}>
                    {ANIMALS.map((m) => (
                      <div
                        key={m}
                        className={dd["option-row"]}
                        data-anim={`edit-option-${m}`}
                        data-hover={String(s.animalHover === m)}
                      >
                        <div className={dd["row-sub-container"]}>
                          <div className={dd["check-icon-placeholder"]}>{m === value && <Icon.Check className="icon" />}</div>
                          <EnumBean text={m} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          }}
          fileCell={(bean, { row, read }) => (
            <div className={a.fileSlot} data-resolved={files} data-anim={row === 0 && read === 1 ? "file-slot" : undefined}>
              {/* The pulse ripples down the column, a row at a time. */}
              <div className={a.skeleton} style={{ animationDelay: `${row * 0.12}s` }} />
              <div className={a.chip}>{bean}</div>
            </div>
          )}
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
