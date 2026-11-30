"use client";

import * as React from "react";
import { useInView, useReducedMotion } from "framer-motion";

export class Cancelled extends Error {}

export interface Timeline {
  /** Resolves after `ms`, or throws Cancelled if the scene stopped. */
  wait: (ms: number) => Promise<void>;
  signal: AbortSignal;
}

/**
 * Runs an async script while `ref` is on screen. Leaving the viewport aborts
 * the current run; coming back restarts it from the top (the script is
 * expected to reset its own state first). Loops until unmounted.
 */
export function useScene(
  ref: React.RefObject<Element>,
  script: (tl: Timeline) => Promise<void>,
  {
    ready = true,
    loop = true,
    amount = 0.35,
    restartKey,
  }: { ready?: boolean; loop?: boolean; amount?: number; restartKey?: unknown } = {},
) {
  const inView = useInView(ref, { amount });
  const scriptRef = React.useRef(script);
  scriptRef.current = script;

  React.useEffect(() => {
    if (!inView || !ready) return;
    const ctrl = new AbortController();
    const wait = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        if (ctrl.signal.aborted) return reject(new Cancelled());
        const id = setTimeout(resolve, ms);
        ctrl.signal.addEventListener("abort", () => {
          clearTimeout(id);
          reject(new Cancelled());
        });
      });

    (async () => {
      do {
        try {
          await scriptRef.current({ wait, signal: ctrl.signal });
        } catch (e) {
          if (e instanceof Cancelled) return;
          throw e;
        }
      } while (loop && !ctrl.signal.aborted);
    })();

    return () => ctrl.abort();
  }, [inView, ready, loop, restartKey]);

  return inView;
}

export { useReducedMotion };

/** Number that eases toward its target (for rolling counters). */
export function useRollingNumber(target: number, duration = 700) {
  const [value, setValue] = React.useState(target);
  const fromRef = React.useRef(target);
  const valueRef = React.useRef(target);
  valueRef.current = value;

  React.useEffect(() => {
    fromRef.current = valueRef.current;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const e = 1 - (1 - p) ** 3;
      setValue(fromRef.current + (target - fromRef.current) * e);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return Math.round(value);
}

export const fmt = (v: number) => v.toLocaleString("en-US");

/** Calls `fn(progress)` every frame for `ms`, cancellable via the timeline. */
export function tween(tl: Timeline, ms: number, fn: (p: number) => void) {
  return new Promise<void>((resolve, reject) => {
    if (tl.signal.aborted) return reject(new Cancelled());
    const start = performance.now();
    let raf = 0;
    const onAbort = () => {
      cancelAnimationFrame(raf);
      reject(new Cancelled());
    };
    tl.signal.addEventListener("abort", onAbort, { once: true });
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      fn(p);
      if (p < 1) raf = requestAnimationFrame(tick);
      else {
        tl.signal.removeEventListener("abort", onAbort);
        resolve();
      }
    };
    raf = requestAnimationFrame(tick);
  });
}

/** Types `text` one character at a time with a little human jitter. */
export async function typeText(tl: Timeline, text: string, set: (s: string) => void, speed = 55) {
  for (let i = 1; i <= text.length; i++) {
    set(text.slice(0, i));
    await tl.wait(speed * (0.6 + Math.random() * 0.9));
  }
}
