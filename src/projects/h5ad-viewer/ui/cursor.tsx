"use client";

import * as React from "react";
import { AnimatePresence, MotionValue, animate, motion, useMotionValue } from "framer-motion";

import { Cancelled, Timeline } from "../engine/timeline";
import { Pointer } from "./icons";
import cls from "./cursor.module.css";

export interface ScriptedCursor {
  x: MotionValue<number>;
  y: MotionValue<number>;
  /** Glide to a point in container coordinates. */
  moveTo: (tl: Timeline, x: number, y: number, duration?: number) => Promise<void>;
  /** Glide to the center (or an offset) of an element inside the container. */
  moveToEl: (tl: Timeline, el: Element | null, duration?: number, dx?: number, dy?: number) => Promise<void>;
  /** Ripple + press. */
  click: (tl: Timeline) => Promise<void>;
  /** Center of an element in container coordinates. */
  pointOf: (el: Element | null) => [number, number];
  setVisible: (v: boolean) => void;
  element: React.ReactNode;
}

/**
 * How much `el` is scaled on screen (CSS zoom or transform on an ancestor, e.g. the
 * portfolio fitting the demo to a narrow column). getBoundingClientRect reports
 * on-screen pixels, while positions set inside `el` are in its own layout pixels,
 * so on-screen distances must be divided by this before they're used as positions.
 */
export function screenScale(el: HTMLElement | null): number {
  if (!el || !el.offsetWidth) return 1;
  return el.getBoundingClientRect().width / el.offsetWidth || 1;
}

export function useScriptedCursor(containerRef: React.RefObject<HTMLElement>): ScriptedCursor {
  const x = useMotionValue(-60);
  const y = useMotionValue(-60);
  const [clicks, setClicks] = React.useState<number[]>([]);
  const [visible, setVisible] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);

  const pointOf = React.useCallback(
    (el: Element | null): [number, number] => {
      const c = containerRef.current;
      if (!c || !el) return [x.get(), y.get()];
      const a = c.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      const s = screenScale(c);
      return [(b.left - a.left + b.width / 2) / s, (b.top - a.top + b.height / 2) / s];
    },
    [containerRef, x, y],
  );

  const moveTo = React.useCallback(
    (tl: Timeline, tx: number, ty: number, duration = 0.6) =>
      new Promise<void>((resolve, reject) => {
        if (tl.signal.aborted) return reject(new Cancelled());
        const ease = [0.45, 0, 0.2, 1] as const;
        const ax = animate(x, tx, { duration, ease });
        const ay = animate(y, ty, { duration, ease });
        const onAbort = () => {
          ax.stop();
          ay.stop();
          reject(new Cancelled());
        };
        tl.signal.addEventListener("abort", onAbort, { once: true });
        Promise.all([ax, ay]).then(() => {
          tl.signal.removeEventListener("abort", onAbort);
          resolve();
        });
      }),
    [x, y],
  );

  const moveToEl = React.useCallback(
    (tl: Timeline, el: Element | null, duration = 0.6, dx = 0, dy = 0) => {
      const [px, py] = pointOf(el);
      return moveTo(tl, px + dx, py + dy, duration);
    },
    [moveTo, pointOf],
  );

  const click = React.useCallback(async (tl: Timeline) => {
    setPressed(true);
    setClicks((c) => [...c.slice(-3), Date.now()]);
    await tl.wait(140);
    setPressed(false);
    await tl.wait(120);
  }, []);

  const element = (
    <motion.div
      className={cls.cursor}
      style={{ x, y }}
      animate={{ opacity: visible ? 1 : 0 }}
      transition={{ duration: 0.25 }}
      aria-hidden
    >
      <AnimatePresence>
        {clicks.map((k) => (
          <motion.span
            key={k}
            className={cls.ripple}
            initial={{ scale: 0.2, opacity: 0.7 }}
            animate={{ scale: 1.6, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            onAnimationComplete={() => setClicks((c) => c.filter((v) => v !== k))}
          />
        ))}
      </AnimatePresence>
      <motion.div animate={{ scale: pressed ? 0.82 : 1 }} transition={{ type: "spring", stiffness: 700, damping: 30 }}>
        <Pointer />
      </motion.div>
    </motion.div>
  );

  return { x, y, moveTo, moveToEl, click, pointOf, setVisible, element };
}
