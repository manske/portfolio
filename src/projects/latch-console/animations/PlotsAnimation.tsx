"use client";

// Plots, looped: an agent prompt becomes a cell and a widget renders. The prompt is finished in
// the Latch Agent box on the Plots home and the cursor presses Start; the console creates a new
// layout and opens it with the Agent panel, where the prompt is the first message. The agent
// names the notebook, writes a markdown cell saying what it's about to do, creates a code cell,
// runs it,
// and the cell's w_h5 widget opens the h5 viewer: it comes up under "Updating…", then fades up. The agent reports the cell ran and carries on.
//
// Choreography (one lead per beat; the shell never moves):
//   type     the rest of the prompt types in, a short burst at a typing pace
//   start    the cursor travels to Start and presses it; the text dims (submitting)
//   open     the page swaps under the shell to the new layout, Agent panel open
//   rename   "Renamed notebook": the title crossfades to the new name
//   markdown "Created markdown cell": its note (what the agent is doing) enters in the notebook
//   create   the code cell enters below it (the action row is support)
//   run      "Ran cell": the cell shows Running; the h5 viewer enters under "Updating…"
//            and the notebook glides down to it (the code is above; the viewer starts near the top)
//   render   the viewer fades up
//   hold     ~3s on the viewer, then crossfade back to the start
// Design changes (Nathan, 2026-11-27): no Edit Mode shell in the header, and the outline is
// collapsed so the notebook has the middle to itself. (2026-11-28) The code cell reads out of
// edit mode: no header, outline or code, only its widget.
// Runs only while on screen. With reduced motion it rests on the rendered widget.

import * as Icon from "lucide-react";
import * as React from "react";

import { ConsoleRoot } from "../ConsoleRoot";
import { AGENT_PROMPT, NOTEBOOK } from "../demo";
import { AgentPanel, CellName, type AgentAction } from "../screens/plots/AgentPanel";
import { CodeCell, MarkdownCell, NewCellBarInline, NewCellBarLastRow } from "../screens/plots/cells";
import { NotebookHeader } from "../screens/plots/NotebookHeader";
import { NotebookNavtree, type OutlineNode } from "../screens/plots/NotebookNavtree";
import { H5Widget } from "../screens/plots/H5Widget";
import { PlotsPage } from "../screens/PlotsScreen";
import { AppShell } from "../shell/AppShell";
import { HammerPlus } from "../vendor/components/icons/hammerPlus";
import { Markdown } from "../vendor/components/icons/markdown";
import { SquarePlayCheck } from "../vendor/components/icons/squarePlayCheck";
import page from "../vendor/pages/PlotsNotebook/index.module.css";
import a from "./plots.module.css";
import { glideScroll, scrollTopToTop } from "./scroll";

const W = 1280;
const H = 800;
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

/** Beat times (ms from the start of a loop). The cursor takes 650ms to travel. */
const T = {
  type: 500,
  cursorIn: 1350,
  toStart: 1500,
  clickStart: 2250,
  open: 2650,
  rename: 3250,
  markdown: 3900,
  create: 4800,
  run: 5700,
  render: 6800,
  result: 8300,
  reset: 11600,
  back: 11800,
  clear: 12300,
  loop: 12600,
} as const;
const PRESS = 110;

const CURSOR_START: [number, number] = [930, 470];

/** The prompt starts part-typed; the rest types in. */
const TYPED = "Cluster the Visium spots and plot ";
const TO_TYPE = AGENT_PROMPT.slice(TYPED.length);
/** Per-keystroke times from T.type: ~45ms a key with a little unevenness, a beat after spaces. */
const KEY_TIMES = (() => {
  const out: number[] = [];
  let t = 0;
  for (let i = 0; i < TO_TYPE.length; i++) {
    out.push(t);
    t += 38 + ((i * 37) % 23) + (TO_TYPE[i] === " " ? 55 : 0);
  }
  return out;
})();

const NEW_NOTEBOOK = "Untitled Layout";
const CELL_NAME = "Cluster Visium spots";
const WIDGET_LABEL = "Mouse brain spatial";
/** The agent's note in the notebook: what it's about to do, before the code. */
const MD_SOURCE = `## ${CELL_NAME}
Load \`mouse_brain.h5ad\`, build a neighbor graph and cluster the spots with Leiden, then open it in the h5 viewer to see each cluster where it sits in the tissue.`;
const CELL_SOURCE = `import scanpy as sc
from latch.ldata.path import LPath
from lplots.widgets.h5 import w_h5

path = LPath("latch:///mouse_brain.h5ad").download()
adata = sc.read_h5ad(path)
sc.pp.neighbors(adata)
sc.tl.leiden(adata, key_added="cluster")
w_h5(label="${WIDGET_LABEL}", ann_data=adata)`;

type Cell = "none" | "created" | "running" | "ran";
type State = {
  page: "home" | "notebook";
  typed: number;
  typing: boolean;
  submitted: boolean;
  cursor: [number, number];
  cursorShown: boolean;
  pressed: boolean;
  startPressed: boolean;
  renamed: boolean;
  /** The agent's markdown cell is in the notebook. */
  md: boolean;
  cell: Cell;
  /** Agent action rows shown (rename, create, run, result). */
  actions: number;
  status?: string;
};
const INITIAL: State = {
  page: "home",
  typed: 0,
  typing: false,
  submitted: false,
  cursor: CURSOR_START,
  cursorShown: false,
  pressed: false,
  startPressed: false,
  renamed: false,
  md: false,
  cell: "none",
  actions: 0,
  status: undefined,
};
const FINAL: State = {
  ...INITIAL,
  page: "notebook",
  typed: TO_TYPE.length,
  submitted: true,
  renamed: true,
  md: true,
  cell: "ran",
  actions: 5,
  status: "Thinking…",
};

const ACTIONS: AgentAction[] = [
  { key: "rename", icon: <Icon.FilePenLine />, label: "Renamed notebook" },
  { key: "markdown", icon: <Markdown />, label: "Created markdown cell", expandable: true },
  {
    key: "create",
    icon: <HammerPlus />,
    label: (
      <>
        Created code cell <CellName>{CELL_NAME}</CellName>
      </>
    ),
    expandable: true,
  },
  {
    key: "run",
    icon: <Icon.Play />,
    label: (
      <>
        Ran cell <CellName>{CELL_NAME}</CellName>
      </>
    ),
    expandable: true,
  },
  {
    key: "result",
    icon: <SquarePlayCheck />,
    label: (
      <>
        Cell <CellName>{CELL_NAME}</CellName> ran successfully
      </>
    ),
    expandable: true,
  },
];

/** Elements that shift when something is inserted above them; they glide instead of jumping. */
const FLIP = [
  "[data-testid=agent-status]",
  "[data-anim=last-row]",
  "[data-anim=cell] [class*=transform-output-container]",
  "[data-anim=cell] [class*=cell-out-bottom]",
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

export function PlotsAnimation({ className }: { className?: string }) {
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
      // Rest with the viewer in view, as the loop ends.
      const id = window.setTimeout(() => {
        const root = frame.current;
        const p = root?.querySelector<HTMLElement>("[data-anim=notebook] [data-testid=plot-layout]");
        const w = root?.querySelector<HTMLElement>("[data-anim=cell] [data-part=viewer]");
        if (p != null && w != null) p.scrollTop = scrollTopToTop(p, w, 56);
      }, 60);
      return () => window.clearTimeout(id);
    }
    const el = frame.current;
    if (el == null) return;
    let timers: number[] = [];
    let stopScroll = () => {};
    /** The notebook's scrolling pane. */
    const pane = () => el.querySelector<HTMLElement>("[data-anim=notebook] [data-testid=plot-layout]");
    const clear = () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers = [];
      stopScroll();
      const p = pane();
      if (p != null) p.scrollTop = 0;
    };
    const at = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
    const set = (patch: Partial<State>) => setS((x) => ({ ...x, ...patch }));
    const click = (ms: number, then: Partial<State>, extra?: Partial<State>) => {
      at(ms, () => set({ pressed: true, ...extra }));
      at(ms + PRESS, () => set({ pressed: false, ...then }));
    };
    const cycle = () => {
      // Finish typing the prompt.
      KEY_TIMES.forEach((t, i) => at(T.type + t, () => set({ typed: i + 1, typing: true })));
      at(T.type + KEY_TIMES[KEY_TIMES.length - 1] + 120, () => set({ typing: false }));
      // Start.
      at(T.cursorIn, () => set({ cursorShown: true }));
      at(T.toStart, () => {
        const p = point("[data-anim=home] [data-testid=start-button]", 0.5, 0.5, -4, 2);
        if (p != null) set({ cursor: p });
      });
      click(T.clickStart, { startPressed: false, submitted: true }, { startPressed: true });
      // The new layout opens with the Agent panel; the prompt is its first message.
      at(T.open, () => set({ page: "notebook", cursorShown: false, status: "Thinking…" }));
      at(T.rename, () => set({ renamed: true, actions: 1 }));
      at(T.markdown, () => set({ md: true, actions: 2 }));
      at(T.create, () => set({ cell: "created", actions: 3, status: "Executing…" }));
      at(T.run, () => set({ cell: "running", actions: 4, status: "Waiting for cell execution…" }));
      // A beat after the viewer mounts, glide down so it starts near the top of the pane.
      at(T.run + 120, () => {
        const p = pane();
        const w = el.querySelector<HTMLElement>("[data-anim=cell] [data-part=viewer]");
        if (p != null && w != null) stopScroll = glideScroll(p, scrollTopToTop(p, w, 56), 900);
      });
      at(T.render, () => set({ cell: "ran" }));
      at(T.result, () => set({ actions: 5, status: "Thinking…" }));
      // Back to the start: the home resets out of sight, then the pages crossfade.
      at(T.reset, () => set({ typed: 0, typing: false, submitted: false, cursor: CURSOR_START }));
      at(T.back, () => set({ page: "home" }));
      at(T.clear, () => {
        stopScroll();
        const p = pane();
        if (p != null) p.scrollTop = 0;
        set({ renamed: false, md: false, cell: "none", actions: 0, status: undefined });
      });
      at(T.loop, () => {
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

  // FLIP: whatever an insertion pushes down glides to its new place (transform only).
  const lastTops = React.useRef(new Map<string, number>());
  React.useLayoutEffect(() => {
    const el = frame.current;
    if (el == null) return;
    const k = el.getBoundingClientRect().width / W || 1;
    const seen = new Map<string, number>();
    const notebookShown = s.page === "notebook";
    for (const sel of FLIP) {
      el.querySelectorAll<HTMLElement>(sel).forEach((n, i) => {
        const key = `${sel}#${i}`;
        const top = n.getBoundingClientRect().top / k;
        seen.set(key, top);
        const before = lastTops.current.get(key);
        if (reduced || !notebookShown || before == null || Math.abs(before - top) < 0.5) return;
        if (Math.abs(before - top) > 160) {
          // Pushed a long way (past a whole new cell or figure): it shows up in its new place
          // rather than sliding across the newcomer.
          n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 160, easing: EASE_OUT, fill: "backwards" });
          return;
        }
        n.animate([{ transform: `translateY(${before - top}px)` }, { transform: "none" }], {
          // The agent's status line moves quickly out of the place a new action row is taking
          // (the row enters 180ms later; see plots.module.css .actionEnter).
          duration: sel === "[data-testid=agent-status]" ? 260 : 420,
          easing: EASE_OUT,
        });
      });
    }
    lastTops.current = seen;
  });

  const prompt = TYPED + TO_TYPE.slice(0, s.typed);
  const cellShown = s.cell !== "none";
  const widgetShown = s.cell === "running" || s.cell === "ran";
  // The markdown cell's heading heads the outline, the code cell under it (collapsed, so out of
  // sight, but kept true).
  const cellNode: OutlineNode[] = cellShown
    ? [{ kind: "cell", name: CELL_NAME, icon: <Icon.Hammer />, hasWidgets: widgetShown }]
    : [];
  const outline: OutlineNode[] = s.md ? [{ kind: "header", title: CELL_NAME, children: cellNode }] : cellNode;
  const [cx, cy] = s.cursor;

  return (
    <ConsoleRoot width={W} height={H} className={className}>
      <div ref={frame} className={a.frame}>
        <AppShell active="plots">
          <div className={a.stage}>
            {/* Plots home */}
            <div
              className={a.layerHome}
              data-on={String(s.page === "home")}
              data-anim="home"
              data-start-pressed={String(s.startPressed)}
            >
              <PlotsPage
                prompter={{
                  prompt,
                  focused: !s.submitted,
                  loading: s.submitted,
                  caret: s.submitted ? undefined : <span className={a.caret} data-typing={String(s.typing)} />,
                }}
              />
            </div>

            {/* The new layout, Agent panel open */}
            <div className={a.layerNotebook} data-on={String(s.page === "notebook")} data-anim="notebook">
              <div className={page["page-container"]}>
                <div className={page["container"]} data-testid="notebook-container">
                  <NotebookHeader
                    title={s.renamed ? NOTEBOOK : NEW_NOTEBOOK}
                    titleNode={
                      <div className={a.titleStack} data-renamed={String(s.renamed)}>
                        <span>{NEW_NOTEBOOK}</span>
                        <span>{NOTEBOOK}</span>
                      </div>
                    }
                    colors={["#327E09", "#FFC6A9"]}
                    tabs={["Tab 1"]}
                    activeTab={0}
                    editMode={false}
                  />
                  <div className={page["work-area"]}>
                    <div className={a.outline} data-has-cell={String(cellShown)}>
                      <NotebookNavtree outline={outline} collapsed />
                    </div>
                    <div className={`${page["plot-layout"]} ${page["dev-mode"]}`} data-testid="plot-layout">
                      <div className={page["cells-container"]}>
                        {s.md && (
                          <div className={a.cellEnter} data-anim="md">
                            <NewCellBarInline id="new-cell-bar-md" />
                            <MarkdownCell cellId="agent-md" source={MD_SOURCE} testId="markdown-cell">
                              <h2>{CELL_NAME}</h2>
                              <p>
                                Load <code>mouse_brain.h5ad</code>, build a neighbor graph and cluster the spots
                                with Leiden, then open it in the h5 viewer to see each cluster where it sits in the
                                tissue.
                              </p>
                            </MarkdownCell>
                          </div>
                        )}
                        {cellShown && (
                          <div className={a.cellEnter} data-anim="cell">
                            <NewCellBarInline id="new-cell-bar-0" />
                            <CodeCell
                              cellId="agent-cell"
                              tfId={1}
                              runCount={s.cell === "ran" ? 1 : "-"}
                              name={CELL_NAME}
                              source={CELL_SOURCE}
                              // Design change (Nathan, 2026-11-28): the cell as it reads out of edit
                              // mode, as in Data → Plots: code hidden (the console's collapsed
                              // editor), no header, no outline (only on hover), no output rows, so
                              // the demo is about the result, not the code the agent wrote.
                              collapsed
                              outlineOnHover
                              bare
                              outputs={s.cell === "ran" ? ["adata", "path"] : []}
                              running={s.cell === "running"}
                              widgets={
                                widgetShown ? (
                                  <H5Widget
                                    running={s.cell === "running"}
                                    className={a.widget}
                                    data-drawn={String(s.cell === "ran")}
                                  />
                                ) : undefined
                              }
                              testId="code-cell"
                            />
                          </div>
                        )}
                        <div data-anim="last-row">
                          <NewCellBarLastRow id="new-cell-bar-last" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <AgentPanel
                  prompt={AGENT_PROMPT}
                  actions={ACTIONS.slice(0, s.actions).map((x) => ({ ...x, className: a.actionEnter }))}
                  status={s.status}
                />
              </div>
            </div>
          </div>
        </AppShell>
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
