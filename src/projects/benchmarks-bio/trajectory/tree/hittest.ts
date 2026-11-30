/**
 * Pointer hit-testing — pure, no React/DOM. Resolves what the cursor is "on" with
 * hysteresis so moving through the tightly-bundled strands never flips the highlight.
 * Shared by the React renderer (and usable by a future Canvas renderer).
 */
import type { Scene } from "./layout";

export type HoverTarget = { type: "strand" | "stage"; id: string } | null;

export interface HitConfig {
  /** Distance to a stage node that counts as "on the stage". */
  stageRadius: number;
  /** Only acquire a new strand when within this distance of its tail/endpoint. */
  acquire: number;
  /** Keep the current strand until the cursor leaves this (larger) distance. */
  release: number;
}

export const DEFAULT_HIT: HitConfig = { stageRadius: 18, acquire: 15, release: 32 };

function stageHitRadius(
  stage: Scene["stages"][number],
  cfg: HitConfig,
): number {
  return stage.emphasis === "key" ? cfg.stageRadius * 1.45 : cfg.stageRadius;
}

function nearStage(
  sx: number,
  sy: number,
  scene: Scene,
  cfg: HitConfig,
): { id: string; d2: number; radius: number } | null {
  let id: string | null = null;
  let best = Infinity;
  let radius = cfg.stageRadius;
  for (const s of scene.stages) {
    const dx = sx - s.x;
    const dy = sy - s.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < best) {
      best = d2;
      id = s.id;
      radius = stageHitRadius(s, cfg);
    }
  }
  return id ? { id, d2: best, radius } : null;
}

function nearStrand(sx: number, sy: number, scene: Scene, only?: string): { id: string; d2: number } | null {
  let id: string | null = null;
  let best = Infinity;
  for (const st of scene.strands) {
    if (only && st.id !== only) continue;
    for (const [hx, hy] of st.hot) {
      const dx = sx - hx;
      const dy = sy - hy;
      const d2 = dx * dx + dy * dy;
      if (d2 < best) ((best = d2), (id = st.id));
    }
  }
  return id ? { id, d2: best } : null;
}

export function resolveHover(
  sx: number,
  sy: number,
  prev: HoverTarget,
  scene: Scene,
  cfg: HitConfig = DEFAULT_HIT
): HoverTarget {
  const stage = nearStage(sx, sy, scene, cfg);
  if (stage && stage.d2 <= stage.radius * stage.radius) {
    return { type: "stage", id: stage.id };
  }

  const best = nearStrand(sx, sy, scene);
  if (prev && prev.type === "strand") {
    const cur = nearStrand(sx, sy, scene, prev.id);
    if (cur && cur.d2 <= cfg.release * cfg.release) {
      // keep the current strand unless another is clearly (30%) closer
      if (best && best.id !== prev.id && best.d2 <= cfg.acquire * cfg.acquire && best.d2 < cur.d2 * 0.7) {
        return { type: "strand", id: best.id };
      }
      return prev;
    }
  }
  if (best && best.d2 <= cfg.acquire * cfg.acquire) return { type: "strand", id: best.id };
  return null;
}
