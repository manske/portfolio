import { GLPoints } from "./glPoints";

// A small 2D-canvas scatter renderer built for choreography, not analysis.
//
// Every visual property (position, color, alpha, size) is a per-point tween
// channel with its own start time, so a single call can stagger thousands of
// points by distance, angle, or cluster. Points are batched by quantized
// color so a 10k-point frame is a handful of fillStyle switches.

export type Easing = (t: number) => number;

export const easeInOutCubic: Easing = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const easeOutBack: Easing = (t) => {
  const c1 = 1.5;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
};
export const easeOutExpo: Easing = (t) => (t === 1 ? 1 : 1 - 2 ** (-10 * t));

/** Data space is [-EXTENT, EXTENT] on both axes, fit into the canvas. */
export const EXTENT = 1.04;

export interface BackgroundImage {
  image: CanvasImageSource;
  /** Center and edge length in data space. */
  x: number;
  y: number;
  size: number;
  opacity: number;
  visible?: boolean;
  /** Extra rotation in radians around the center. */
  rotation?: number;
}

export interface View {
  x: number;
  y: number;
  k: number;
}

export interface TweenOptions {
  duration?: number;
  /** Max extra delay in ms, spread across `order`. */
  stagger?: number;
  /** 0..1 per point; who goes first. Defaults to all at once. */
  order?: Float32Array;
  easing?: Easing;
  delay?: number;
}

class Channel {
  readonly from: Float32Array;
  readonly to: Float32Array;
  readonly start: Float32Array;
  readonly dur: Float32Array;
  readonly current: Float32Array;
  easing: Easing = easeInOutCubic;
  endsAt = 0;

  constructor(
    readonly n: number,
    readonly d: number,
    init: Float32Array | number,
  ) {
    this.from = new Float32Array(n * d);
    if (typeof init === "number") this.from.fill(init);
    else this.from.set(init.subarray(0, n * d));
    this.to = this.from.slice();
    this.current = this.from.slice();
    this.start = new Float32Array(n);
    this.dur = new Float32Array(n).fill(1);
  }

  update(t: number) {
    const { n, d, from, to, start, dur, current, easing } = this;
    for (let i = 0; i < n; i++) {
      let p = (t - start[i]) / dur[i];
      if (p <= 0) p = 0;
      else if (p >= 1) p = 1;
      else p = easing(p);
      for (let k = 0; k < d; k++) {
        const j = i * d + k;
        current[j] = from[j] + (to[j] - from[j]) * p;
      }
    }
  }

  set(target: Float32Array | number, t: number, o: TweenOptions) {
    this.update(t);
    this.from.set(this.current);
    if (typeof target === "number") this.to.fill(target);
    else this.to.set(target.subarray(0, this.n * this.d));
    const duration = Math.max(1, o.duration ?? 900);
    const stagger = o.stagger ?? 0;
    const base = t + (o.delay ?? 0);
    this.easing = o.easing ?? easeInOutCubic;
    for (let i = 0; i < this.n; i++) {
      this.start[i] = base + (o.order ? o.order[i] * stagger : 0);
      this.dur[i] = duration;
    }
    this.endsAt = base + stagger + duration;
  }

  /** Snap without animating. */
  jump(target: Float32Array | number) {
    if (typeof target === "number") this.to.fill(target);
    else this.to.set(target.subarray(0, this.n * this.d));
    this.from.set(this.to);
    this.current.set(this.to);
    this.endsAt = 0;
  }
}

export interface EngineOptions {
  n: number;
  positions: Float32Array;
  colors: Float32Array; // rgb 0..255
  pointSize?: number; // css px
  /** "circle" matches Plotly scattergl markers; "square" is cheaper. */
  shape?: "circle" | "square";
  blend?: GlobalCompositeOperation;
  /** Subtle idle motion, in data units. */
  drift?: number;
  /** Pointer repulsion radius in css px (0 disables). */
  repel?: number;
  glowCanvas?: HTMLCanvasElement | null;
  /**
   * Draw points with WebGL (for tens of thousands of cells); the background
   * image then goes on this separate 2D canvas underneath.
   */
  webgl?: { backgroundCanvas: HTMLCanvasElement };
  /**
   * Grow points as the camera zooms in: size × min(max, k^exponent).
   * (Replica addition — Plotly keeps marker size fixed in pixels.)
   */
  zoomScaling?: { exponent: number; max: number };
  /** Largest camera zoom (default 40). */
  maxZoom?: number;
}

export class ScatterEngine {
  readonly n: number;
  readonly pos: Channel;
  readonly color: Channel;
  readonly alpha: Channel;
  readonly size: Channel;

  /** 2D context: points + background, or just the background when `gl` is set. */
  private ctx: CanvasRenderingContext2D;
  private gl: GLPoints | null = null;
  private glowCtx: CanvasRenderingContext2D | null;
  private dpr = 1;
  private w = 0;
  private h = 0;
  private raf = 0;
  private visible = true;
  private dirty = true;
  private phase: Float32Array;
  private pointer: { x: number; y: number; strength: number; target: number } = { x: 0, y: 0, strength: 0, target: 0 };
  /** Camera: data-space center (x, y) and zoom k. */
  private view: View = { x: 0, y: 0, k: 1 };
  private viewFrom: View = { x: 0, y: 0, k: 1 };
  private viewTo: View = { x: 0, y: 0, k: 1 };
  private viewStart = 0;
  private viewDur = 0;
  private viewListeners = new Set<(v: View) => void>();
  private background: BackgroundImage | null = null;
  private ro: ResizeObserver;
  private io: IntersectionObserver;
  private buckets = new Map<number, number[]>();
  private listeners = new Set<(t: number) => void>();

  pointSize: number;
  zoomScaling: { exponent: number; max: number } | null;
  maxZoom: number;
  shape: "circle" | "square";
  blend: GlobalCompositeOperation;
  drift: number;
  repel: number;

  constructor(
    private canvas: HTMLCanvasElement,
    o: EngineOptions,
  ) {
    this.n = o.n;
    this.pos = new Channel(o.n, 2, o.positions);
    this.color = new Channel(o.n, 3, o.colors);
    this.alpha = new Channel(o.n, 1, 1);
    this.size = new Channel(o.n, 1, 1);
    this.pointSize = o.pointSize ?? 2;
    this.zoomScaling = o.zoomScaling ?? null;
    this.maxZoom = o.maxZoom ?? 40;
    this.shape = o.shape ?? "square";
    this.blend = o.blend ?? "source-over";
    this.drift = o.drift ?? 0;
    this.repel = o.repel ?? 0;
    this.gl = o.webgl ? GLPoints.create(canvas, o.n) : null;
    this.ctx = (this.gl ? o.webgl!.backgroundCanvas : canvas).getContext("2d")!;
    this.glowCtx = o.glowCanvas?.getContext("2d") ?? null;

    this.phase = new Float32Array(o.n * 2);
    for (let i = 0; i < this.phase.length; i++) this.phase[i] = Math.random() * Math.PI * 2;

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.kick();
    });
    this.io.observe(canvas);
    this.resize();
    this.kick();
  }

  now() {
    return performance.now();
  }

  /** Called every rendered frame — lets overlays stay in lockstep. */
  onFrame(fn: (t: number) => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  setPositions(target: Float32Array, o: TweenOptions = {}) {
    this.pos.set(target, this.now(), o);
    this.kick();
  }
  setColors(target: Float32Array, o: TweenOptions = {}) {
    this.color.set(target, this.now(), o);
    this.kick();
  }
  setAlpha(target: Float32Array | number, o: TweenOptions = {}) {
    this.alpha.set(target, this.now(), o);
    this.kick();
  }
  setSize(target: Float32Array | number, o: TweenOptions = {}) {
    this.size.set(target, this.now(), o);
    this.kick();
  }
  jump(p: { positions?: Float32Array; colors?: Float32Array; alpha?: Float32Array | number; size?: Float32Array | number }) {
    if (p.positions) this.pos.jump(p.positions);
    if (p.colors) this.color.jump(p.colors);
    if (p.alpha != null) this.alpha.jump(p.alpha);
    if (p.size != null) this.size.jump(p.size);
    this.dirty = true;
    this.kick();
  }

  setPointer(x: number | null, y?: number) {
    if (x == null) this.pointer.target = 0;
    else {
      this.pointer.x = x;
      this.pointer.y = y!;
      this.pointer.target = 1;
    }
    this.kick();
  }

  /** Data coords → css px within the canvas. */
  toScreen(x: number, y: number): [number, number] {
    const v = this.view;
    const s = (Math.min(this.w, this.h) / (2 * EXTENT)) * v.k;
    return [this.w / 2 + (x - v.x) * s, this.h / 2 + (y - v.y) * s];
  }

  /** css px within the canvas → data coords. */
  toData(sx: number, sy: number): [number, number] {
    const v = this.view;
    const s = (Math.min(this.w, this.h) / (2 * EXTENT)) * v.k;
    return [v.x + (sx - this.w / 2) / s, v.y + (sy - this.h / 2) / s];
  }

  getView(): View {
    return { ...this.view };
  }

  /** Move the camera; duration 0 jumps (used while dragging). */
  setView(next: Partial<View>, duration = 0) {
    const to = { ...this.view, ...next };
    to.k = Math.min(this.maxZoom, Math.max(0.2, to.k));
    if (duration <= 0) {
      this.view = to;
      this.viewTo = to;
      this.viewDur = 0;
      this.dirty = true;
      this.emitView();
    } else {
      this.viewFrom = { ...this.view };
      this.viewTo = to;
      this.viewStart = this.now();
      this.viewDur = duration;
    }
    this.kick();
  }

  /** Zoom around a screen point (css px), keeping it fixed. */
  zoomAt(factor: number, sx = this.w / 2, sy = this.h / 2, duration = 0) {
    const [dx, dy] = this.toData(sx, sy);
    const k = Math.min(this.maxZoom, Math.max(0.2, this.view.k * factor));
    const s = (Math.min(this.w, this.h) / (2 * EXTENT)) * k;
    this.setView({ k, x: dx - (sx - this.w / 2) / s, y: dy - (sy - this.h / 2) / s }, duration);
  }

  /** Image drawn under the points, positioned in data space (like a Plotly layout image). */
  setBackground(bg: BackgroundImage | null) {
    this.background = bg;
    this.dirty = true;
    this.kick();
  }

  onView(fn: (v: View) => void) {
    this.viewListeners.add(fn);
    return () => this.viewListeners.delete(fn);
  }

  private emitView() {
    for (const fn of this.viewListeners) fn(this.view);
  }

  get width() {
    return this.w;
  }
  get height() {
    return this.h;
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.io.disconnect();
    this.listeners.clear();
    this.viewListeners.clear();
  }

  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = rect.width;
    this.h = rect.height;
    for (const c of [this.canvas, this.glowCtx?.canvas, this.gl ? this.ctx.canvas : null]) {
      if (!c) continue;
      c.width = Math.max(1, Math.round(rect.width * this.dpr));
      c.height = Math.max(1, Math.round(rect.height * this.dpr));
    }
    this.dirty = true;
    this.emitView();
    this.kick();
  }

  private kick() {
    if (this.raf || !this.visible) return;
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (t: number) => {
    this.raf = 0;
    const p = this.pointer;
    p.strength += (p.target - p.strength) * 0.12;
    if (Math.abs(p.target - p.strength) < 0.002) p.strength = p.target;

    if (this.viewDur > 0) {
      const p = Math.min(1, (t - this.viewStart) / this.viewDur);
      const e = easeInOutCubic(p);
      const a = this.viewFrom;
      const b = this.viewTo;
      // Interpolate zoom geometrically so it feels linear.
      this.view = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, k: a.k * (b.k / a.k) ** e };
      if (p >= 1) this.viewDur = 0;
      this.emitView();
    }

    const animating =
      this.viewDur > 0 ||
      t < this.pos.endsAt ||
      t < this.color.endsAt ||
      t < this.alpha.endsAt ||
      t < this.size.endsAt ||
      p.strength !== p.target ||
      p.strength > 0 ||
      this.drift > 0;

    if (animating || this.dirty) {
      this.draw(t);
      this.dirty = false;
      for (const fn of this.listeners) fn(t);
    }
    if (animating && this.visible) this.raf = requestAnimationFrame(this.frame);
  };

  /** Same per-point math as the 2D path, written into WebGL buffers. */
  private drawGL(
    P: Float32Array,
    C: Float32Array,
    A: Float32Array,
    S: Float32Array,
    scale: number,
    ox: number,
    oy: number,
    base: number,
    tt: number,
  ) {
    const gl = this.gl!;
    const { pos, color, size } = gl;
    const drift = this.drift;
    const ph = this.phase;
    const pr = this.repel * this.dpr;
    const ps = this.pointer.strength;
    const px = this.pointer.x * this.dpr;
    const py = this.pointer.y * this.dpr;
    let k = 0;
    for (let i = 0; i < this.n; i++) {
      const a = A[i];
      if (!(a > 0.01)) continue;
      let x = P[i * 2];
      let y = P[i * 2 + 1];
      if (drift) {
        x += Math.sin(tt * 0.9 + ph[i * 2]) * drift;
        y += Math.cos(tt * 0.7 + ph[i * 2 + 1]) * drift;
      }
      let sx = ox + x * scale;
      let sy = oy + y * scale;
      if (ps > 0 && pr > 0) {
        const dx = sx - px;
        const dy = sy - py;
        const d2 = dx * dx + dy * dy;
        if (d2 < pr * pr && d2 > 0.01) {
          const d = Math.sqrt(d2);
          const f = (1 - d / pr) ** 2 * pr * 0.45 * ps;
          sx += (dx / d) * f;
          sy += (dy / d) * f;
        }
      }
      pos[k * 2] = sx;
      pos[k * 2 + 1] = sy;
      color[k * 4] = C[i * 3] / 255;
      color[k * 4 + 1] = C[i * 3 + 1] / 255;
      color[k * 4 + 2] = C[i * 3 + 2] / 255;
      color[k * 4 + 3] = a;
      size[k] = base * S[i];
      k++;
    }
    gl.draw(k, this.canvas.width, this.canvas.height);
    if (this.glowCtx) {
      const g = this.glowCtx;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, g.canvas.width, g.canvas.height);
      g.drawImage(this.canvas, 0, 0);
    }
  }

  private draw(t: number) {
    const { ctx, dpr, n } = this;
    this.pos.update(t);
    this.color.update(t);
    this.alpha.update(t);
    this.size.update(t);
    const P = this.pos.current;
    const C = this.color.current;
    const A = this.alpha.current;
    const S = this.size.current;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.globalCompositeOperation = this.blend;

    const vw = this.view;
    const scale = (Math.min(this.w, this.h) / (2 * EXTENT)) * dpr * vw.k;
    const ox = (this.w * dpr) / 2 - vw.x * scale;
    const oy = (this.h * dpr) / 2 - vw.y * scale;
    const zs = this.zoomScaling;
    const base = this.pointSize * dpr * (zs && vw.k > 1 ? Math.min(zs.max, vw.k ** zs.exponent) : 1);
    const drift = this.drift;
    const ph = this.phase;
    const pr = this.repel * dpr;
    const ps = this.pointer.strength;
    const px = this.pointer.x * dpr;
    const py = this.pointer.y * dpr;
    const tt = t * 0.001;

    const bg = this.background;
    if (bg && bg.visible !== false && bg.opacity > 0) {
      const half = bg.size / 2;
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = bg.opacity;
      ctx.save();
      ctx.translate(ox + bg.x * scale, oy + bg.y * scale);
      if (bg.rotation) ctx.rotate(bg.rotation);
      ctx.drawImage(bg.image, -half * scale, -half * scale, bg.size * scale, bg.size * scale);
      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = this.blend;
    }

    if (this.gl) {
      this.drawGL(P, C, A, S, scale, ox, oy, base, tt);
      return;
    }

    // Bucket by quantized rgba so we only switch fillStyle a few dozen times.
    const buckets = this.buckets;
    for (const arr of buckets.values()) arr.length = 0;
    for (let i = 0; i < n; i++) {
      const a = A[i];
      if (a <= 0.01) continue;
      const key =
        (((C[i * 3] | 0) >> 3) << 15) |
        (((C[i * 3 + 1] | 0) >> 3) << 10) |
        (((C[i * 3 + 2] | 0) >> 3) << 5) |
        Math.min(31, (a * 31) | 0);
      let arr = buckets.get(key);
      if (!arr) buckets.set(key, (arr = []));
      arr.push(i);
    }

    for (const [key, idx] of buckets) {
      if (idx.length === 0) continue;
      const r = ((key >> 15) & 31) << 3;
      const g = ((key >> 10) & 31) << 3;
      const b = ((key >> 5) & 31) << 3;
      ctx.globalAlpha = (key & 31) / 31;
      ctx.fillStyle = `rgb(${r + 4},${g + 4},${b + 4})`;
      const circle = this.shape === "circle";
      if (circle) ctx.beginPath();
      for (let k = 0; k < idx.length; k++) {
        const i = idx[k];
        let x = P[i * 2];
        let y = P[i * 2 + 1];
        if (drift) {
          x += Math.sin(tt * 0.9 + ph[i * 2]) * drift;
          y += Math.cos(tt * 0.7 + ph[i * 2 + 1]) * drift;
        }
        let sx = ox + x * scale;
        let sy = oy + y * scale;
        if (ps > 0 && pr > 0) {
          const dx = sx - px;
          const dy = sy - py;
          const d2 = dx * dx + dy * dy;
          if (d2 < pr * pr && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const f = (1 - d / pr) ** 2 * pr * 0.45 * ps;
            sx += (dx / d) * f;
            sy += (dy / d) * f;
          }
        }
        const s = base * S[i];
        if (circle) {
          ctx.moveTo(sx + s / 2, sy);
          ctx.arc(sx, sy, s / 2, 0, Math.PI * 2);
        } else ctx.fillRect(sx - s / 2, sy - s / 2, s, s);
      }
      if (circle) ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    if (this.glowCtx) {
      const g = this.glowCtx;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, g.canvas.width, g.canvas.height);
      g.drawImage(this.canvas, 0, 0);
    }
  }
}

// ------------------------------------------------------------- ordering ---


/** Stagger order by distance from a point (ripples outward). */
export function radialOrder(positions: Float32Array, n: number, cx = 0, cy = 0): Float32Array {
  const out = new Float32Array(n);
  let max = 0;
  for (let i = 0; i < n; i++) {
    out[i] = Math.hypot(positions[i * 2] - cx, positions[i * 2 + 1] - cy);
    if (out[i] > max) max = out[i];
  }
  for (let i = 0; i < n; i++) out[i] /= max || 1;
  return out;
}

/** Stagger order sweeping left → right (with a little noise). */
export function sweepOrder(positions: Float32Array, n: number, jitter = 0.12): Float32Array {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = (positions[i * 2] + 1) / 2 + (Math.random() - 0.5) * jitter;
    out[i] = Math.min(1, Math.max(0, v));
  }
  return out;
}

export function randomOrder(n: number): Float32Array {
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = Math.random();
  return out;
}
