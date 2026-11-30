"use client";

// Pods → JupyterLab, looped: the "Mouse brain analysis" pod is started from its card, the card
// steps through the console's start-up states (Dormant → Starting → the pod's start-up events →
// Running), and once the pod's apps answer their health checks its Jupyter button opens
// JupyterLab in a new tab.
//
// Choreography (one lead per beat; the shell never moves):
//   start    the cursor goes to Start; its tooltip ("Start (up to 5m)") comes up; click, and the
//            button spins while the request is in flight (appCard isStartingRequestInProgress)
//   starting the card turns Starting (amber dot, progress ring with the stop square); the cursor
//            moves to the still-disabled Jupyter button ("Jupyter Labs starting") and waits while
//            the status line steps through the console's start-up events and the ring fills
//   running  green dot, Running, the Stop button; a beat later the pod's apps answer their health
//            checks and the Jupyter button enables ("Open Jupyter Labs")
//   open     click; JupyterLab comes up over the whole frame (it opens in a new tab, so it covers
//            the console's nav too)
//   hold     ~3.5s on JupyterLab, then crossfade back to the dormant pod
// Design change (Nathan, 2026-11-27): the pod is selected and its info sidebar is open, its
// status bean and action (Start Pod → Cancel Pod Startup → Stop Pod) following the card.
// Runs only while on screen. With reduced motion it rests on JupyterLab.

import * as React from "react";

import { ConsoleRoot } from "../ConsoleRoot";
import { JupyterScreen } from "../screens/JupyterScreen";
import { PodsScreen, type PodCardAnim } from "../screens/PodsScreen";
import type { PodCardProps, PodStatus } from "../screens/pods/PodCard";
import a from "./pods.module.css";

const W = 1280;
const H = 800;

/** Beat times (ms from the start of a loop). The cursor takes 650ms to travel. */
const T = {
  cursorIn: 400,
  toStart: 500,
  hoverStart: 1110,
  clickStart: 1750,
  starting: 2250,
  toJupyter: 2400,
  hoverJupyter: 3010,
  scheduling: 3300,
  pulling: 3950,
  container: 4600,
  running: 5250,
  appsReady: 5900,
  clickJupyter: 6450,
  open: 6600,
  reset: 10200,
  back: 10300,
  loop: 11000,
} as const;
const PRESS = 110;

const CURSOR_START: [number, number] = [860, 560];

/** The console's start-up events (components/appCard/podStatus.ts ruleMap), a few of them. */
const EVENTS: Record<"scheduling" | "pulling" | "container", NonNullable<PodCardProps["startup"]>> = {
  scheduling: { label: "Scheduling", progress: 0.3 },
  pulling: { label: "Pulling Image", progress: 0.6 },
  container: { label: "Starting Container", progress: 0.9 },
};

const START = "#start-pod-pod-0";
const JUPYTER = "#pod-0 [data-v=pod-apps] a";

type Target = "start" | "jupyter";
type State = {
  status: PodStatus;
  startup?: PodCardProps["startup"];
  requesting: boolean;
  appsReady: boolean;
  page: "pods" | "jupyter";
  cursor: [number, number];
  cursorShown: boolean;
  pressed: boolean;
  /** The button under the pointer (its :hover look and tooltip), and the one being pressed. */
  hover?: Target;
  press?: Target;
  cardHover: boolean;
  /** Where the hovered button's tooltip sits: its bottom-centre, in frame px. */
  tipAt?: [number, number];
};
const INITIAL: State = {
  status: "STOPPED",
  // Spelled out, so spreading INITIAL (the loop's reset) clears them too.
  startup: undefined,
  hover: undefined,
  press: undefined,
  tipAt: undefined,
  requesting: false,
  appsReady: false,
  page: "pods",
  cursor: CURSOR_START,
  cursorShown: false,
  pressed: false,
  cardHover: false,
};
const FINAL: State = { ...INITIAL, status: "RUNNING", appsReady: true, page: "jupyter" };

/** The tooltips' text (appCard actionIcons and podControls jupyterMessage). */
function tipText(s: State) {
  if (s.hover === "start") return "Start (up to 5m)";
  if (s.hover === "jupyter") return s.status === "RUNNING" && s.appsReady ? "Open Jupyter Labs" : "Jupyter Labs starting";
  return undefined;
}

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

/** components/tooltip (dark, sm, below its button): arrow, body, the console's fade-in. */
function Tooltip({ at, text }: { at: [number, number]; text: string }) {
  return (
    <div className={a.tipAnchor} style={{ left: at[0], top: at[1] }} aria-hidden>
      <div className={a.tip}>
        <div className={a.tipArrow} />
        <div className={a.tipBody}>
          <p>{text}</p>
        </div>
      </div>
    </div>
  );
}

export function PodsAnimation({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  const [s, setS] = React.useState<State>(INITIAL);
  const frame = React.useRef<HTMLDivElement>(null);
  /** An element's box, in the frame's own 1280×800 px (whatever scale it's shown at). */
  const box = React.useCallback((sel: string) => {
    const el = frame.current;
    const t = el?.querySelector(sel);
    if (el == null || t == null) return null;
    const f = el.getBoundingClientRect();
    const k = f.width / W || 1;
    const r = t.getBoundingClientRect();
    return { x: (r.left - f.left) / k, y: (r.top - f.top) / k, w: r.width / k, h: r.height / k };
  }, []);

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
    const at = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
    const set = (patch: Partial<State>) => setS((x) => ({ ...x, ...patch }));
    /** Points the cursor at a button, a little below-right of its centre so its icon stays in
     *  view (the Start icon turns spinner → progress ring; the Jupyter one enables). */
    const moveTo = (sel: string) => {
      const b = box(sel);
      if (b != null) set({ cursor: [Math.round(b.x + b.w / 2 + 4), Math.round(b.y + b.h / 2 + 4)] });
    };
    /** The pointer arrives over a button: its hover look and its tooltip. */
    const hover = (target: Target, sel: string) => {
      const b = box(sel);
      // components/tooltip: placement bottom, offset = arrow size (6) × √2.
      if (b != null) set({ hover: target, cardHover: true, tipAt: [b.x + b.w / 2, b.y + b.h + 6 * Math.SQRT2] });
    };
    const click = (ms: number, target: Target, then: Partial<State>) => {
      at(ms, () => set({ pressed: true, press: target }));
      at(ms + PRESS, () => set({ pressed: false, press: undefined, ...then }));
    };
    const cycle = () => {
      at(T.cursorIn, () => set({ cursorShown: true }));
      // Start the pod.
      at(T.toStart, () => moveTo(START));
      at(T.hoverStart, () => hover("start", START));
      click(T.clickStart, "start", { requesting: true });
      // The request lands: the pod is Starting. The Start button (and its tooltip) give way to
      // the progress ring; the pointer goes to wait on the Jupyter button.
      at(T.starting, () => set({ requesting: false, status: "STARTING", hover: undefined, tipAt: undefined }));
      at(T.toJupyter, () => moveTo(JUPYTER));
      at(T.hoverJupyter, () => hover("jupyter", JUPYTER));
      at(T.scheduling, () => set({ startup: EVENTS.scheduling }));
      at(T.pulling, () => set({ startup: EVENTS.pulling }));
      at(T.container, () => set({ startup: EVENTS.container }));
      at(T.running, () => set({ status: "RUNNING", startup: undefined }));
      // JupyterLab answers its health check: the Jupyter button enables. Open it.
      at(T.appsReady, () => set({ appsReady: true }));
      click(T.clickJupyter, "jupyter", {});
      at(T.open, () => set({ page: "jupyter", cursorShown: false }));
      // Under JupyterLab, put the pod back to sleep; then crossfade back to it.
      at(T.reset, () => set({ ...INITIAL, page: "jupyter" }));
      at(T.back, () => set({ page: "pods" }));
      at(T.loop, () => {
        timers = [];
        cycle();
      });
    };
    const io = new IntersectionObserver(
      ([e]) => {
        clear();
        setS(INITIAL);
        if (e.isIntersecting) cycle();
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clear();
    };
  }, [reduced, box]);

  const card: PodCardAnim = {
    requesting: s.requesting,
    appsReady: s.appsReady,
    cardHover: s.cardHover,
    hover: s.hover,
    press: s.press,
  };
  const text = tipText(s);
  const [cx, cy] = s.cursor;

  return (
    <ConsoleRoot width={W} height={H} className={className}>
      <div ref={frame} className={a.frame} data-press={s.press} data-anim-status={s.status} data-page={s.page}>
        <PodsScreen statuses={[s.status]} startup={s.startup} cards={[card]} sidebarOpen />
        {s.tipAt != null && text != null && <Tooltip key={s.hover} at={s.tipAt} text={text} />}
        <div className={a.layerJupyter} data-on={String(s.page === "jupyter")}>
          <JupyterScreen />
        </div>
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
