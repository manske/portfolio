"use client";

// A link with a directional hover: a soft tint slides in from the edge the pointer enters
// through and slides out through the edge it leaves by.
//
// - The edge is read from the pointer's direction of travel at the crossing: trace back along its
//   last movement to the box's edge. (A fast pointer can be well inside the box by the first
//   event, so its position alone would pick the nearest edge, not the one it crossed.) With no
//   movement to go on, it falls back to the nearest edge, scaled by the box's shape.
// - A clean enter or exit is the link's 0.6s ease-in-out wipe.
// - Interrupted ones (re-entering mid-exit, leaving mid-enter) start straight away on an ease-out,
//   timed by the distance left to travel, so they never stall on the wipe's slow start.
// - A quick swipe (leaving before the tint is half in) sends it back out the way it came, so it
//   never streaks across the whole link or slides diagonally.
//
// Driven with the Web Animations API from wherever the tint is this frame. Off the edge, the
// container clips it. Mouse only (touch taps just follow the link).
//
// `inline` is for a link inside running text: the same tint, plus an underline so it reads as a
// link among the words around it.

import classNames from "classnames";
import * as React from "react";

type Side = "top" | "bottom" | "left" | "right";
type Vec = { x: number; y: number };

/** Where the tint sits, off each edge, as a fraction of its own size. */
const OFF: Record<Side, Vec> = {
  top: { x: 0, y: -1 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
const IN: Vec = { x: 0, y: 0 };

const WIPE = "cubic-bezier(0.76, 0, 0.24, 1)"; // the link's original wipe
const PICKUP = "cubic-bezier(0.33, 1, 0.68, 1)"; // interrupted: moves at once, then settles
const MS = 600;

const css = (v: Vec) => `translate(${v.x * 100}%, ${v.y * 100}%)`;
/** How far apart two positions are, in tint-sizes (a full enter or exit is 1). */
const dist = (a: Vec, b: Vec) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

// The pointer's last two positions, shared by every link (one passive listener, no re-renders).
const track = { prev: null as Vec | null, cur: null as Vec | null, on: false };
function ensureTracking() {
  if (track.on || typeof window === "undefined") return;
  track.on = true;
  window.addEventListener(
    "pointermove",
    (e) => {
      track.prev = track.cur;
      track.cur = { x: e.clientX, y: e.clientY };
    },
    { passive: true },
  );
}

/** Where the pointer was just before `p` (the move that brought it here). */
function before(p: Vec): Vec | null {
  const { prev, cur } = track;
  if (cur != null && (cur.x !== p.x || cur.y !== p.y)) return cur;
  return prev;
}

/** The edge `r` nearest `p`, in units of its half-width / half-height. */
function nearest(p: Vec, r: DOMRect): Side {
  const nx = (p.x - (r.left + r.width / 2)) / (r.width / 2 || 1);
  const ny = (p.y - (r.top + r.height / 2)) / (r.height / 2 || 1);
  if (Math.abs(nx) > Math.abs(ny)) return nx < 0 ? "left" : "right";
  return ny < 0 ? "top" : "bottom";
}

/** The edge a ray from `o` (inside `r`) along `d` leaves `r` through. */
function exitEdge(o: Vec, d: Vec, r: DOMRect): Side | null {
  const tx = d.x > 0 ? (r.right - o.x) / d.x : d.x < 0 ? (r.left - o.x) / d.x : Infinity;
  const ty = d.y > 0 ? (r.bottom - o.y) / d.y : d.y < 0 ? (r.top - o.y) / d.y : Infinity;
  if (!Number.isFinite(tx) && !Number.isFinite(ty)) return null;
  if (tx <= ty) return d.x > 0 ? "right" : "left";
  return d.y > 0 ? "bottom" : "top";
}

/** The edge a position is offset toward (its larger axis). */
const sideOf = (v: Vec): Side =>
  Math.abs(v.x) >= Math.abs(v.y) ? (v.x < 0 ? "left" : "right") : v.y < 0 ? "top" : "bottom";

const inside = (p: Vec, r: DOMRect) => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;

/** The edge the pointer crossed: entering, trace back from inside; leaving, trace forward. */
function crossed(p: Vec, r: DOMRect, entering: boolean): Side {
  const q = before(p);
  if (q != null && Math.hypot(p.x - q.x, p.y - q.y) > 0.5) {
    const edge = entering
      ? inside(p, r) && exitEdge(p, { x: q.x - p.x, y: q.y - p.y }, r)
      : inside(q, r) && exitEdge(q, { x: p.x - q.x, y: p.y - q.y }, r);
    if (edge) return edge;
  }
  return nearest(p, r);
}

export const Link = ({
  target,
  href,
  children,
  className,
  inline = false,
}: {
  target?: string;
  href: string;
  className?: string;
  children: React.ReactNode;
  /** A link in running text: underlined (see above). */
  inline?: boolean;
}) => {
  const bg = React.useRef<HTMLSpanElement>(null);
  const anim = React.useRef<Animation | null>(null);
  /** The side the tint is coming in from (for a quick swipe's retreat). */
  const entry = React.useRef<Side | null>(null);

  React.useEffect(() => {
    ensureTracking();
    return () => anim.current?.cancel();
  }, []);

  /** Where the tint is this frame, as a fraction of its size. */
  const now = (): Vec => {
    const el = bg.current;
    if (el == null) return OFF.top;
    const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    // The exact (fractional) size: offsetWidth rounds, which made a tint parked fully off the
    // edge read as 99% off.
    const r = el.getBoundingClientRect();
    return { x: m.m41 / (r.width || 1), y: m.m42 / (r.height || 1) };
  };

  const go = (from: Vec, to: Vec, ms: number, easing: string) => {
    const el = bg.current;
    if (el == null) return;
    anim.current?.cancel();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    anim.current = el.animate([{ transform: css(from) }, { transform: css(to) }], {
      duration: reduced ? 0 : ms,
      easing,
      fill: "forwards",
    });
  };
  const running = () => anim.current?.playState === "running";
  /** Interrupted: start at once, for as long as the distance left takes at the wipe's pace. */
  const pickup = (from: Vec, to: Vec) => go(from, to, Math.min(MS, Math.max(120, MS * dist(from, to))), PICKUP);

  const onEnter = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse") return;
    const side = crossed({ x: e.clientX, y: e.clientY }, e.currentTarget.getBoundingClientRect(), true);
    const at = now();
    if (!running() && dist(at, IN) >= 0.98) {
      // At rest off an edge: jump to the entry side, then the wipe.
      entry.current = side;
      go(OFF[side], IN, MS, WIPE);
    } else if (dist(at, IN) > 0.001) {
      // Mid-exit (or mid-retreat): come back from where it is; it's now coming in from that side.
      entry.current = sideOf(at);
      pickup(at, IN);
    }
  };

  const onLeave = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse") return;
    const side = crossed({ x: e.clientX, y: e.clientY }, e.currentTarget.getBoundingClientRect(), false);
    const at = now();
    if (!running()) {
      // Fully in: the wipe out through the edge the pointer left by.
      go(at, OFF[side], MS, WIPE);
    } else if (1 - dist(at, IN) < 0.5 && entry.current != null) {
      // A quick swipe: not half in yet, so back out the way it came.
      pickup(at, OFF[entry.current]);
    } else {
      pickup(at, OFF[side]);
    }
  };

  return (
    <span className={classNames("link", inline && "link--inline", className)}>
      <a
        href={href}
        target={target}
        rel={target === "_blank" ? "noreferrer" : undefined}
        onPointerEnter={onEnter}
        onPointerLeave={onLeave}
      >
        {inline ? <span className="link__text">{children}</span> : children}
      </a>
      {/* Spans, not divs: the link sits inside paragraphs, where a div is invalid (and breaks
          hydration). */}
      <span className="link__bg__container" aria-hidden>
        <span className="link__bg" ref={bg} />
      </span>
    </span>
  );
};
