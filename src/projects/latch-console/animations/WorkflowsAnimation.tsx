"use client";

// Workflows, looped: nf-core/rnaseq's launch form opens with an empty samplesheet, so the console
// flags it (the sheet's "Required", the run row's warn flag, "Errors in row 1" by Launch). The
// cursor imports the samples from the Registry; the rows arrive and the errors clear. The cursor
// comes to rest on Launch (hover, no launch).
//
// Choreography (one lead per beat; the shell never moves):
//   read     the invalid form holds a moment
//   import   the cursor opens Import Rows and picks From Registry (the table picker is cut)
//   arrive   the sheet opens to its rows as one block, the content below makes room (transform
//            and clip only); the errors clear with it (support)
//   review   the form glides down (scrolled for the viewer, who can't) past Reference Genome
//            and Alignment to the Output Directory
//   rest     the cursor travels to Launch and hovers
//   hold     ~3.6s on the finished form, then crossfade back to the start
// Runs only while on screen. With reduced motion it rests on the finished form.
//
// As in the console, Launch stays enabled throughout: with errors it would ask "Parameter
// Errors… launch anyway?" on click (it's disabled only with no runs). The clearing errors carry
// the beat.

import * as React from "react";

import { ConsoleRoot } from "../ConsoleRoot";
import { WorkflowsScreen, type WorkflowsAnimState } from "../screens/WorkflowsScreen";
import { glideScroll, scrollTopToReveal } from "./scroll";
import a from "./workflows.module.css";

const W = 1280;
const H = 800;
const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

/** Beat times (ms from the start of a loop). The cursor takes 650ms to travel. */
const T = {
  cursorIn: 900,
  toImport: 1000,
  clickImport: 1750,
  toRegistry: 2150,
  clickRegistry: 2900,
  arrive: 3050,
  /** Once the rows have landed, the form glides down through the rest of the run's parameters
   *  (Reference Genome, Alignment) to the Output Directory, as a user checks it before launching. */
  review: 3700,
  toLaunch: 5000,
  reset: 9300,
  back: 9650,
  show: 9700,
  loop: 10300,
} as const;
const TRAVEL = 650;
const PRESS = 110;
/** The sheet opening to its rows (and everything below making room). */
const ARRIVE = 480;

const CURSOR_START: [number, number] = [860, 640];

type State = WorkflowsAnimState & {
  cursor: [number, number];
  cursorShown: boolean;
  pressed: boolean;
  /** The dropdown row being pressed (the console's option-row :active scale). */
  pressRow: boolean;
  /** The page is faded out for the loop's reset. */
  fading: boolean;
};
const INITIAL: State = {
  filled: false,
  importOpen: false,
  registryHover: false,
  launchReady: true,
  launchHover: false,
  launchLit: false,
  cursor: CURSOR_START,
  cursorShown: false,
  pressed: false,
  pressRow: false,
  fading: false,
};
const FINAL: State = { ...INITIAL, filled: true, launchReady: true };

type Box = { top: number; bottom: number };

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

export function WorkflowsAnimation({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  const [s, setS] = React.useState<State>(INITIAL);
  const frame = React.useRef<HTMLDivElement>(null);
  const anims = React.useRef<Animation[]>([]);
  /** The sheet and the content below it just before the rows arrive (for the FLIP). */
  const before = React.useRef<{ sheet: Box; below: Box } | null>(null);

  /** An element's box, in the frame's own 1280×800 px (whatever scale it's shown at). */
  const box = React.useCallback((sel: string): (Box & { left: number; width: number; height: number }) | null => {
    const el = frame.current;
    const t = el?.querySelector(sel);
    if (el == null || t == null) return null;
    const f = el.getBoundingClientRect();
    const k = f.width / W || 1;
    const r = t.getBoundingClientRect();
    return {
      top: (r.top - f.top) / k,
      bottom: (r.bottom - f.top) / k,
      left: (r.left - f.left) / k,
      width: r.width / k,
      height: r.height / k,
    };
  }, []);
  /** A point on an element, in frame px. */
  const point = React.useCallback(
    (sel: string, fx = 0.5, fy = 0.5, dx = 0, dy = 0): [number, number] | null => {
      const b = box(sel);
      if (b == null) return null;
      return [Math.round(b.left + b.width * fx + dx), Math.round(b.top + b.height * fy + dy)];
    },
    [box],
  );

  // The rows arrive: the sheet opens from its empty height to its rows (clip), the rows fade in
  // as one block, and everything below slides down to make room (transform), all on one curve.
  React.useLayoutEffect(() => {
    const was = before.current;
    const el = frame.current;
    if (!s.filled || was == null || el == null) return;
    before.current = null;
    const sheet = box("[data-anim=sheet]");
    const below = box("[data-anim=below]");
    if (sheet == null || below == null) return;
    const grow = sheet.bottom - was.sheet.bottom;
    const dy = below.top - was.below.top;
    const opts = { duration: ARRIVE, easing: EASE_OUT, fill: "backwards" as const };
    const list: Animation[] = [];
    const q = (sel: string) => [...el.querySelectorAll<HTMLElement>(sel)];
    q("[data-anim=sheet]").forEach((x) =>
      list.push(
        x.animate([{ clipPath: `inset(0 0 ${grow}px 0 round 3px)` }, { clipPath: "inset(0 0 0 0 round 3px)" }], opts),
      ),
    );
    q("[data-anim=sheet-rows]").forEach((x) =>
      list.push(x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: EASE_OUT, fill: "backwards" })),
    );
    // The Samples card grows with its sheet (its shadow stays: the clip only trims the bottom).
    q("[data-anim=samples-card]").forEach((x) =>
      list.push(
        x.animate([{ clipPath: `inset(-16px -16px ${dy}px -16px)` }, { clipPath: "inset(-16px -16px 0px -16px)" }], opts),
      ),
    );
    q("[data-anim=below]").forEach((x) =>
      list.push(x.animate([{ transform: `translateY(${-dy}px)` }, { transform: "none" }], opts)),
    );
    anims.current = list;
  }, [s.filled, box]);

  // The loop, only while the frame is on screen.
  React.useEffect(() => {
    if (reduced) {
      setS(FINAL);
      return;
    }
    const el = frame.current;
    if (el == null) return;
    let timers: number[] = [];
    const clear = () => {
      timers.forEach((t) => window.clearTimeout(t));
      timers = [];
    };
    let stopScroll = () => {};
    /** The launch form's scrolling pane (pages/WorkflowParams .work-area). */
    const scroller = () => el.querySelector<HTMLElement>('[class*="WorkflowParams_work-area"]');
    const cancelAnims = () => {
      anims.current.forEach((x) => x.cancel());
      anims.current = [];
      before.current = null;
      stopScroll();
      const sc = scroller();
      if (sc != null) sc.scrollTop = 0;
    };
    const at = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
    const set = (patch: Partial<State>) => setS((x) => ({ ...x, ...patch }));
    const moveTo = (sel: string, fx?: number, fy?: number, dx?: number, dy?: number) => {
      const p = point(sel, fx, fy, dx, dy);
      if (p != null) set({ cursor: p });
    };
    const click = (ms: number, then: Partial<State>, extra?: Partial<State>) => {
      at(ms, () => set({ pressed: true, ...extra }));
      at(ms + PRESS, () => set({ pressed: false, ...then }));
    };
    const cycle = () => {
      at(T.cursorIn, () => set({ cursorShown: true }));
      // Import Rows → From Registry.
      at(T.toImport, () => moveTo("[data-anim=import-rows]", 0.45, 0.55));
      click(T.clickImport, { importOpen: true });
      at(T.toRegistry, () => moveTo("[data-anim=from-registry]", 0, 0.5, 72));
      at(T.toRegistry + TRAVEL - 60, () => set({ registryHover: true }));
      click(T.clickRegistry, { importOpen: false, pressRow: false }, { pressRow: true });
      // The rows arrive (and the errors clear with them).
      at(T.arrive, () => {
        const sheet = box("[data-anim=sheet]");
        const below = box("[data-anim=below]");
        before.current = sheet != null && below != null ? { sheet, below } : null;
        set({ filled: true, registryHover: false });
      });
      // Review the rest of the form, down to the Output Directory.
      at(T.review, () => {
        const sc = scroller();
        const out = el.querySelector<HTMLElement>("[data-v=output-label]")?.closest<HTMLElement>("[data-anim=below]");
        if (sc != null && out != null) stopScroll = glideScroll(sc, scrollTopToReveal(sc, out, 16), 1100);
      });
      // The cursor comes to rest on Launch.
      at(T.toLaunch, () => moveTo("[data-testid=v-launch]", 0.6, 0.6));
      at(T.toLaunch + TRAVEL - 60, () => set({ launchHover: true }));
      // Crossfade back to the start.
      at(T.reset, () => set({ fading: true, cursorShown: false }));
      at(T.back, () => {
        cancelAnims();
        setS({ ...INITIAL, fading: true });
      });
      at(T.show, () => set({ fading: false }));
      at(T.loop, () => {
        timers = [];
        cycle();
      });
    };
    const io = new IntersectionObserver(
      ([e]) => {
        clear();
        cancelAnims();
        setS(INITIAL);
        if (e.isIntersecting) cycle();
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clear();
      cancelAnims();
    };
  }, [reduced, point, box]);

  const [cx, cy] = s.cursor;
  return (
    <ConsoleRoot width={W} height={H} className={className}>
      <div
        ref={frame}
        className={a.frame}
        data-fading={String(s.fading)}
        data-press-row={String(s.pressRow)}
        data-filled={String(s.filled)}
      >
        {/* Design change (Nathan, 2026-11-28): the workflow's info sidebar open, as on the Data screen. */}
        <WorkflowsScreen anim={s} infoOpen />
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
