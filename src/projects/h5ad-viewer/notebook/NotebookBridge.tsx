"use client";

import * as React from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";

import "@fontsource/roboto-mono";
import "../product/console.css";
import "../product/states.css";

import { CELL_TYPES, displayCount } from "../data/atlas";
import { NEW_CATEGORY, OBS_KEY, getAnnotationScene } from "../data/annotation";
import { AnnotateFlow } from "../annotate/AnnotateFlow";
import { Timeline, useReducedMotion, useScene } from "../engine/timeline";
import * as I from "../product/icons";
import { useScriptedCursor } from "../ui/cursor";
import { DotPlot, MARKERS } from "./DotPlot";
import cls from "./NotebookBridge.module.css";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

// The viewer cell from the real notebook: load the AnnData from Latch Data
// (the same LPath(...).download() the console generates), then open it in w_h5.
const VIEWER_CODE = `import anndata as ad
from latch.ldata.path import LPath
from lplots.widgets.h5 import w_h5

adata = ad.read_h5ad(LPath("latch:///spatial/ovary.h5ad").download())

viewer = w_h5(
    label="Ovary dataset",
    ann_data=adata,
    viewer_presets={
        "default_obsm_key": "X_spatial",
        "default_color_by": {"type": "obs", "key": "${OBS_KEY}"},
    },
)`;

const COUNTS_CODE = `counts = adata.obs["${OBS_KEY}"].value_counts()
print(counts)`;

const LASSO_CODE = `selection = viewer.value["lasso_points"]
print(f"{len(selection or [])} lasso selection(s) on {viewer.value['lasso_points_obsm']}")`;

// Downstream: check the new group against known marker genes.
const MARKERS_CODE = `import scanpy as sc

markers = [${MARKERS.map((m) => `"${m}"`).join(", ")}]
sc.pl.dotplot(adata, markers, groupby="${OBS_KEY}")`;

/** `print(series.value_counts())`, formatted the way pandas does. */
function valueCountsText(): string[] {
  const scene = getAnnotationScene();
  const rows = [
    ...CELL_TYPES.map((t, k) => [t.name, displayCount(scene.after[k])] as const),
    [NEW_CATEGORY, displayCount(scene.count)] as const,
  ].sort((a, b) => b[1] - a[1]);
  const w = Math.max(...rows.map((r) => r[0].length)) + 4;
  const nw = Math.max(...rows.map((r) => String(r[1]).length));
  return [
    OBS_KEY,
    ...rows.map(([name, n]) => name.padEnd(w) + String(n).padStart(nw)),
    "Name: count, dtype: int64",
  ];
}

interface CellState {
  chars: number;
  hover: boolean;
  running: boolean;
  logs: string[] | null;
  outputs: string[];
}
const cell0 = (code = ""): CellState => ({
  chars: code.length,
  hover: false,
  running: false,
  logs: null,
  outputs: [],
});

export interface NotebookBridgeProps {
  className?: string;
}

/** One cell of the notebook, for pages that put their own text between cells. */
export type NotebookPart = "viewer" | "counts" | "lasso" | "markers";

// -- Sequencing ----------------------------------------------------------------
// The cells play one after another instead of all at once: the viewer's annotate
// replay, then the counts cell, the selection cell and the marker dot plot, then the
// round repeats.
// A cell that's on screen plays once every on-screen cell before it has played, so
// scrolling past an earlier cell never blocks a later one. Shared at module level
// because the page mounts each cell separately.

const ORDER: NotebookPart[] = ["viewer", "counts", "lasso", "markers"];
const ROUND_PAUSE_MS = 2500;
type Flags = Record<NotebookPart, boolean>;
const none = (): Flags => ({ viewer: false, counts: false, lasso: false, markers: false });

let seq = { visible: none(), done: none(), playing: null as NotebookPart | null, grant: 0 };
const listeners = new Set<() => void>();
let roundTimer: ReturnType<typeof setTimeout> | undefined;

function setSeq(next: typeof seq) {
  seq = next;
  listeners.forEach((l) => l());
}

function schedule() {
  if (seq.playing) return;
  const settled = ORDER.every((p) => seq.done[p] || !seq.visible[p]);
  if (settled && ORDER.some((p) => seq.done[p])) {
    // Everything on screen has played: start the next round after a pause.
    roundTimer ??= setTimeout(() => {
      roundTimer = undefined;
      setSeq({ ...seq, done: none() });
      schedule();
    }, ROUND_PAUSE_MS);
    return;
  }
  const next = ORDER.find(
    (p, i) => seq.visible[p] && !seq.done[p] && ORDER.slice(0, i).every((e) => seq.done[e] || !seq.visible[e]),
  );
  if (next) setSeq({ ...seq, playing: next, grant: seq.grant + 1 });
}

function setVisible(part: NotebookPart, visible: boolean) {
  if (seq.visible[part] === visible) return;
  // Scrolling a playing cell away cancels its run; it plays again when it's back.
  const playing = !visible && seq.playing === part ? null : seq.playing;
  setSeq({ ...seq, visible: { ...seq.visible, [part]: visible }, playing });
  schedule();
}

function finish(part: NotebookPart) {
  if (seq.playing !== part) return;
  setSeq({ ...seq, playing: null, done: { ...seq.done, [part]: true } });
  schedule();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Whether it's `part`'s turn to play, and a key that changes with every turn. */
function useTurn(part: NotebookPart, ref: React.RefObject<Element>, amount: number) {
  const reduced = useReducedMotion();
  const inView = useInView(ref, { amount });
  // With reduced motion nothing animates, so the cell never takes a turn.
  React.useEffect(() => setVisible(part, inView && !reduced), [part, inView, reduced]);
  React.useEffect(() => () => setVisible(part, false), [part]);
  const s = React.useSyncExternalStore(subscribe, () => seq, () => seq);
  return { playing: s.playing === part, grant: s.grant };
}

/** The viewer cell's output: the annotate replay, played in turn. */
function ViewerOutput() {
  const ref = React.useRef<HTMLDivElement>(null);
  const { playing, grant } = useTurn("viewer", ref, 0.35);
  return (
    <div ref={ref} className={cls.viewerStub}>
      <AnnotateFlow playKey={playing ? grant : 0} onDone={() => finish("viewer")} />
    </div>
  );
}

function Part({ part }: { part: NotebookPart }) {
  const counts = React.useMemo(valueCountsText, []);
  const viewer = React.useMemo(() => ({ ...cell0(VIEWER_CODE), outputs: ["adata", "viewer"] }), []);
  if (part === "viewer")
    return (
      <Cell
        id="viewer"
        title="Ovary viewer"
        code={VIEWER_CODE}
        state={viewer}
        reg={() => () => {}}
        output={<ViewerOutput />}
      />
    );
  if (part === "counts")
    return <PlayCell id="counts" title="Annotation counts" code={COUNTS_CODE} logs={counts} outputs={["counts"]} highlightNew />;
  if (part === "markers")
    return (
      <PlayCell
        id="markers"
        title="Marker genes"
        code={MARKERS_CODE}
        logs={[]}
        outputs={["markers"]}
        runMs={1100}
        highlightNew
        figure={(shown, hl) => <DotPlot shown={shown} highlight={hl} />}
      />
    );
  return (
    <PlayCell
      id="lasso"
      title="Current selection"
      code={LASSO_CODE}
      logs={["1 lasso selection(s) on X_spatial"]}
      outputs={["selection"]}
      rerun={["2 lasso selection(s) on X_spatial"]}
    />
  );
}

export function NotebookCell({ part, className }: { part: NotebookPart; className?: string }) {
  return (
    <div className={cx(cls.stage, className)}>
      <div className={cx("h5m-product", cls.notebook)}>
        <Part part={part} />
      </div>
    </div>
  );
}

/**
 * The notebook side of annotation: the viewer cell (with the scripted viewer as
 * its output), then cells that read the labels back from code. Each downstream
 * cell plays in turn (see Sequencing above). Rendered with the console's cell markup.
 */
export function NotebookBridge({ className }: NotebookBridgeProps) {
  return (
    <div className={cx(cls.stage, className)}>
      <div className={cx("h5m-product", cls.notebook)}>
        <Part part="viewer" />
        <Part part="counts" />
        <Part part="lasso" />
        <Part part="markers" />
      </div>
    </div>
  );
}

const noReg = () => () => {};

// -- Syntax highlighting ----------------------------------------------------------
// A small Python tokenizer for the replica's cells, colored with the console's own
// --code-* tokens (product/console.css). Tokens carry offsets into the full code, so a
// cell that's still typing highlights only the part already shown.

type TokenKind = "keyword" | "string" | "number" | "comment" | "function" | "type" | "variable" | "punctuation";
interface Token {
  start: number;
  end: number;
  kind: TokenKind;
}

const KEYWORDS = new Set(
  "and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield".split(
    " ",
  ),
);
const BUILTINS = new Set("print len range dict list set str int float bool tuple type".split(" "));
const TOKEN_RE =
  /(#[^\n]*)|([rbfRBF]{0,2}"(?:[^"\\\n]|\\.)*"|[rbfRBF]{0,2}'(?:[^'\\\n]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|([()[\]{},:.=])/g;

function tokenizePython(code: string): Token[] {
  const out: Token[] = [];
  let parens = 0;
  for (const m of code.matchAll(TOKEN_RE)) {
    const start = m.index!;
    const end = start + m[0].length;
    let kind: TokenKind | null = null;
    if (m[1]) kind = "comment";
    else if (m[2]) kind = "string";
    else if (m[3]) kind = "number";
    else if (m[5]) {
      kind = "punctuation";
      if (m[5] === "(") parens++;
      else if (m[5] === ")") parens = Math.max(0, parens - 1);
    } else if (m[4]) {
      const next = code.slice(end).match(/^\s*(\S)(\S)?/);
      if (KEYWORDS.has(m[4])) kind = "keyword";
      else if (BUILTINS.has(m[4])) kind = "type";
      else if (next?.[1] === "(") kind = "function";
      // Keyword arguments inside a call (label=..., ann_data=...); not assignments
      // like `adata = ...` or comparisons.
      else if (parens > 0 && next?.[1] === "=" && next[2] !== "=") kind = "variable";
    }
    if (kind) out.push({ start, end, kind });
  }
  return out;
}

const TOKEN_COLOR: Record<TokenKind, string> = {
  keyword: "var(--code-keyword)",
  string: "var(--code-string)",
  number: "var(--code-number)",
  comment: "var(--code-comment)",
  function: "var(--code-function)",
  type: "var(--code-type)",
  variable: "var(--code-variable)",
  punctuation: "var(--code-punctuation)",
};

/** `code[from, to)` as plain text and colored spans. */
function highlightRange(tokens: Token[], code: string, from: number, to: number): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let at = from;
  for (const t of tokens) {
    if (t.end <= from) continue;
    if (t.start >= to) break;
    const s = Math.max(t.start, from);
    const e = Math.min(t.end, to);
    if (s > at) out.push(code.slice(at, s));
    out.push(
      <span key={s} style={{ color: TOKEN_COLOR[t.kind] }}>
        {code.slice(s, e)}
      </span>,
    );
    at = e;
  }
  if (at < to) out.push(code.slice(at, to));
  return out;
}

/** A cell that types its code, runs and prints when it scrolls into view. */
function PlayCell({
  id,
  title,
  code,
  logs,
  outputs,
  runMs = 650,
  highlightNew,
  rerun,
  figure,
}: {
  id: Exclude<NotebookPart, "viewer">;
  title: string;
  code: string;
  logs: string[];
  outputs: string[];
  runMs?: number;
  /** Highlight the new category's line once printed. */
  highlightNew?: boolean;
  /** Logs after the cell re-runs on its own (it reads viewer.value). */
  rerun?: string[];
  /** A figure the cell draws under its code once it has run (a matplotlib plot). */
  figure?: (shown: boolean, highlight: boolean) => React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const els = React.useRef<Record<string, HTMLElement | null>>({});
  const reg = (k: string) => (el: HTMLElement | null) => {
    els.current[k] = el;
  };
  const cursor = useScriptedCursor(wrapRef);
  const final = React.useMemo<CellState>(
    () => ({ ...cell0(code), logs: (rerun ?? logs).length ? (rerun ?? logs) : null, outputs }),
    [code, logs, outputs, rerun],
  );
  const [state, setState] = React.useState<CellState>(() => cell0());
  const [highlight, setHighlight] = React.useState(false);
  // The figure's area opens the first time the plot is drawn, then stays open on
  // later rounds, so the page below moves once, not on every loop.
  const ran = state.outputs.length > 0;
  const [opened, setOpened] = React.useState(false);
  React.useEffect(() => {
    if (ran) setOpened(true);
  }, [ran]);
  const patch = (p: Partial<CellState>) => setState((s) => ({ ...s, ...p }));
  const { playing, grant } = useTurn(id, wrapRef, 0.6);

  // A run cut short (scrolled away mid-script) would otherwise leave its transient
  // states on: "Updating…", the hover, the cursor.
  React.useEffect(() => {
    if (playing) return;
    setState((s) => (s.running || s.hover ? { ...s, running: false, hover: false } : s));
    cursor.setVisible(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  React.useEffect(() => {
    if (!reduced) return;
    setState(final);
    setHighlight(!!highlightNew);
  }, [reduced, final, highlightNew]);

  useScene(
    wrapRef,
    async (tl: Timeline) => {
      const { wait } = tl;
      setState(cell0());
      setHighlight(false);
      // Layout pixels (not getBoundingClientRect), since the cursor is positioned in them.
      const box = { width: wrapRef.current!.offsetWidth, height: wrapRef.current!.offsetHeight };
      cursor.x.set(box.width * 0.72);
      cursor.y.set(box.height + 24);
      cursor.setVisible(true);
      await wait(250);

      await cursor.moveToEl(tl, els.current[`editor:${id}`], 0.7, -120);
      patch({ hover: true });
      await cursor.click(tl);
      for (let i = 1; i <= code.length; i++) {
        patch({ chars: i });
        await wait(code[i - 1] === "\n" ? 90 : 14 + Math.random() * 22);
      }
      await wait(200);

      await cursor.moveToEl(tl, els.current[`run:${id}`], 0.5);
      await cursor.click(tl);
      patch({ running: true });
      await wait(runMs);
      patch({ running: false });
      for (let i = 1; i <= logs.length; i++) {
        patch({ logs: logs.slice(0, i) });
        await wait(55);
      }
      patch({ outputs, hover: false });
      // A figure's dots draw in first; then its new row is marked.
      if (figure) await wait(900);
      if (highlightNew) setHighlight(true);
      if (figure) await wait(1400);

      if (rerun) {
        // A new lasso in the viewer → the cell reading viewer.value re-runs on its own.
        // (The console's green "listening" border is left out of the replica.)
        await wait(1600);
        patch({ running: true });
        await wait(700);
        patch({ running: false, logs: rerun });
        await wait(1200);
      }

      await cursor.moveTo(tl, box.width * 0.9, box.height + 24, 0.6);
      cursor.setVisible(false);
      finish(id);
    },
    { ready: !reduced && playing, loop: false, amount: 0.6, restartKey: grant },
  );

  // The cell grows as it types and prints. An invisible copy in its finished state
  // holds the final height from the start, so the page below never shifts; the live
  // cell is laid over it.
  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <div aria-hidden style={{ visibility: "hidden" }}>
        <Cell
          id={`${id}-ghost`}
          title={title}
          code={code}
          state={final}
          reg={noReg}
          highlight={!!highlightNew}
          output={
            figure && (
              <FigureOutput open={opened} shown>
                {figure(true, !!highlightNew)}
              </FigureOutput>
            )
          }
        />
      </div>
      <div style={{ position: "absolute", inset: 0 }}>
        <Cell
          id={id}
          title={title}
          code={code}
          state={state}
          reg={reg}
          highlight={highlight}
          output={
            figure && (
              <FigureOutput open={opened} shown={ran}>
                {figure(ran, highlight)}
              </FigureOutput>
            )
          }
        />
      </div>
      {cursor.element}
    </div>
  );
}

/**
 * A plot under the cell's code. Until the plot is drawn, its area is the size
 * of a one-line log (like the other cells' reserved output), then it opens to
 * the plot's size (the hidden copy that holds the cell's height
 * opens with it, so the page below moves in step). The plot fades in; its dots
 * draw in (see DotPlot).
 */
/** A cell's output area with a one-line log in it: header + one line. */
const EMPTY_OUTPUT_H = 68;

function FigureOutput({ open, shown, children }: { open: boolean; shown: boolean; children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const ease = [0.23, 1, 0.32, 1] as const;
  return (
    <motion.div
      initial={false}
      animate={{ height: open ? "auto" : EMPTY_OUTPUT_H }}
      transition={{ duration: reduced ? 0 : 0.35, ease }}
      style={{ overflow: "hidden" }}
    >
      <motion.div
        className={cls.figureInner}
        initial={false}
        animate={{ opacity: shown ? 1 : 0 }}
        transition={{ duration: reduced || !shown ? 0 : 0.3, ease }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

function Cell({
  id,
  title,
  code,
  state,
  reg,
  highlight,
  output,
}: {
  id: string;
  title: string;
  code: string;
  state: CellState;
  reg: (k: string) => (el: HTMLElement | null) => void;
  highlight?: boolean;
  /** Widget output rendered under the code (the viewer cell). */
  output?: React.ReactNode;
}) {
  const shown = code.slice(0, state.chars);
  const lines = shown.split("\n");
  const tokens = React.useMemo(() => tokenizePython(code), [code]);
  const lineStarts = lines.reduce<number[]>((acc, l, k) => [...acc, k === 0 ? 0 : acc[k - 1] + lines[k - 1].length + 1], []);
  const typing = state.chars > 0 && state.chars < code.length;
  const lineCount = Math.max(1, lines.length);

  return (
    <div className="vDyGHq_cell-padder vUnnaG_cell-padder">
      <div className={cx("ry4-rG_cell-base", state.hover && "is-hover")}>
        <div className="ry4-rG_cell-header">
          <div className="ry4-rG_cell-title Fn2NZa_fontDetail">
            <I.Hammer />
            <div className="ry4-rG_title-text-container">
              <span>{title}</span>
            </div>
          </div>
        </div>
        <div className="ry4-rG_cell-toolbar-placer">
          <div className="ry4-rG_cell-toolbar">
            <div className="ry4-rG_subcell-toolbar show-on-hover" />
            <div className="h5mj-container-88 h5mj-center-90">
              <div className="isnwAW_split-button-container show-on-hover isnwAW_primary">
                <button ref={reg(`run:${id}`)} className="lpFpfW_button lpFpfW_primary lpFpfW_tiny isnwAW_primary-button" tabIndex={-1}>
                  <I.Play />
                  Run
                </button>
                <div className="isnwAW_divider-tick" />
                <div className="_0xt7Xa_portal-container">
                  <button className="lpFpfW_button lpFpfW_primary lpFpfW_tiny lpFpfW_square isnwAW_secondary-actions-button" tabIndex={-1}>
                    <span className="lpFpfW_dropdown-carrot">
                      <I.ChevronDown />
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="ry4-rG_cell-container">
          <div className="ry4-rG_contents-container" style={{ position: "relative" }}>
            <div className={cx("ry4-rG_code-editor-container", state.logs && !output && "h5m-logs-last")}>
              <div className="dJgMNq_inline-code-editor">
                <div className="dJgMNq_code" ref={reg(`editor:${id}`)}>
                  <div className="cm-theme-none dJgMNq_code-mirror-input">
                    <div className="cm-editor h5mc-1 h5mc-2 h5mc-4 h5mc-20 h5mc-1c">
                      <div className="cm-scroller">
                        <div className="cm-gutters">
                          {/* The gutter matches the content's 8px top and bottom padding, so its
                              background and border run the editor's full height. */}
                          <div className="cm-gutter cm-lineNumbers" style={{ paddingTop: 8, paddingBottom: 8 }}>
                            {Array.from({ length: lineCount }, (_, k) => (
                              <div key={k} className="cm-gutterElement" style={{ height: 20, lineHeight: "20px" }}>
                                {k + 1}
                              </div>
                            ))}
                          </div>
                          <div className="cm-gutter cm-foldGutter" style={{ width: 10 }} />
                        </div>
                        <div className="cm-content">
                          {lines.map((l, k) => (
                            <div key={k} className="cm-line" style={{ height: 20, lineHeight: "20px" }}>
                              {l
                                ? highlightRange(tokens, code, lineStarts[k], lineStarts[k] + l.length)
                                : k === lines.length - 1 && typing
                                  ? null
                                  : <br />}
                              {typing && k === lines.length - 1 && <span className="h5m-caret" />}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <AnimatePresence initial={false}>
                  {state.logs && (
                    <motion.div
                      key="logs"
                      className="dJgMNq_logs-scroller"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25 }}
                    >
                      <div className="dJgMNq_logs-header">
                        <I.Logs />
                        Logs
                      </div>
                      <pre className="dJgMNq_logs">
                        {/* One flex child, like the console's single text node, so the
                            column gap doesn't space out the lines. */}
                        <span>
                        {state.logs.map((line, k) => {
                          const hl = highlight && line.startsWith(NEW_CATEGORY);
                          return (
                            <motion.span
                              key={k}
                              ref={hl ? reg(`hl:${id}`) : undefined}
                              className={cls.logLine}
                              initial={{ opacity: 0, x: -6 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ duration: 0.18 }}
                            >
                              {hl ? (
                                // Like an editor's search match: a soft tint behind the
                                // text only, fading in once.
                                <motion.mark
                                  className={cls.logMatch}
                                  initial={{ backgroundColor: "rgba(214, 230, 255, 0)" }}
                                  animate={{ backgroundColor: "rgba(214, 230, 255, 1)" }}
                                  transition={{ duration: 0.5, ease: "easeOut" }}
                                >
                                  {line}
                                </motion.mark>
                              ) : (
                                line
                              )}
                            </motion.span>
                          );
                        })}
                        </span>
                      </pre>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
            {output}
            <AnimatePresence>
              {state.running && (
                <motion.div
                  className="vDyGHq_cell-running"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <I.AnimatedLoaderCircle />
                  Updating…
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* variables this cell defines */}
      <div className="vUnnaG_cell-out-bottom">
        <div className="vUnnaG_cell-outputs-bottom-display">
          <div className="vUnnaG_icon">
            <I.CornerDownRight />
          </div>
          {state.outputs.length === 0 ? (
            // Design change (Nathan, 2026-11-28): "No variables…" (was "No outputs…"); the row
            // lists the variables a cell defines, not its printed output.
            <div className="M43oeG_bean Fn2NZa_fontDetail M43oeG_neutral">No variables…</div>
          ) : (
            state.outputs.map((o) => (
              <motion.div
                key={o}
                ref={reg(`out:${o}`)}
                className="M43oeG_bean Fn2NZa_fontDetail M43oeG_info M43oeG_has-hover"
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 22 }}
              >
                <I.Variable />
                {o}
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
