/**
 * Pure layout engine. Turns the domain-agnostic {@link TrajectoryTreeData} into a
 * fully-resolved {@link Scene} of absolute coordinates + colours. No React, no DOM —
 * so it is trivially testable and could back a Canvas/SSR renderer too.
 */
import type {
  Stage,
  Trajectory,
  TrajectoryStep,
  TrajectoryTreeData,
} from "./types";
import {
  successBranchPath,
  smoothPath,
  polylineLength,
  type Point,
} from "./path";

export interface LayoutConfig {
  width: number;
  /** Explicit height; if omitted it is derived from the deepest delta + axis row. */
  height?: number;
  paddingX: number;
  paddingRight?: number;
  spineY: number;
  laneSpread: number;
  /** px below the spine where the failure deltas begin. */
  failZoneOffset: number;
  deltaRowHeight: number;
  deltaXStep: number;
  successXStep?: number;
  colorBy: "group" | "tone" | "none";
  palette: string[];
  groupColors?: Record<string, string>;
  showAxisLabels: boolean;
  showStageComments: boolean;
  /** Truncate the dominant-branch delta caption to this many chars (the full label stays in your panels). */
  captionMaxChars: number;
}

export const DEFAULT_LAYOUT: LayoutConfig = {
  width: 1280,
  paddingX: 92,
  spineY: 150,
  laneSpread: 30,
  failZoneOffset: 86,
  deltaRowHeight: 30,
  deltaXStep: 9,
  successXStep: undefined,
  colorBy: "group",
  palette: [],
  showAxisLabels: true,
  showStageComments: true,
  captionMaxChars: 30,
};

export interface SceneStrand {
  id: string;
  trajectory: Trajectory;
  d: string;
  color: string;
  reachedGoal: boolean;
  divergeStageId: string | null;
  /** Which sub-stage caught it, if the diverge stage has sub-chokepoints. */
  divergeSubId: string | null;
  /** 1-based ordinal of the stage it diverged at (or stages.length+1 if it reached goal). */
  reachedDepth: number;
  endpoint: Point;
  laneY: number;
  /**
   * Pointer hit-test points — ONLY the divergent tail + endpoint, never the
   * bundled spine. Lets the renderer pick the nearest strand without the
   * z-order flicker of overlapping hit-areas on the shared spine.
   */
  hot: Point[];
  /** Approx path length, for the entrance animation. */
  length: number;
  /** Stagger delay (ms) for the entrance animation. */
  delay: number;
  /** Branch it took at divergence (resolved label), if any. */
  branchLabel?: string;
  branchKind?: "soft" | "hard";
  /** Runs this strand represents (grouped/deduplicated); default 1. */
  weight: number;
}

export interface SceneStage {
  id: string;
  stage: Stage;
  index: number; // 1-based
  x: number;
  y: number;
  emphasis: "normal" | "key";
  crashCount: number;
}

export interface SceneDelta {
  stageId: string;
  x: number;
  y: number;
  count: number;
  caption: string;
  comment?: string;
}

export interface SceneZone {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Scene {
  width: number;
  height: number;
  spineY: number;
  failZoneTop: number;
  xStart: number;
  xGoal: number;
  dashFromX: number;
  axisY: number;
  start: { x: number; y: number; label: string; sublabel?: string };
  goal: {
    x: number;
    y: number;
    label: string;
    sublabel?: string;
    reached: number;
    total: number;
    allReached: boolean;
  };
  stages: SceneStage[];
  strands: SceneStrand[];
  deltas: SceneDelta[];
  zones: SceneZone[];
}

function resolveColor(
  t: Trajectory,
  cfg: LayoutConfig,
  groupIndex: Map<string, number>,
): string {
  if (t.tone) return t.tone;
  if (cfg.colorBy === "none") return cfg.palette[0] ?? "#9aa3bd";
  if (t.group && cfg.groupColors && cfg.groupColors[t.group])
    return cfg.groupColors[t.group];
  if (t.group && cfg.palette.length) {
    const gi = groupIndex.get(t.group) ?? 0;
    return cfg.palette[gi % cfg.palette.length];
  }
  return cfg.palette.length ? cfg.palette[0] : "#9aa3bd";
}

/** Interpolate extra points along a polyline so nearest-point tests are smooth. */
function densify(points: Point[], per = 5): Point[] {
  if (points.length < 2) return points.slice();
  const out: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      out.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

function mode(labels: string[]): string | undefined {
  if (!labels.length) return undefined;
  const counts = new Map<string, number>();
  for (const l of labels) counts.set(l, (counts.get(l) ?? 0) + 1);
  let best = labels[0];
  let bestN = 0;
  for (const [l, n] of counts) if (n > bestN) ((best = l), (bestN = n));
  return best;
}

export function computeScene(
  data: TrajectoryTreeData,
  cfg: LayoutConfig,
): Scene {
  const stages = data.stages;
  const n = stages.length;
  const stageIndex = new Map<string, number>(); // id -> 1-based ordinal
  stages.forEach((s, i) => stageIndex.set(s.id, i + 1));

  const xStart = cfg.paddingX;

  // group colour indices by first appearance
  const groupIndex = new Map<string, number>();
  for (const t of data.trajectories) {
    if (t.group && !groupIndex.has(t.group))
      groupIndex.set(t.group, groupIndex.size);
  }

  // resolve each trajectory's divergence (a stage may have stacked sub-stages)
  interface Resolved {
    t: Trajectory;
    steps: Map<string, TrajectoryStep>;
    divergeOrdinal: number | null; // 1-based
    divergeSubId: string | null; // which sub-stage caught it, if any
    reachedGoal: boolean;
    reachedDepth: number;
  }
  // a stage fails for a trajectory if its own step fails, or (with sub-stages,
  // subRule "all") any sub fails / (subRule "any") all subs fail.
  const stageFail = (
    stage: Stage,
    steps: Map<string, TrajectoryStep>,
  ): { fail: boolean; subId: string | null } => {
    if (stage.subStages && stage.subStages.length) {
      const subs = stage.subStages;
      if ((stage.subRule ?? "all") === "any") {
        const anyPass = subs.some(
          (s) => steps.get(s.id)?.status !== "fail" && steps.has(s.id),
        );
        if (anyPass) return { fail: false, subId: null };
        const firstWithStep = subs.find((s) => steps.has(s.id));
        return {
          fail: subs.some((s) => steps.has(s.id)),
          subId: firstWithStep?.id ?? null,
        };
      }
      const bad = subs.find((s) => steps.get(s.id)?.status === "fail");
      return { fail: !!bad, subId: bad ? bad.id : null };
    }
    const st = steps.get(stage.id);
    return { fail: !!st && st.status === "fail", subId: null };
  };
  const resolved: Resolved[] = data.trajectories.map((t) => {
    const steps = new Map<string, TrajectoryStep>();
    for (const st of t.steps) steps.set(st.stageId, st);
    let divergeOrdinal: number | null = null;
    let divergeSubId: string | null = null;
    for (let i = 0; i < n; i++) {
      const { fail, subId } = stageFail(stages[i], steps);
      if (fail) {
        divergeOrdinal = i + 1;
        divergeSubId = subId;
        break;
      }
    }
    const reachedGoal = t.reachedGoal ?? divergeOrdinal === null;
    if (reachedGoal) ((divergeOrdinal = null), (divergeSubId = null));
    const reachedDepth = divergeOrdinal ?? n + 1;
    return {
      t,
      steps,
      divergeOrdinal,
      divergeSubId,
      reachedGoal,
      reachedDepth,
    };
  });

  // lane assignment: deepest-reaching first (then by numeric score desc)
  const scoreNum = (t: Trajectory) =>
    typeof t.score === "number" ? t.score : -Infinity;
  const laneOrder = [...resolved].sort(
    (a, b) => b.reachedDepth - a.reachedDepth || scoreNum(b.t) - scoreNum(a.t),
  );
  const laneY = new Map<string, number>();
  const N = laneOrder.length;
  laneOrder.forEach((r, k) => {
    const yoff = N > 1 ? ((k - (N - 1) / 2) / (N - 1)) * cfg.laneSpread : 0;
    laneY.set(r.t.id, cfg.spineY + yoff);
  });

  // group resolved by divergence stage for stacking + deltas
  const byStage = new Map<number, Resolved[]>();
  for (const r of resolved) {
    if (r.divergeOrdinal == null) continue;
    const arr = byStage.get(r.divergeOrdinal) ?? [];
    arr.push(r);
    byStage.set(r.divergeOrdinal, arr);
  }
  // within a delta, deepest score on top
  const stackIndex = new Map<string, number>();
  for (const [, arr] of byStage) {
    arr.sort((a, b) => scoreNum(b.t) - scoreNum(a.t));
    arr.forEach((r, j) => stackIndex.set(r.t.id, j));
  }
  const passStackIndex = new Map<string, number>();
  const reachedGoal = resolved
    .filter((r) => r.reachedGoal)
    .sort((a, b) => scoreNum(b.t) - scoreNum(a.t));
  reachedGoal.forEach((r, j) => passStackIndex.set(r.t.id, j));
  const passXStep =
    reachedGoal.length > 1
      ? Math.max(
          0,
          Math.min(
            cfg.successXStep ?? cfg.deltaXStep,
            cfg.deltaXStep,
            Math.max(0, (cfg.paddingX - 18) / (reachedGoal.length - 1)),
          ),
        )
      : 0;
  const successAdornmentRight = 32;
  const successEndpointRight =
    reachedGoal.length > 0
      ? 22 + (reachedGoal.length - 1) * passXStep + successAdornmentRight
      : 0;
  const xGoal =
    cfg.width - Math.max(cfg.paddingRight ?? cfg.paddingX, successEndpointRight);
  const colX = (i: number) => xStart + (xGoal - xStart) * (i / (n + 1));
  const goalX = xGoal;

  const failZoneTop = cfg.spineY + cfg.failZoneOffset;
  let maxStack = 0;
  for (const [, arr] of byStage) maxStack = Math.max(maxStack, arr.length - 1);
  if (reachedGoal.length > 0) maxStack = Math.max(maxStack, reachedGoal.length - 1);
  const anyComment = cfg.showStageComments && stages.some((s) => s.comment);
  const deltaBottom =
    failZoneTop + maxStack * cfg.deltaRowHeight + 28 + (anyComment ? 16 : 0);
  const axisGap = cfg.showAxisLabels ? 34 : 14;
  const height = cfg.height ?? Math.max(360, deltaBottom + axisGap);
  const axisY = height - 14;

  // resolve branch label for a diverging trajectory (sub-stage aware)
  const branchFor = (
    r: Resolved,
  ): { label?: string; kind?: "soft" | "hard" } => {
    if (r.divergeOrdinal == null) return {};
    const stage = stages[r.divergeOrdinal - 1];
    const sub = r.divergeSubId
      ? stage.subStages?.find((s) => s.id === r.divergeSubId)
      : undefined;
    const owner = sub ?? stage; // the gate that caught it carries the branches
    const st = r.steps.get(r.divergeSubId ?? stage.id);
    if (!st) return {};
    if (st.branchLabel) {
      const b = owner.branches?.find((x) => x.label === st.branchLabel);
      return { label: st.branchLabel, kind: b?.kind };
    }
    if (st.branchId && owner.branches) {
      const b = owner.branches.find((x) => x.id === st.branchId);
      if (b) return { label: b.label, kind: b.kind };
    }
    return {};
  };

  // strands
  const strands: SceneStrand[] = resolved.map((r) => {
    const color = resolveColor(r.t, cfg, groupIndex);
    const y = laneY.get(r.t.id)!;
    const pts: Point[] = [[xStart, y]];
    const through = r.divergeOrdinal == null ? n : r.divergeOrdinal - 1;
    for (let i = 1; i <= through; i++) pts.push([colX(i), y]);

    let endpoint: Point;
    let pathD: string | null = null;
    let hot: Point[];
    if (r.divergeOrdinal == null) {
      const k = passStackIndex.get(r.t.id) ?? 0;
      const peel: Point = [goalX + 6, y];
      const elbow: Point = [goalX + 16, failZoneTop + Math.min(k, 2) * 6 + 16];
      const ex = goalX + 22 + k * passXStep;
      const ey = failZoneTop + k * cfg.deltaRowHeight;
      endpoint = [ex, ey];
      pts.push(peel);
      pts.push(elbow);
      pts.push(endpoint);
      pathD = successBranchPath([xStart, y], peel, elbow, endpoint);
      hot = densify([
        peel,
        elbow,
        endpoint,
      ]);
    } else {
      const k = stackIndex.get(r.t.id) ?? 0;
      const fx = colX(r.divergeOrdinal);
      const ex = fx + 6 + k * cfg.deltaXStep;
      const ey = failZoneTop + k * cfg.deltaRowHeight;
      endpoint = [ex, ey];
      pts.push([fx - 16, y]);
      pts.push([fx, (y + ey) / 2 - 2]);
      pts.push([ex - 8, ey]);
      pts.push([ex, ey]);
      // hit-test only the off-spine tail (from the dive point down), never the bundle
      hot = densify([
        [fx, (y + ey) / 2 - 2],
        [ex - 8, ey],
        [ex, ey],
      ]);
    }
    const br = branchFor(r);
    return {
      id: r.t.id,
      trajectory: r.t,
      d: pathD ?? smoothPath(pts),
      color,
      reachedGoal: r.reachedGoal,
      divergeStageId:
        r.divergeOrdinal == null ? null : stages[r.divergeOrdinal - 1].id,
      divergeSubId: r.divergeSubId,
      reachedDepth: r.reachedDepth,
      endpoint,
      hot,
      laneY: y,
      length: polylineLength(pts),
      delay:
        r.reachedDepth * 120 +
        (r.reachedGoal
          ? (passStackIndex.get(r.t.id) ?? 0)
          : (stackIndex.get(r.t.id) ?? 0)) *
          60,
      branchLabel: br.label,
      branchKind: br.kind,
      weight: r.t.weight ?? 1,
    };
  });

  // stages
  const sceneStages: SceneStage[] = stages.map((s, i) => ({
    id: s.id,
    stage: s,
    index: i + 1,
    x: colX(i + 1),
    y: cfg.spineY,
    emphasis: s.emphasis ?? "normal",
    crashCount: byStage.get(i + 1)?.length ?? 0,
  }));

  // deltas (captions + comments)
  const deltas: SceneDelta[] = [];
  for (const [ord, arr] of byStage) {
    const stage = stages[ord - 1];
    const labels = arr
      .map((r) => branchFor(r).label)
      .filter((x): x is string => !!x);
    const dominant = mode(labels) ?? stage.title ?? stage.label;
    const count = arr.length;
    const max = cfg.captionMaxChars;
    const short =
      dominant.length > max
        ? dominant.slice(0, max - 1).trimEnd() + "…"
        : dominant;
    deltas.push({
      stageId: stage.id,
      x: colX(ord) + 6 + ((count - 1) * cfg.deltaXStep) / 2,
      y: failZoneTop + (count - 1) * cfg.deltaRowHeight + 26,
      count,
      caption: `${short}  ·  ${count}`,
      comment: cfg.showStageComments ? stage.comment : undefined,
    });
  }

  // zones under key stages
  const zoneW = (xGoal - xStart) / (n + 1);
  const zones: SceneZone[] = sceneStages
    .filter((s) => s.emphasis === "key")
    .map((s) => ({
      x: s.x - zoneW * 0.42,
      y: cfg.spineY + 58,
      w: zoneW * 0.92,
      h: Math.max(0, axisY - 24 - (cfg.spineY + 58)),
    }));

  // count by weight so grouped strands report the underlying run totals
  const total = strands.reduce((a, s) => a + s.weight, 0);
  const reached = strands
    .filter((s) => s.reachedGoal)
    .reduce((a, s) => a + s.weight, 0);

  return {
    width: cfg.width,
    height,
    spineY: cfg.spineY,
    failZoneTop,
    xStart,
    xGoal,
    dashFromX: colX(n),
    axisY,
    start: {
      x: xStart,
      y: cfg.spineY,
      label: data.start?.label ?? "START",
      sublabel: data.start?.sublabel,
    },
    goal: {
      x: goalX,
      y: cfg.spineY,
      label: data.goal?.label ?? "GOAL",
      sublabel: data.goal?.sublabel,
      reached,
      total,
      allReached: reached === total,
    },
    stages: sceneStages,
    strands,
    deltas,
    zones,
  };
}
