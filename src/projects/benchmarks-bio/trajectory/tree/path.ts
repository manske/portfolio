export type Point = [number, number];

/**
 * Catmull-Rom → cubic-bezier smoothing. Turns a polyline of waypoints into an
 * organic flowing filament. Pure; no DOM.
 */
export function smoothPath(pts: Point[]): string {
  if (pts.length < 2) return "";
  const f = (n: number) => n.toFixed(1);
  let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${f(c1x)} ${f(c1y)}, ${f(c2x)} ${f(c2y)}, ${f(p2[0])} ${f(p2[1])}`;
  }
  return d;
}

/** Straight polyline path. Useful when a deliberate elbow should stay sharp. */
export function polylinePath(pts: Point[]): string {
  if (pts.length < 2) return "";
  const f = (n: number) => n.toFixed(1);
  return pts
    .map(([x, y], i) => `${i === 0 ? "M" : "L"} ${f(x)} ${f(y)}`)
    .join(" ");
}

/** Polyline with small rounded corners. Keeps elbows legible without spline wobble. */
export function roundedPolylinePath(pts: Point[], radius = 8): string {
  if (pts.length < 2) return "";
  const f = (n: number) => n.toFixed(1);
  let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;

  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const next = pts[i + 1];

    if (!next) {
      d += ` L ${f(curr[0])} ${f(curr[1])}`;
      continue;
    }

    const inLen = Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
    const outLen = Math.hypot(next[0] - curr[0], next[1] - curr[1]);
    const r = Math.min(radius, inLen / 2, outLen / 2);
    if (r <= 0) {
      d += ` L ${f(curr[0])} ${f(curr[1])}`;
      continue;
    }

    const inX = curr[0] - ((curr[0] - prev[0]) / inLen) * r;
    const inY = curr[1] - ((curr[1] - prev[1]) / inLen) * r;
    const outX = curr[0] + ((next[0] - curr[0]) / outLen) * r;
    const outY = curr[1] + ((next[1] - curr[1]) / outLen) * r;
    d += ` L ${f(inX)} ${f(inY)} Q ${f(curr[0])} ${f(curr[1])}, ${f(outX)} ${f(outY)}`;
  }

  return d;
}

/** Smooth two-curve success branch: shared peel-off, then a gentle fan endpoint. */
export function successBranchPath(
  start: Point,
  peel: Point,
  elbow: Point,
  end: Point,
): string {
  const f = (n: number) => n.toFixed(1);
  const [sx, sy] = start;
  const [px, py] = peel;
  const [ex, ey] = elbow;
  const [tx, ty] = end;
  return [
    `M ${f(sx)} ${f(sy)}`,
    `C ${f(sx + 10)} ${f(sy)}, ${f(px - 6)} ${f(py)}, ${f(px)} ${f(py)}`,
    `C ${f(px + 10)} ${f(py + 12)}, ${f(ex)} ${f(ey - 12)}, ${f(ex)} ${f(ey)}`,
    `C ${f(ex)} ${f(ty)}, ${f(tx - 8)} ${f(ty)}, ${f(tx)} ${f(ty)}`,
  ].join(" ");
}

/** Approximate length of a polyline (for entrance-animation dash sizing fallback). */
export function polylineLength(pts: Point[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return len;
}
