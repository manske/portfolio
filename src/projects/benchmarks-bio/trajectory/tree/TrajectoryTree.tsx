"use client";

// Ported verbatim from benchmarks-front/src/trajectory-tree (the site's own library).
import * as React from "react";
import type { Stage, Trajectory, TrajectoryTreeData } from "./types";
import {
  cv,
  themeVarStyle,
  defaultTheme,
  type TrajectoryTreeTheme,
} from "./theme";
import {
  computeScene,
  DEFAULT_LAYOUT,
  type LayoutConfig,
  type Scene,
} from "./layout";
import { resolveHover, type HoverTarget } from "./hittest";

/** Tunables for layout + what to draw. Everything has a sensible default. */
export interface TrajectoryTreeOptions {
  paddingX?: number;
  paddingRight?: number;
  spineY?: number;
  laneSpread?: number;
  failZoneOffset?: number;
  deltaRowHeight?: number;
  deltaXStep?: number;
  successXStep?: number;
  colorBy?: "group" | "tone" | "none";
  groupColors?: Record<string, string>;
  showGoal?: boolean;
  showAxisLabels?: boolean;
  showDeltaCaptions?: boolean;
  /** Render `Stage.comment` as a small line under each failure delta. */
  showStageComments?: boolean;
  /** Truncate delta captions to this many chars (default 30). */
  captionMaxChars?: number;
  dimOpacity?: number;
  midDimOpacity?: number;
  baseStrandOpacity?: number;
  strandWidth?: number;
  focusStrandWidth?: number;
  /** Customise the goal sublabel, e.g. `(r,t) => \`${r} / ${t} reached\``. */
  goalReachedLabel?: (reached: number, total: number) => string;
  /** Short label for the drop zone below the spine (shown when any run diverges). */
  failZoneLabel?: string;
  /** Optional SVG adornment rendered beside each endpoint. */
  endpointAdornment?: (args: {
    trajectory: Trajectory;
    x: number;
    y: number;
    active: boolean;
    reachedGoal: boolean;
    color: string;
  }) => React.ReactNode;
}

export interface TrajectoryTreeProps {
  data: TrajectoryTreeData;
  /** viewBox width (default 1280). The SVG scales to its container. */
  width?: number;
  /** viewBox height; omit to auto-size from the deepest delta. */
  height?: number;
  /** Per-token color/font overrides (sets --tt-* inline). Usually you instead
   *  map --tt-* to your Tailwind tokens in CSS — see trajectory-tree.css. */
  theme?: Partial<TrajectoryTreeTheme>;
  /** Marks the chart as dark (adds data-tt-dark) so your CSS can flip --tt-*.
   *  Mirrors your isDarkMode boolean; works without a global `.dark` class. */
  isDark?: boolean;
  options?: TrajectoryTreeOptions;
  /** Pin a focused trajectory (controlled). Combine with {@link onFocusTrajectory}. */
  focusedTrajectoryId?: string | null;
  /** Pin a selected stage (controlled). */
  selectedStageId?: string | null;
  defaultFocusedTrajectoryId?: string | null;
  defaultSelectedStageId?: string | null;
  /** Fires when the effective focused trajectory changes (hover or pin). */
  onFocusTrajectory?: (t: Trajectory | null) => void;
  /** Fires when the effective selected stage changes (hover or pin). */
  onSelectStage?: (s: Stage | null) => void;
  /** Fires only on click / keyboard-activate of a trajectory (a pin toggle),
   *  not on hover. Emits null when the pin is cleared. */
  onPinTrajectory?: (t: Trajectory | null) => void;
  /** Fires only on click / keyboard-activate of a stage (a pin toggle),
   *  not on hover. Emits null when the pin is cleared. */
  onPinStage?: (s: Stage | null) => void;
  /** Entrance draw-in animation (default true; respects prefers-reduced-motion). */
  animate?: boolean;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
}

function diamond(cx: number, cy: number, r: number): string {
  return `M ${cx} ${cy - r} L ${cx + r} ${cy} L ${cx} ${cy + r} L ${cx - r} ${cy} Z`;
}

// SSR-safe: useLayoutEffect on the client, useEffect on the server (no React warning).
const useIsoLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

export function TrajectoryTree(props: TrajectoryTreeProps): React.ReactElement {
  const {
    data,
    width = 1280,
    height,
    theme: themeProp,
    isDark = false,
    options = {},
    focusedTrajectoryId,
    selectedStageId,
    defaultFocusedTrajectoryId = null,
    defaultSelectedStageId = null,
    onFocusTrajectory,
    onSelectStage,
    onPinTrajectory,
    onPinStage,
    animate = true,
    className,
    style,
    ariaLabel = "Diverging-timeline tree of trajectories across an ideal pipeline",
  } = props;

  // Colors are CSS vars so they inherit the host's Tailwind tokens; an optional
  // `theme` prop sets per-token overrides inline.
  const palette = themeProp?.palette ?? defaultTheme.palette;
  const themeOverrides = React.useMemo(
    () => themeVarStyle(themeProp),
    [themeProp],
  );
  const C = {
    ground: cv("ground"),
    surface: cv("surface"),
    text: cv("text"),
    muted: cv("muted"),
    faint: cv("faint"),
    line: cv("line"),
    spine: cv("spine"),
    goal: cv("goal"),
    fail: cv("fail"),
    partial: cv("partial"),
  };
  const FM = cv("fontMono");
  const FS = cv("fontSans");
  const uid = React.useId().replace(/:/g, "");
  const cls = `tt-${uid}`;

  const opt = {
    showGoal: options.showGoal ?? true,
    showDeltaCaptions: options.showDeltaCaptions ?? true,
    dimOpacity: options.dimOpacity ?? 0.1,
    midDimOpacity: options.midDimOpacity ?? 0.32,
    baseStrandOpacity: options.baseStrandOpacity ?? 0.82,
    strandWidth: options.strandWidth ?? 2,
    focusStrandWidth: options.focusStrandWidth ?? 3.4,
    goalReachedLabel:
      options.goalReachedLabel ??
      ((r: number, t: number) => `${r} / ${t} reached`),
    failZoneLabel: options.failZoneLabel,
    endpointAdornment: options.endpointAdornment,
  };

  const layout: LayoutConfig = React.useMemo(() => {
    const cfg: LayoutConfig = {
      ...DEFAULT_LAYOUT,
      palette,
      width,
      height,
      colorBy: options.colorBy ?? DEFAULT_LAYOUT.colorBy,
      groupColors: options.groupColors,
      showAxisLabels: options.showAxisLabels ?? true,
      showStageComments: options.showStageComments ?? true,
    };
    if (options.captionMaxChars != null)
      cfg.captionMaxChars = options.captionMaxChars;
    if (options.paddingX != null) cfg.paddingX = options.paddingX;
    if (options.paddingRight != null) cfg.paddingRight = options.paddingRight;
    if (options.spineY != null) cfg.spineY = options.spineY;
    if (options.laneSpread != null) cfg.laneSpread = options.laneSpread;
    if (options.failZoneOffset != null)
      cfg.failZoneOffset = options.failZoneOffset;
    if (options.deltaRowHeight != null)
      cfg.deltaRowHeight = options.deltaRowHeight;
    if (options.deltaXStep != null) cfg.deltaXStep = options.deltaXStep;
    if (options.successXStep != null) cfg.successXStep = options.successXStep;
    return cfg;
  }, [palette, width, height, options]);

  const scene: Scene = React.useMemo(
    () => computeScene(data, layout),
    [data, layout],
  );

  const trajById = React.useMemo(() => {
    const m = new Map<string, Trajectory>();
    for (const t of data.trajectories) m.set(t.id, t);
    return m;
  }, [data]);
  const stageById = React.useMemo(() => {
    const m = new Map<string, Stage>();
    for (const s of data.stages) m.set(s.id, s);
    return m;
  }, [data]);

  // ---- interaction state ----
  const [pinnedTraj, setPinnedTraj] = React.useState<string | null>(
    defaultFocusedTrajectoryId,
  );
  const [pinnedStage, setPinnedStage] = React.useState<string | null>(
    defaultSelectedStageId,
  );
  const [hoverTraj, setHoverTraj] = React.useState<string | null>(null);
  const [hoverStage, setHoverStage] = React.useState<string | null>(null);

  // controlled-prop sync (programmatic / deep-link control)
  React.useEffect(() => {
    if (focusedTrajectoryId !== undefined) {
      setPinnedTraj(focusedTrajectoryId);
    }
  }, [focusedTrajectoryId]);
  React.useEffect(() => {
    if (selectedStageId !== undefined) {
      setPinnedStage(selectedStageId);
    }
  }, [selectedStageId]);

  const activeTraj = hoverTraj ?? pinnedTraj ?? null;
  const activeStage = hoverStage ?? pinnedStage ?? null;

  // emit effective-change callbacks (drives consumer panels)
  const prev = React.useRef<{ t: string | null; s: string | null }>({
    t: null,
    s: null,
  });
  React.useEffect(() => {
    if (activeTraj !== prev.current.t) {
      prev.current.t = activeTraj;
      onFocusTrajectory?.(
        activeTraj ? (trajById.get(activeTraj) ?? null) : null,
      );
    }
    if (activeStage !== prev.current.s) {
      prev.current.s = activeStage;
      onSelectStage?.(
        activeStage ? (stageById.get(activeStage) ?? null) : null,
      );
    }
  }, [
    activeTraj,
    activeStage,
    onFocusTrajectory,
    onSelectStage,
    trajById,
    stageById,
  ]);

  // ---- entrance animation (WAAPI; accurate path lengths) ----
  const rootRef = React.useRef<SVGSVGElement | null>(null);
  const didAnimate = React.useRef(false);
  useIsoLayoutEffect(() => {
    if (!animate || didAnimate.current) return;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const root = rootRef.current;
    if (!root) return;
    didAnimate.current = true;
    const paths = root.querySelectorAll<SVGPathElement>("path[data-strand]");
    paths.forEach((p) => {
      const delay = Number(p.getAttribute("data-delay") || 0);
      const len = p.getTotalLength();
      p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], {
        duration: 1100,
        delay,
        easing: "cubic-bezier(.55,.1,.3,1)",
        fill: "backwards",
      });
      p.style.strokeDasharray = String(len);
      p.style.strokeDashoffset = "0";
    });
    root.querySelectorAll<SVGGElement>("[data-endpoint]").forEach((g) => {
      const delay = Number(g.getAttribute("data-delay") || 0) + 950;
      g.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 360,
        delay,
        fill: "backwards",
      });
    });
  }, [animate, scene]);

  // ---- handlers ----
  const toggleTraj = (id: string) => {
    const next = pinnedTraj === id ? null : id;
    setPinnedTraj(next);
    onPinTrajectory?.(next ? (trajById.get(next) ?? null) : null);
  };
  const toggleStage = (id: string) => {
    const next = pinnedStage === id ? null : id;
    setPinnedStage(next);
    onPinStage?.(next ? (stageById.get(next) ?? null) : null);
  };
  const clearPins = () => {
    setPinnedTraj(null);
    setPinnedStage(null);
    onPinTrajectory?.(null);
    onPinStage?.(null);
  };

  // single-overlay pointer resolution (nearest target + hysteresis → no flicker)
  const hoverRef = React.useRef<HoverTarget>(null);
  const setHover = React.useCallback((next: HoverTarget) => {
    hoverRef.current = next;
    setHoverTraj(next && next.type === "strand" ? next.id : null);
    setHoverStage(next && next.type === "stage" ? next.id : null);
  }, []);
  const handleMove: React.PointerEventHandler<SVGRectElement> = (e) => {
    const svg = rootRef.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * scene.width;
    const sy = ((e.clientY - r.top) / r.height) * scene.height;
    const next = resolveHover(sx, sy, hoverRef.current, scene);
    const cur = hoverRef.current;
    if (next?.type === cur?.type && next?.id === cur?.id) return;
    setHover(next);
  };
  const handleLeave = () => setHover(null);
  const handleClick = () => {
    const h = hoverRef.current;
    if (!h) return clearPins();
    if (h.type === "strand") toggleTraj(h.id);
    else toggleStage(h.id);
  };

  const strandOpacity = (
    sid: string,
    divergeStageId: string | null,
  ): number => {
    if (activeTraj && sid !== activeTraj) return opt.dimOpacity;
    if (activeStage && divergeStageId !== activeStage) return opt.midDimOpacity;
    if (activeTraj || activeStage) return 1;
    return opt.baseStrandOpacity;
  };
  const strandStroke = (sid: string, divergeStageId: string | null): number => {
    if (activeTraj && sid === activeTraj) return opt.focusStrandWidth;
    if (activeStage && divergeStageId === activeStage)
      return opt.focusStrandWidth * 0.88;
    return opt.strandWidth;
  };

  const activeStrand = activeTraj
    ? scene.strands.find((s) => s.id === activeTraj)
    : null;
  const showFocusLabel = activeStrand && !activeStrand.reachedGoal;
  const showFailZoneLabel =
    !!opt.failZoneLabel && scene.strands.some((s) => !s.reachedGoal);
  // which sub-gates actually caught a run (so we can colour them as the decisive one)
  const caughtSubs = React.useMemo(
    () =>
      new Set(
        scene.strands.map((s) => s.divergeSubId).filter(Boolean) as string[],
      ),
    [scene],
  );

  const glow = `glow-${uid}`;
  const softglow = `softglow-${uid}`;
  const grad = `grad-${uid}`;
  return (
    <svg
      ref={rootRef}
      className={`${cls}${className ? " " + className : ""}`}
      data-tt-dark={isDark ? "" : undefined}
      viewBox={`0 0 ${scene.width} ${scene.height}`}
      role="img"
      aria-label={ariaLabel}
      style={{
        display: "block",
        width: "100%",
        height: "auto",
        ...themeOverrides,
        ...style,
      }}
    >
      <style>{`
        .${cls} .tt-strand{transition:opacity .25s,stroke-width .2s}
        .${cls} .tt-int{cursor:pointer}
        .${cls} .tt-int:focus-visible{outline:2px solid ${C.spine};outline-offset:2px}
        .${cls} text{user-select:none}
      `}</style>
      <defs>
        <filter id={glow} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={softglow} x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id={grad} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: C.spine, stopOpacity: 0.95 }} />
          <stop
            offset="0.78"
            style={{ stopColor: C.spine, stopOpacity: 0.85 }}
          />
          <stop offset="0.86" style={{ stopColor: C.goal, stopOpacity: 0.5 }} />
          <stop offset="1" style={{ stopColor: C.goal, stopOpacity: 0.18 }} />
        </linearGradient>
      </defs>

      {/* zones under key stages */}
      <g>
        {scene.zones.map((z, i) => (
          <rect
            key={i}
            x={z.x}
            y={z.y}
            width={z.w}
            height={z.h}
            rx={8}
            style={{ fill: C.fail }}
            fillOpacity={0.04}
          />
        ))}
      </g>

      {/* spine */}
      <g>
        <line
          x1={scene.xStart}
          y1={scene.spineY}
          x2={scene.xGoal}
          y2={scene.spineY}
          stroke={`url(#${grad})`}
          strokeWidth={3}
          strokeLinecap="round"
          filter={`url(#${softglow})`}
          opacity={0.9}
        />
        <line
          x1={scene.xStart}
          y1={scene.spineY}
          x2={scene.xGoal}
          y2={scene.spineY}
          stroke={`url(#${grad})`}
          strokeWidth={1.4}
          strokeLinecap="round"
        />
        {opt.showGoal && (
          <line
            x1={scene.dashFromX}
            y1={scene.spineY}
            x2={scene.xGoal}
            y2={scene.spineY}
            style={{ stroke: C.goal }}
            strokeWidth={1.2}
            strokeDasharray="2 6"
            opacity={0.5}
          />
        )}
      </g>

      {showFailZoneLabel && (
        <text
          x={16}
          y={20}
          textAnchor="start"
          fontSize={13}
          fontWeight={600}
          letterSpacing=".03em"
          style={{ fontFamily: FM, fill: C.text }}
        >
          {opt.failZoneLabel}
        </text>
      )}

      {/* stages */}
      <g>
        {scene.stages.map((s) => {
          const key = s.emphasis === "key";
          const accent = key ? C.goal : C.spine;
          const dim = activeStage != null && activeStage !== s.id;
          const subs = s.stage.subStages ?? [];
          const hasSub = subs.length > 1;
          const subOff = 26; // secondary gate sits this far above the spine
          const codeY = hasSub ? s.y - subOff - 14 : s.y - 30;
          const aCaught = hasSub && caughtSubs.has(subs[0].id);
          const bCaught = hasSub && caughtSubs.has(subs[1].id);
          const primaryStroke = aCaught ? C.fail : accent;
          return (
            <g
              key={s.id}
              className="tt-int"
              tabIndex={0}
              role="button"
              aria-label={`Stage ${s.index}: ${s.stage.title ?? s.stage.label}`}
              opacity={dim ? 0.32 : 1}
              style={{ transition: "opacity .25s", pointerEvents: "none" }}
              onFocus={() => setHover({ type: "stage", id: s.id })}
              onBlur={() => setHover(null)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggleStage(s.id);
                }
              }}
            >
              <line
                x1={s.x}
                y1={hasSub ? s.y - subOff : s.y - 20}
                x2={s.x}
                y2={s.y + 20}
                style={{ stroke: accent }}
                strokeWidth={key ? 2.4 : 1.6}
                strokeLinecap="round"
                opacity={key ? 0.9 : 0.6}
              />
              {/* primary gate / sub-gate "a" (on the spine) */}
              <circle
                cx={s.x}
                cy={s.y}
                r={key ? 7.5 : 5.5}
                style={{
                  fill: aCaught ? C.fail : C.surface,
                  stroke: primaryStroke,
                }}
                strokeWidth={2}
              />
              {key && !hasSub && (
                <circle
                  cx={s.x}
                  cy={s.y}
                  r={13}
                  fill="none"
                  style={{ stroke: C.goal }}
                  strokeWidth={1}
                  opacity={0.35}
                />
              )}
              {/* secondary (stacked) sub-gate "b" — the decisive one is drawn in the fail colour */}
              {hasSub && (
                <circle
                  cx={s.x}
                  cy={s.y - subOff}
                  r={6.5}
                  style={{
                    fill: bCaught ? C.fail : C.surface,
                    stroke: bCaught ? C.fail : C.goal,
                  }}
                  strokeWidth={2}
                />
              )}
              <text
                x={s.x}
                y={codeY}
                textAnchor="middle"
                fontSize={11.5}
                fontWeight={600}
                letterSpacing=".06em"
                style={{ fontFamily: FM, fill: accent }}
              >{s.stage.label}</text>
              {layout.showAxisLabels && !hasSub && (
                <text
                  x={s.x}
                  y={scene.axisY}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={600}
                  style={{ fontFamily: FS, fill: key ? C.text : C.muted }}
                >
                  {s.stage.label}
                </text>
              )}
              {layout.showAxisLabels && hasSub && (
                <>
                  <text
                    x={s.x}
                    y={scene.axisY - 7}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontWeight={600}
                    style={{ fontFamily: FS, fill: C.muted }}
                  >{`a · ${subs[0].label}`}</text>
                  <text
                    x={s.x}
                    y={scene.axisY + 6}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontWeight={600}
                    style={{ fontFamily: FS, fill: C.goal }}
                  >{`b · ${subs[1].label}`}</text>
                </>
              )}
            </g>
          );
        })}
      </g>

      {/* strands (pointer handled by the overlay below) */}
      <g>
        {scene.strands.map((s) => (
          <path
            key={s.id}
            data-strand
            data-delay={s.delay}
            d={s.d}
            fill="none"
            className="tt-strand"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={strandStroke(s.id, s.divergeStageId)}
            opacity={strandOpacity(s.id, s.divergeStageId)}
            pointerEvents="none"
            style={{ stroke: s.color }}
          />
        ))}
        {/* the active strand, re-drawn on top so it's never occluded */}
        {activeStrand && (
          <path
            d={activeStrand.d}
            fill="none"
            className="tt-strand"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={opt.focusStrandWidth}
            pointerEvents="none"
            style={{ stroke: activeStrand.color }}
          />
        )}
      </g>

      {/* nodes: start, goal, crash endpoints */}
      <g>
        {/* start */}
        <circle
          cx={scene.start.x}
          cy={scene.start.y}
          r={7}
          style={{ fill: C.spine }}
          filter={`url(#${glow})`}
        />
        <circle
          cx={scene.start.x}
          cy={scene.start.y}
          r={13}
          fill="none"
          style={{ stroke: C.spine }}
          strokeWidth={1}
          opacity={0.4}
        />
        <text
          x={scene.start.x}
          y={scene.start.y - 26}
          textAnchor="middle"
          fontSize={11}
          letterSpacing=".12em"
          style={{ fontFamily: FM, fill: C.spine }}
        >
          {scene.start.label}
        </text>
        {scene.start.sublabel && (
          <text
            x={scene.start.x}
            y={scene.start.y + 32}
            textAnchor="middle"
            fontSize={10.5}
            style={{ fontFamily: FM, fill: C.muted }}
          >
            {scene.start.sublabel}
          </text>
        )}

        {/* goal */}
        {opt.showGoal && (
          <g>
            <circle
              cx={scene.goal.x}
              cy={scene.goal.y}
              r={22}
              fill="none"
              style={{ stroke: C.goal }}
              strokeWidth={1}
              strokeDasharray="3 5"
              opacity={scene.goal.allReached ? 0.8 : 0.55}
            />
            <path
              d={diamond(scene.goal.x, scene.goal.y, 11)}
              style={{ fill: C.goal }}
              filter={`url(#${glow})`}
              opacity={0.95}
            />
            <text
              x={scene.goal.x}
              y={scene.goal.y - 34}
              textAnchor="middle"
              fontSize={11}
              fontWeight={600}
              style={{
                fontFamily: FM,
                fill: scene.goal.allReached ? C.spine : C.fail,
              }}
            >
              {opt.goalReachedLabel(scene.goal.reached, scene.goal.total)}
            </text>
            <text
              x={scene.goal.x}
              y={scene.goal.y - 18}
              textAnchor="middle"
              fontSize={11}
              letterSpacing=".14em"
              style={{ fontFamily: FM, fill: C.goal }}
            >
              {scene.goal.label}
            </text>
            {scene.goal.sublabel && (
              <text
                x={scene.goal.x}
                y={scene.goal.y + 40}
                textAnchor="middle"
                fontSize={10.5}
                style={{ fontFamily: FM, fill: C.muted }}
              >
                {scene.goal.sublabel}
              </text>
            )}
          </g>
        )}

        {/* crash endpoints (pointer via overlay; keyboard-focusable for a11y) */}
        {scene.strands.map((s) => {
          const op = strandOpacity(s.id, s.divergeStageId);
          const active = activeTraj === s.id;
          const grow = Math.min((s.weight - 1) * 1.3, 7); // bigger dot for grouped runs
          const common = {
            "data-endpoint": true,
            "data-delay": s.delay,
            className: "tt-int",
            tabIndex: 0,
            role: "button",
            opacity: op,
            style: {
              transition: "opacity .25s",
              pointerEvents: "none" as const,
            },
            onFocus: () => setHover({ type: "strand", id: s.id }),
            onBlur: () => setHover(null),
            onKeyDown: (e: React.KeyboardEvent) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggleTraj(s.id);
              }
            },
          };
          const countLabel = s.weight > 1 && (
            <text
              x={s.endpoint[0] + (active ? 7 : 6) + grow + 4}
              y={s.endpoint[1] + 3.2}
              textAnchor="start"
              fontSize={9.5}
              style={{ fontFamily: FM, fill: C.faint }}
            >{`×${s.weight}`}</text>
          );
          if (s.reachedGoal) {
            const adornment = opt.endpointAdornment?.({
              trajectory: s.trajectory,
              x: s.endpoint[0],
              y: s.endpoint[1],
              active,
              reachedGoal: true,
              color: s.color,
            });
            return (
              <g
                key={`e-${s.id}`}
                {...common}
                aria-label={`${s.trajectory.label} — reached goal${s.weight > 1 ? `, ${s.weight} runs` : ""}`}
              >
                <circle
                  cx={s.endpoint[0]}
                  cy={s.endpoint[1]}
                  r={(active ? 6 : 5) + grow}
                  style={{ fill: s.color }}
                />
                {adornment}
                {countLabel}
              </g>
            );
          }
          const adornment = opt.endpointAdornment?.({
            trajectory: s.trajectory,
            x: s.endpoint[0],
            y: s.endpoint[1],
            active,
            reachedGoal: false,
            color: s.color,
          });
          return (
            <g
              key={`e-${s.id}`}
              {...common}
              aria-label={`${s.trajectory.label} — diverged${s.weight > 1 ? `, ${s.weight} runs` : ""}`}
            >
              <circle
                cx={s.endpoint[0]}
                cy={s.endpoint[1]}
                r={(active ? 7 : 6) + grow}
                style={{ fill: C.surface, stroke: s.color }}
                strokeWidth={active ? 2 : 1.5}
              />
              <circle
                cx={s.endpoint[0]}
                cy={s.endpoint[1]}
                r={2.6 + grow * 0.4}
                style={{ fill: s.color }}
              />
              {adornment}
              {countLabel}
            </g>
          );
        })}
      </g>

      {/* deltas: captions + stage comments */}
      {opt.showDeltaCaptions && (
        <g>
          {scene.deltas.map((d) => {
            const dim = activeStage != null && activeStage !== d.stageId;
            return (
              <g
                key={d.stageId}
                opacity={dim ? 0.3 : 1}
                style={{ transition: "opacity .25s" }}
              >
                <text
                  x={d.x}
                  y={d.y}
                  textAnchor="middle"
                  fontSize={10.5}
                  fontWeight={600}
                  letterSpacing=".02em"
                  style={{ fontFamily: FM, fill: C.fail }}
                >
                  {d.caption}
                </text>
                {d.comment && (
                  <text
                    x={d.x}
                    y={d.y + 15}
                    textAnchor="middle"
                    fontSize={10}
                    style={{ fontFamily: FS, fill: C.faint }}
                  >
                    {d.comment}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      )}

      {/* focus label */}
      {showFocusLabel && activeStrand && (
        <text
          x={
            activeStrand.endpoint[0] > scene.width * 0.6
              ? activeStrand.endpoint[0] - 12
              : activeStrand.endpoint[0] + 12
          }
          y={activeStrand.endpoint[1] + 3.6}
          textAnchor={
            activeStrand.endpoint[0] > scene.width * 0.6 ? "end" : "start"
          }
          fontSize={11.5}
          paintOrder="stroke"
          strokeWidth={3.5}
          strokeLinejoin="round"
          pointerEvents="none"
          style={{ fontFamily: FM, fill: C.text, stroke: C.ground }}
        >
          {activeStrand.trajectory.label}
          {activeStrand.weight > 1 ? `  ×${activeStrand.weight}` : ""}
        </text>
      )}

      {/* transparent pointer overlay — single source of mouse hit-testing */}
      <rect
        x={0}
        y={0}
        width={scene.width}
        height={scene.height}
        fill="transparent"
        pointerEvents="all"
        style={{ cursor: hoverTraj || hoverStage ? "pointer" : "default" }}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        onClick={handleClick}
      />
    </svg>
  );
}
