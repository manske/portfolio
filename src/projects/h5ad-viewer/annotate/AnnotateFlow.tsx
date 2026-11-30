"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";

import "../product/console.css";
import "../product/states.css";

import {
  ANNOTATION_COLOR,
  CELL_TYPES,
  DISPLAY_CELLS,
  DISPLAY_GENES,
  colorsFor,
  displayCount,
  getAtlas,
  hexToRgb,
} from "../data/atlas";
import { NEW_CATEGORY, OBS_KEY, getAnnotationScene } from "../data/annotation";
import { ScatterCanvas } from "../engine/ScatterCanvas";
import { ScatterEngine, easeOutBack, radialOrder } from "../engine/scatterEngine";
import { Timeline, fmt, tween, typeText, useReducedMotion, useRollingNumber, useScene } from "../engine/timeline";
import * as I from "../product/icons";
import { screenScale, useScriptedCursor } from "../ui/cursor";
import cls from "./AnnotateFlow.module.css";

const CATEGORICAL = [OBS_KEY, "leiden", "sample", "phase"];
const CONTINUOUS = ["total_counts", "n_genes_by_counts", "pct_counts_mt", "S_score", "G2M_score"];

type ToolKey = "Pan" | "Lasso" | "Box";
const TOOLS: { key: ToolKey; icon: React.ReactNode }[] = [
  { key: "Pan", icon: <I.Hand /> },
  { key: "Lasso", icon: <I.Lasso /> },
  { key: "Box", icon: <I.SquareDashedMousePointer /> },
];

/** ViewerReplica's plot toolbar button. */
function ToolButton({
  refCb,
  active,
  children,
}: {
  refCb?: (el: HTMLElement | null) => void;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      ref={refCb}
      type="button"
      tabIndex={-1}
      className={cx(
        "lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square",
        active && "lpFpfW_pressed h5m-tool-active",
      )}
    >
      {children}
    </button>
  );
}

interface Panel {
  open: boolean;
  obsOpen: boolean;
  obsKey: string | null;
  catOpen: boolean;
  catNew: boolean;
  text: string;
  focus: boolean;
  hover: string | null;
  pressed: boolean;
}
const PANEL0: Panel = {
  open: false,
  obsOpen: false,
  obsKey: null,
  catOpen: false,
  catNew: false,
  text: "",
  focus: false,
  hover: null,
  pressed: false,
};

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export interface AnnotateFlowProps {
  className?: string;
  /** Max width of the viewer in px (same 880 × 710 proportions as ViewerReplica); it shrinks to fit. */
  size?: number;
  onAnnotated?: (count: number) => void;
  /**
   * Externally sequenced playback (e.g. inside the notebook): each new value
   * plays the replay once, then calls onDone. Omit to loop on its own.
   */
  playKey?: number;
  onDone?: () => void;
}

/**
 * Looping replay of lasso → Annotate → Add cells, rendered with the console's
 * own markup and compiled styles (see product/console.css).
 */
export function AnnotateFlow({ className, size = 880, onAnnotated, playKey, onDone }: AnnotateFlowProps) {
  const controlled = playKey !== undefined;
  const onDoneRef = React.useRef(onDone);
  onDoneRef.current = onDone;
  const atlas = React.useMemo(getAtlas, []);
  const reduced = useReducedMotion();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const winRef = React.useRef<HTMLDivElement>(null);
  const plotRef = React.useRef<HTMLDivElement>(null);
  const els = React.useRef<Record<string, HTMLElement | null>>({});
  const reg = (k: string) => (el: HTMLElement | null) => {
    els.current[k] = el;
  };

  const [engine, setEngine] = React.useState<ScatterEngine | null>(null);
  const [tool, setTool] = React.useState<ToolKey>("Pan");
  const [toast, setToast] = React.useState(false);
  const pillId = `h5m-tool-pill-${React.useId()}`;
  const [lasso, setLasso] = React.useState<{ pts: [number, number][]; closed: boolean } | null>(null);
  const [selected, setSelected] = React.useState<number | null>(null);
  const [panel, setPanel] = React.useState<Panel>(PANEL0);
  const [annotated, setAnnotated] = React.useState(false);
  const [, rerender] = React.useReducer((x: number) => x + 1, 0);
  const cursor = useScriptedCursor(winRef);

  const scene = React.useMemo(() => {
    const a = getAnnotationScene();
    const base = colorsFor(atlas, "cellType");
    const done = base.slice();
    const blue = hexToRgb(ANNOTATION_COLOR);
    const dim = new Float32Array(atlas.n);
    const pop = new Float32Array(atlas.n);
    for (let i = 0; i < atlas.n; i++) {
      const m = a.mask[i] === 1;
      if (m) done.set(blue, i * 3);
      dim[i] = m ? 0.8 : 0.18;
      pop[i] = m ? 2.2 : 1;
    }
    return {
      ...a,
      base,
      done,
      dim,
      pop,
      order: radialOrder(atlas.spatial, atlas.n, a.follicle.cx, a.follicle.cy),
    };
  }, [atlas]);

  React.useEffect(() => {
    const el = plotRef.current;
    if (!el) return;
    const ro = new ResizeObserver(rerender);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  React.useEffect(() => {
    if (reduced && engine) {
      engine.jump({ colors: scene.done, alpha: 0.8 });
      setAnnotated(true);
    }
  }, [reduced, engine, scene]);

  const toWin = React.useCallback(
    (x: number, y: number): [number, number] => {
      const w = winRef.current?.getBoundingClientRect();
      const p = plotRef.current?.getBoundingClientRect();
      if (!engine || !w || !p) return [0, 0];
      // All on-screen pixels (the engine sizes itself from getBoundingClientRect too);
      // converted to the window's own layout pixels for the cursor and lasso overlay.
      const [sx, sy] = engine.toScreen(x, y);
      const s = screenScale(winRef.current);
      return [(p.left - w.left + sx) / s, (p.top - w.top + sy) / s];
    },
    [engine],
  );

  useScene(
    rootRef,
    async (tl: Timeline) => {
      if (!engine) return;
      const { wait } = tl;
      const e = els.current;
      const patch = (p: Partial<Panel>) => setPanel((s) => ({ ...s, ...p }));

      // -- reset ---------------------------------------------------------------
      engine.setColors(scene.base, { duration: 700 });
      engine.setAlpha(0.8, { duration: 500 });
      engine.setSize(1, { duration: 500 });
      setLasso(null);
      setSelected(null);
      setPanel(PANEL0);
      setAnnotated(false);
      setToast(false);
      setTool("Pan");
      if (e.sidebar) e.sidebar.scrollTop = 0;
      const win = winRef.current!;
      cursor.x.set(win.offsetWidth * 0.72);
      cursor.y.set(win.offsetHeight + 30);
      cursor.setVisible(true);
      await wait(700);

      // -- lasso tool in the plot toolbar ------------------------------------------
      await cursor.moveToEl(tl, e["tb:Lasso"], 0.9);
      await cursor.click(tl);
      setTool("Lasso");
      await wait(250);

      // -- draw around a follicle --------------------------------------------------
      const poly = scene.poly;
      const [sx, sy] = toWin(...poly[0]);
      await cursor.moveTo(tl, sx, sy, 0.7);
      await tween(tl, 1700, (p) => {
        const k = p * (poly.length - 1);
        const j = Math.floor(k);
        const f = k - j;
        const a = poly[j];
        const b = poly[Math.min(j + 1, poly.length - 1)];
        const head: [number, number] = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
        setLasso({ pts: [...poly.slice(0, j + 1), head], closed: false });
        const [px, py] = toWin(...head);
        cursor.x.set(px);
        cursor.y.set(py);
      });
      await cursor.moveTo(tl, sx, sy, 0.2);
      setLasso({ pts: poly, closed: true });
      engine.setAlpha(scene.dim, { duration: 450 });
      setSelected(displayCount(scene.count));
      patch({ open: true });
      await wait(800);

      // -- Annotate: observation ------------------------------------------------------
      await cursor.moveToEl(tl, e.obsSelect, 0.7);
      await cursor.click(tl);
      patch({ obsOpen: true });
      await wait(380);
      await cursor.moveToEl(tl, e[`obs:${OBS_KEY}`], 0.45);
      patch({ hover: OBS_KEY });
      await wait(220);
      await cursor.click(tl);
      patch({ obsOpen: false, obsKey: OBS_KEY, hover: null });
      await wait(450);

      // -- Annotate: category ---------------------------------------------------------
      await cursor.moveToEl(tl, e.catSelect, 0.45);
      await cursor.click(tl);
      patch({ catOpen: true });
      await wait(380);
      await cursor.moveToEl(tl, e["cat:new"], 0.35);
      patch({ hover: "new" });
      await wait(220);
      await cursor.click(tl);
      patch({ catOpen: false, catNew: true, hover: null });
      await wait(320);

      await cursor.moveToEl(tl, e.catInput, 0.4, -40);
      await cursor.click(tl);
      patch({ focus: true });
      await typeText(tl, NEW_CATEGORY, (text) => patch({ text }));
      await wait(260);

      await cursor.moveToEl(tl, e.addBtn, 0.5);
      patch({ pressed: true });
      await cursor.click(tl);
      await wait(380);

      // -- the cells land in the new category -------------------------------------------
      setPanel(PANEL0);
      setSelected(null);
      setLasso(null);
      setAnnotated(true);
      setToast(true);
      onAnnotated?.(displayCount(scene.count));
      engine.setColors(scene.done, { duration: 650, stagger: 600, order: scene.order, easing: easeOutBack });
      engine.setSize(scene.pop, { duration: 240, stagger: 600, order: scene.order });
      engine.setAlpha(0.8, { duration: 900, delay: 250 });
      await wait(260);
      engine.setSize(1, { duration: 900, stagger: 600, order: scene.order, easing: easeOutBack });
      setTool("Pan");
      await cursor.moveToEl(tl, e[`cat:${NEW_CATEGORY}`], 0.9, 30);
      await wait(3400);
      setToast(false);
      cursor.setVisible(false);
      await wait(600);
      onDoneRef.current?.();
    },
    {
      ready: engine != null && !reduced && (!controlled || playKey! > 0),
      loop: !controlled,
      restartKey: playKey,
    },
  );

  const counts = annotated ? scene.after : scene.before;
  const lassoPx = lasso && engine ? lasso.pts.map(([x, y]) => engine.toScreen(x, y)) : null;

  return (
    <div ref={rootRef} className={cx(cls.stage, className)}>
      <div ref={winRef} className={cx("h5m-product", cls.window)} style={{ maxWidth: size }}>
        <div className="W76ZHq_w-container Fn2NZa_fontDetail">
          <div className="Hm7vBW_container" style={{ height: "auto", aspectRatio: "880 / 710" }}>
            {/* header */}
            <div className="Hm7vBW_header-left Hm7vBW_header">
              <div className="h5mj-container-88 h5mj-center-90 Hm7vBW_obs-select-button-grow">
                <div className="_0xt7Xa_portal-container Hm7vBW_obs-select-button-grow">
                  <button className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_sm Hm7vBW_obs-select-button-grow">
                    <div className="Hm7vBW_obs-select-button-text">X_spatial</div>
                    <div className="pushdown" />
                    <I.ChevronDown />
                  </button>
                </div>
              </div>
            </div>
            <div className="Hm7vBW_header-right Hm7vBW_header">
              <div className="Hm7vBW_metadata Fn2NZa_fontDetail">
                {fmt(DISPLAY_CELLS)} cells × {fmt(DISPLAY_GENES)} genes
              </div>
              <div className="pushdown" />
              <div className="_0xt7Xa_portal-container">
                <button className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square">
                  <I.Ellipsis />
                </button>
              </div>
              <div className="h5mj-container-88 h5mj-center-90">
                <button className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square">
                  <I.Download />
                </button>
              </div>
              <div className="h5mj-container-88 h5mj-center-90">
                <button className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square Hm7vBW_full-screen-button">
                  <I.Maximize />
                </button>
              </div>
            </div>

            {/* metadata column */}
            <div className="Hm7vBW_metadata-column Hm7vBW_border-right">
              <div
                className="Hm7vBW_metadata-resize-container -o34Ca_resize-container -o34Ca_left-right -o34Ca_right-drag-area"
                style={{ width: 240 }}
              >
                <div className="Hm7vBW_scroll-container-outer">
                  <div ref={reg("sidebar")} className="Hm7vBW_scroll-container" style={{ overflowAnchor: "none" }}>
                    <Section icon={<I.Shapes />} title="Categorical Observations">
                      {CATEGORICAL.map((key) =>
                        key === OBS_KEY ? (
                          <TreeItem key={key} name={key} expanded active selecting={selected != null} title={`Category: ${key} with ${CELL_TYPES.length + (annotated ? 1 : 0)} unique values`}>
                            <AnimatePresence initial={false}>
                              {annotated && (
                                <motion.div
                                  key="new"
                                  ref={reg(`cat:${NEW_CATEGORY}`)}
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: "auto" }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                                  style={{ overflow: "hidden" }}
                                >
                                  <CategoricalItem
                                    value={NEW_CATEGORY}
                                    count={displayCount(scene.count)}
                                    from={0}
                                    color={ANNOTATION_COLOR}
                                  />
                                </motion.div>
                              )}
                            </AnimatePresence>
                            {CELL_TYPES.map((t, k) => (
                              <CategoricalItem
                                key={t.name}
                                value={t.name}
                                count={displayCount(counts[k])}
                                color={t.color}
                                selecting={selected != null}
                              />
                            ))}
                          </TreeItem>
                        ) : (
                          <TreeItem key={key} name={key} selecting={selected != null} />
                        ),
                      )}
                    </Section>
                    <Section icon={<I.Hash />} title="Continuous Observations" plus={false}>
                      {CONTINUOUS.map((key) => (
                        <TreeItem key={key} name={key} />
                      ))}
                    </Section>
                  </div>
                </div>
              </div>
            </div>

            {/* plot column */}
            <div className="Hm7vBW_plot-column">
              <div className="Hm7vBW_plotly-container">
                <div ref={plotRef} className="Hm7vBW_data-container">
                  <ScatterCanvas
                    n={atlas.n}
                    positions={atlas.spatial}
                    colors={reduced ? scene.done : scene.base}
                    pointSize={3}
                    shape="circle"
                    onReady={(eng) => {
                      eng.jump({ alpha: 0.8 });
                      setEngine(eng);
                    }}
                  >
                    <svg className={cls.overlay} aria-hidden>
                      {lassoPx && (
                        <>
                          <path
                            className="h5m-lasso"
                            d={`M${lassoPx.map((p) => p.join(",")).join("L")}${lasso!.closed ? "Z" : ""}`}
                          />
                          {lasso!.closed &&
                            lassoPx
                              .filter((_, k) => k % 3 === 0)
                              .map(([x, y], k) => (
                                <motion.circle
                                  key={k}
                                  className="h5m-lasso-vertex"
                                  cx={x}
                                  cy={y}
                                  initial={{ r: 0 }}
                                  animate={{ r: 4.5 }}
                                  transition={{ delay: k * 0.02, type: "spring", stiffness: 600, damping: 22 }}
                                />
                              ))}
                        </>
                      )}
                    </svg>
                  </ScatterCanvas>
                </div>

                <div className="Hm7vBW_top-left-toolbar-container">
                  <AnimatePresence>
                    {panel.open && (
                      <motion.div
                        className="Hm7vBW_annotation-toolbar-container Hm7vBW_plot-overlay"
                        // Sized to content (the console's max-width: 240px still applies); the
                        // replica's toolbar container is narrower than the console's, so
                        // shrink-to-fit would otherwise wrap the header.
                        // 8px from the plot corner, as in ViewerReplica (the panel is absolute, so padding does not apply).
                        style={{ pointerEvents: "auto", transformOrigin: "top left", width: "max-content", minWidth: 200, margin: 8 }}
                        initial={{ opacity: 0, scale: 0.96, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.15 } }}
                        transition={{ type: "spring", stiffness: 500, damping: 34 }}
                      >
                        <AnnotationToolbar panel={panel} reg={reg} selected={selected ?? 0} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="Hm7vBW_top-right-toolbar-container">
                  {/* Same plot toolbar as ViewerReplica: console link Buttons + lucide icons. */}
                  <div className="Hm7vBW_plot-overlay h5m-plot-toolbar" role="toolbar" aria-label="Plot tools">
                    <div className="h5m-plot-toolbar-group">
                      {TOOLS.map((t) => (
                        <ToolButton key={t.key} refCb={reg(`tb:${t.key}`)} active={tool === t.key}>
                          {tool === t.key && (
                            <motion.span layoutId={pillId} className="h5m-tool-pill" transition={{ type: "spring", stiffness: 520, damping: 38 }} />
                          )}
                          {t.icon}
                        </ToolButton>
                      ))}
                    </div>
                    <span className="h5m-plot-toolbar-divider" />
                    <div className="h5m-plot-toolbar-group">
                      <ToolButton>
                        <I.ZoomIn />
                      </ToolButton>
                      <ToolButton>
                        <I.ZoomOut />
                      </ToolButton>
                      <ToolButton>
                        <I.Scan />
                      </ToolButton>
                    </div>
                    <span className="h5m-plot-toolbar-divider" />
                    <div className="h5m-plot-toolbar-group">
                      <ToolButton>
                        <I.ImageDown />
                      </ToolButton>
                      <ToolButton>
                        <I.Cog />
                      </ToolButton>
                    </div>
                  </div>
                </div>

                <ol className="h5m-toast-viewport" aria-live="polite">
                  <AnimatePresence>
                    {toast && (
                      <motion.li
                        key="toast"
                        className="h5m-toast"
                        initial={{ opacity: 0, y: 16, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }}
                        transition={{ type: "spring", stiffness: 400, damping: 28 }}
                      >
                        <span className="h5m-toast-pill">
                          <span className="h5m-toast-icon">
                            <I.Check />
                          </span>
                          <code>adata.obs[&quot;{OBS_KEY}&quot;]</code>
                          <span>
                            {fmt(displayCount(scene.count))} cells →{" "}
                            <span className="h5m-toast-swatch" style={{ backgroundColor: ANNOTATION_COLOR }} />
                            <b>{NEW_CATEGORY}</b>
                          </span>
                        </span>
                      </motion.li>
                    )}
                  </AnimatePresence>
                </ol>

                <div className="Hm7vBW_bottom-left-toolbar-container">
                  <div>
                    <div className="Hm7vBW_plot-overlay-text Hm7vBW_plot-overlay Fn2NZa_fontDetail">
                      <I.Cells />
                      {fmt(DISPLAY_CELLS)} cells
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        {cursor.element}
      </div>
    </div>
  );
}

/**
 * The annotation panel frozen in its filled-in state (observation and new category
 * chosen), for still images such as the portfolio card.
 */
export function AnnotationPanelStill({ selected, obsKey, category }: { selected: number; obsKey: string; category: string }) {
  const panel: Panel = { ...PANEL0, open: true, obsKey, catNew: true, text: category };
  return (
    <div className="h5m-product" style={{ background: "transparent" }}>
      <div
        className="Hm7vBW_annotation-toolbar-container Hm7vBW_plot-overlay"
        style={{ position: "static", width: "max-content", minWidth: 200 }}
      >
        <AnnotationToolbar panel={panel} reg={() => () => {}} selected={selected} rollFrom={selected} />
      </div>
    </div>
  );
}

function AnnotationToolbar({
  panel,
  reg,
  selected,
  rollFrom = 0,
}: {
  panel: Panel;
  reg: (k: string) => (el: HTMLElement | null) => void;
  selected: number;
  /** Where the cell count rolls up from (the still panel starts at its final value). */
  rollFrom?: number;
}) {
  const canSubmit = panel.obsKey != null && panel.catNew && panel.text.length > 0;
  return (
    <>
      <div className="Hm7vBW_annotation-toolbar-header Fn2NZa_fontDetail Hm7vBW_expanded">
        <button className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square">
          <I.ChevronDown />
        </button>
        <p>
          <I.Lasso />
          <Rolling value={selected} from={rollFrom} /> cells selected
        </p>
        <div className="pushdown" />
        <div className="h5mj-container-88 h5mj-center-90">
          <button className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_danger lpFpfW_square">
            <I.X />
          </button>
        </div>
      </div>
      <div className="LlHlKq_container">
        <div className="LlHlKq_content">
          <div className="LlHlKq_content-header Fn2NZa_fontDetail">
            <I.AddCells /> <p>Annotate</p>
          </div>

          <Select
            refCb={reg("obsSelect")}
            open={panel.obsOpen}
            value={panel.obsKey}
            placeholder="Select observation..."
            options={[
              { key: "new-obs", label: "New observation...", icon: <I.SquarePlus /> },
              ...CATEGORICAL.map((k) => ({ key: k, label: k, refCb: reg(`obs:${k}`) })),
            ]}
            hover={null}
          />

          {panel.obsKey && (
            <Select
              refCb={reg("catSelect")}
              open={panel.catOpen}
              value={panel.catNew ? "Add new category..." : null}
              valueIcon={panel.catNew ? <I.SquarePlus /> : undefined}
              placeholder="Select category…"
              options={[
                { key: "new", label: "Add new category...", icon: <I.SquarePlus />, refCb: reg("cat:new") },
                ...CELL_TYPES.map((t) => ({ key: t.name, label: t.name })),
              ]}
              hover={null}
            />
          )}

          {panel.catNew && (
            <div className="h5mj-container-202 h5mj-sm-207">
              <div className="h5mj-subContainer-204">
                <div ref={reg("catInput")} className="RUvsbq_input-container RUvsbq_sm">
                  <input
                    className={cx("RUvsbq_input RUvsbq_grey", panel.focus && "is-focus")}
                    placeholder="New category name…"
                    value={panel.text}
                    readOnly
                    tabIndex={-1}
                  />
                </div>
              </div>
            </div>
          )}

          <button
            ref={reg("addBtn")}
            className={cx(
              "lpFpfW_button lpFpfW_primary lpFpfW_tiny LlHlKq_submit-button",
              !canSubmit && "lpFpfW_disabled",
              panel.pressed && "lpFpfW_pressed",
            )}
            disabled={!canSubmit}
            tabIndex={-1}
          >
            Add cells
          </button>
        </div>
      </div>
    </>
  );
}

interface Opt {
  key: string;
  label: string;
  icon?: React.ReactNode;
  refCb?: (el: HTMLElement | null) => void;
}

/** components/select markup (react-jss classes harvested from the console). */
function Select({
  refCb,
  open,
  value,
  valueIcon,
  placeholder,
  options,
  hover,
}: {
  refCb: (el: HTMLElement | null) => void;
  open: boolean;
  value: string | null;
  valueIcon?: React.ReactNode;
  placeholder: string;
  options: Opt[];
  hover: string | null;
}) {
  return (
    <div className="h5mj-container-202">
      <div className="h5mj-subContainer-204" style={{ position: "relative" }}>
        <div ref={refCb} className={cx("h5mj-styledControl-170 h5mj-buttonContainer-172 h5mj-sm-190", open && "h5mj-active-187")}>
          <div className="h5mj-buttonTitle-183">
            {value ? (
              <>
                {valueIcon && <div className="h5mj-iconContainer-177">{valueIcon}</div>}
                {value}
              </>
            ) : (
              <span className="h5mj-placeholder-175">{placeholder}</span>
            )}
          </div>
          <I.ChevronDown className={cx("h5mj-chevron-184 nopointer icon", open && "h5mj-active-187")} />
        </div>
        <AnimatePresence>
          {open && (
            <motion.div
              className="h5mj-pickerContentContainer-176"
              style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, minWidth: 220 }}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              transition={{ duration: 0.15 }}
            >
              {options.map((o) => (
                <div key={o.key} ref={o.refCb} className={cx("h5mj-pickerRow-178", hover === o.key && "is-hover", o.key.startsWith("new") && options.length > 1 && "h5m-picker-divider")}>
                  <div className="h5mj-rowSubContainer-181">
                    <div className="h5mj-checkIconPlacehodler-182">{value === o.label && <I.Check />}</div>
                    {o.icon && <div className="h5mj-iconContainer-177">{o.icon}</div>}
                    {o.label}
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Section({ icon, title, plus = true, children }: { icon: React.ReactNode; title: string; plus?: boolean; children: React.ReactNode }) {
  return (
    <div className="f0JaOG_section">
      <div className="f0JaOG_section-header">
        <button className="f0JaOG_section-header-toggle">
          <I.ChevronRight />
        </button>
        <div className="f0JaOG_section-header-title Fn2NZa_fontDetail">
          {icon}
          {title}
        </div>
        <div className="pushdown" />
        {plus && (
          <div className="_0xt7Xa_portal-container">
            <button className="lpFpfW_button lpFpfW_link lpFpfW_tiny lpFpfW_square">
              <I.Plus />
            </button>
          </div>
        )}
      </div>
      <div className="f0JaOG_section-content">{children}</div>
    </div>
  );
}

function TreeItem({
  name,
  expanded,
  active,
  selecting,
  title,
  children,
}: {
  name: string;
  expanded?: boolean;
  active?: boolean;
  /** A lasso selection exists: rows offer "Add selected cells to new observation". */
  selecting?: boolean;
  title?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="lpG4HW_h5-tree-item Hm7vBW_show-on-hover-container">
      <div className="lpG4HW_header">
        <div className="lpG4HW_header-left Fn2NZa_fontBodySm">
          <button className={cx("lpG4HW_h5-tree-item-toggle", !expanded && "lpG4HW_collapsed")}>
            <I.ChevronRight />
          </button>
          <div className="lpG4HW_header-title lpG4HW_clickable" title={title}>
            {name}
          </div>
        </div>
        <div className="lpG4HW_header-actions">
          <div className="Hm7vBW_show-on-hover">
            <div className="_0xt7Xa_portal-container">
              <button className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square">
                <I.Ellipsis />
              </button>
            </div>
          </div>
          <div className="h5mj-container-88 h5mj-center-90">
            <button
              className={cx(
                "lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square Hm7vBW_color-by-button",
                active && "Hm7vBW_active",
              )}
            >
              {active ? <I.PaintBucketDuoTone /> : <I.PaintBucket />}
            </button>
          </div>
          {selecting && (
            <div className="h5mj-container-88 h5mj-center-90">
              <div className="_0xt7Xa_portal-container">
                <button className="lpFpfW_button lpFpfW_link lpFpfW_tiny lpFpfW_square">
                  <I.AddCells />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {expanded && <div className="lpG4HW_body">{children}</div>}
    </div>
  );
}

function CategoricalItem({
  value,
  count,
  from,
  color,
  selecting,
}: {
  value: string;
  count: number;
  from?: number;
  /** Shown while the observation is the color-by key. */
  color?: string;
  selecting?: boolean;
}) {
  return (
    <div className="TlDZza_container Fn2NZa_fontDetail">
      <div className="TlDZza_categorical-item-left">
        <div className="TlDZza_eye-button-container TlDZza_hover-show-button-container">
          <button className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square TlDZza_tiny-button-square">
            <I.Eye />
          </button>
        </div>
        <div className="TlDZza_categorical-item-value">
          {value}
        </div>
        <div className="TlDZza_hover-show-button-container">
          <button className="lpFpfW_button lpFpfW_link lpFpfW_tiny TlDZza_tiny-button-padding">Only</button>
        </div>
      </div>
      <div className="TlDZza_categorical-item-right">
        <div className="TlDZza_hover-show-button-container">
          <div className="_0xt7Xa_portal-container">
            <button className="lpFpfW_button lpFpfW_link lpFpfW_text lpFpfW_tiny lpFpfW_square TlDZza_tiny-button-square">
              <I.Ellipsis />
            </button>
          </div>
        </div>
        <div className="TlDZza_categorical-item-count">
          <RollingRaw value={count} from={from} />
        </div>
        {color && <div className="TlDZza_color-dot" style={{ backgroundColor: color }} />}
        {selecting && (
          <div className="h5mj-container-88 h5mj-center-90">
            <button className="lpFpfW_button lpFpfW_link lpFpfW_tiny lpFpfW_square TlDZza_tiny-button-square">
              <I.AddCells />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Rolling({ value, from }: { value: number; from?: number }) {
  const [target, setTarget] = React.useState(from ?? value);
  React.useEffect(() => setTarget(value), [value]);
  return <>{fmt(useRollingNumber(target, 700))}</>;
}

function RollingRaw({ value, from }: { value: number; from?: number }) {
  const [target, setTarget] = React.useState(from ?? value);
  React.useEffect(() => setTarget(value), [value]);
  return <>{fmt(useRollingNumber(target, 900))}</>;
}
