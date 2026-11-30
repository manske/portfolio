"use client";

// Data → Pods, looped: a pod is a big machine for heavier analysis, with Latch Data already
// mounted. It opens on the Data tab, where the pipeline's BAMs are; the 64-core "Mouse brain
// analysis" pod is started from the console, and JupyterLab's file browser opens on /ldata with the
// same BAMs in it. One command sorts all six at once, and back on the Data tab the results are
// there beside their inputs.
//
// The mount (wiki.latch.bio/pods/mount-data, "Accessing Latch Data in Pod using Latch Data FUSE"):
// every new pod has Latch Data FUSE by default, at /ldata, reachable from JupyterLab's file
// browser. It mirrors Latch Data rather than downloading it: a folder's listing is fetched the
// first time it's opened, then cached until the pod shuts down. Files written under /ldata appear
// in Latch Data on the console. Workspace admins can turn the mount off (console PodAbout,
// Security Settings, "Automount LData Fuse").
// Simplified: the wiki notes FUSE writes are much slower than `latch cp`, and recommends writing
// large outputs to the pod's own disk and copying them with `latch cp`. Here samtools writes
// straight to /ldata, which is supported, so the command shows one idea: the results land in Data.
//
// Choreography (one lead per beat; the console's and JupyterLab's chrome never move):
//   data     the Data tab: the cursor clicks "nf-core rnaseq outputs" and its column opens on the
//            six BAMs the pipeline wrote; then it clicks Pods in the nav rail
//   start    the cursor clicks Start; the card steps through the console's start-up events
//            (appCard/podStatus.ts ruleMap: Scaling up Resources, as a machine this size needs
//            new capacity, → Resources Assigned → Pulling Image → Starting Container) to Running
//   open     the Jupyter button enables; click, and JupyterLab comes up over the frame on /ldata,
//            the workspace's folders already in place, two terminals docked (a shell, htop)
//   browse   double-click "nf-core rnaseq outputs": the same six BAMs, mirrored, not downloaded
//   type     `time parallel -j 6 samtools sort -n -@ 10 …` types in: name-sort every BAM, six
//            jobs at once on 10 threads each (60 of the 64 cores)
//   run      htop's cores climb and stay near full, one samtools row per job at ~1,000% CPU,
//            ldata-fuse busy reading the mount
//   land     the jobs finish one by one: each prints samtools's merge line, drops out of htop,
//            and its .namesorted.bam lands in the file browser right under its input
//   done     `time` prints its summary (real 4m12s, user 237m: the work spread across the cores)
//   back     JupyterLab closes back to the console (the reverse of opening); the cursor clicks
//            Data in the nav rail (it goes to the workspace's root, as the console's does), then
//            the outputs folder: the six .namesorted.bam files are in Data now, beside their inputs
//   loop     the folder's column fades away to the root, the loop's first frame (the same page)
// Design change (Nathan, 2026-11-27): this loop replaces the notebook read of mouse_brain.h5ad,
// to show what a pod is for (compute) rather than only that the data is there; it opens with the
// pod starting so the data is visibly there the moment the machine is.
// Runs only while on screen. With reduced motion it rests on the six jobs running.

import * as React from "react";

import { ConsoleRoot } from "../../ConsoleRoot";
import { OUTPUTS_FOLDER, OUTPUTS_ITEMS, ROOT_ITEMS, SAMPLES } from "../../demo";
import { CollapsedSidebar, DataButtonBar } from "../../screens/DataScreen";
import { DataTree, type Node } from "../../screens/data/DataTree";
import { JupyterScreen, type JupyterScreenProps } from "../../screens/JupyterScreen";
import { PodsScreen } from "../../screens/PodsScreen";
import type { PodCardProps, PodStatus } from "../../screens/pods/PodCard";
import { Caret, Htop, Prompt, TerminalPanes, THREADS } from "../../screens/pods/Terminals";
import { AppShell } from "../../shell/AppShell";
import { PageHeader } from "../../shell/PageHeader";
import page from "../../vendor/pages/LatchData/index.module.css";
import p from "../pods.module.css";
import a from "./dataPods.module.css";

const W = 1280;
const H = 800;

const ALL = SAMPLES.map((x) => x.id);
const namesorted = (id: string) => `${id}.namesorted.bam`;
/** The order the jobs finish in (their inputs differ in size), and when, after Enter. */
const FINISH: { id: string; after: number }[] = [
  { id: "MB_thalamus_rep2", after: 3400 },
  { id: "MB_cortex_rep1", after: 3850 },
  { id: "MB_hippocampus_rep2", after: 4250 },
  { id: "MB_cortex_rep2", after: 4600 },
  { id: "MB_thalamus_rep1", after: 5000 },
  { id: "MB_hippocampus_rep1", after: 5450 },
];

const CWD = `/ldata/${OUTPUTS_FOLDER}`;
const COMMAND = `time parallel -j ${ALL.length} samtools sort -n -@ ${THREADS} -o {= s/markdup.sorted/namesorted/ =} {} ::: *.markdup.sorted.bam`;
const KEY = 16;
const PRESS = 110;
/** The second press of a double-click, after the first. */
const DOUBLE = 170;

/** Beat times (ms from the start of a loop). The cursor takes 650ms to travel. */
const T = (() => {
  const enter = 9600 + COMMAND.length * KEY + 250;
  const last = enter + FINISH[FINISH.length - 1].after;
  const close = last + 1900;
  return {
    cursorIn: 300,
    toOutputs: 400,
    clickOutputs: 1100,
    toPods: 2100,
    clickPods: 2800,
    toStart: 3000,
    clickStart: 3700,
    scaling: 4100,
    toJupyter: 4200,
    assigned: 4700,
    pulling: 5250,
    container: 5800,
    running: 6350,
    appsReady: 6850,
    clickJupyter: 7300,
    open: 7450,
    toFolder: 7950,
    clickFolder: 8650,
    browse: 8650 + DOUBLE + PRESS + 60,
    cursorOut: 9150,
    type: 9600,
    enter,
    busy: enter + 700,
    done: last + 300,
    close,
    toData: close + 150,
    clickData: close + 850,
    toOutputsAgain: close + 1150,
    clickOutputsAgain: close + 1850,
    cursorOutAgain: close + 2500,
    reset: close + 4600,
    swap: close + 5000,
    loop: close + 5100,
  } as const;
})();

/** The console's start-up events (components/appCard/podStatus.ts ruleMap), a few of them. */
const EVENTS = {
  scaling: { label: "Scaling up Resources", progress: 0.2 },
  assigned: { label: "Resources Assigned", progress: 0.4 },
  pulling: { label: "Pulling Image", progress: 0.6 },
  container: { label: "Starting Container", progress: 0.9 },
} satisfies Record<string, NonNullable<PodCardProps["startup"]>>;

const START = "#start-pod-pod-0";
const JUPYTER = "#pod-0 [data-v=pod-apps] a";
const FOLDER = `[data-jp-item="${OUTPUTS_FOLDER}"]`;
const NAV_DATA = `[data-v="nav-data"]`;
const NAV_PODS = `[data-v="nav-pods"]`;
/** The outputs folder's row in the Data tree (DataTree's selector class). */
const DATA_FOLDER = `.selector-${OUTPUTS_FOLDER.replaceAll(" ", "")}-integration-test`;

type Target = "start" | "jupyter";
type Phase = "ready" | "typing" | "running" | "done";
type State = {
  /** The console page under JupyterLab. */
  section: "data" | "pods";
  /** The Data tab: the outputs folder selected, its column open. */
  folderOpen: boolean;
  page: "pods" | "jupyter";
  status: PodStatus;
  startup?: PodCardProps["startup"];
  requesting: boolean;
  appsReady: boolean;
  hover?: Target;
  press?: Target;
  cursor: [number, number];
  cursorShown: boolean;
  pressed: boolean;
  dir: "ldata" | "outputs";
  selected: string | null;
  phase: Phase;
  typed: number;
  ramp: boolean;
  /** How many jobs have finished, in FINISH order. */
  finished: number;
  /** The loop's crossfade: a copy of the first frame fades in over the console. */
  curtain: boolean;
};
const INITIAL: State = {
  section: "data",
  folderOpen: false,
  page: "pods",
  status: "STOPPED",
  // Spelled out, so spreading INITIAL (the loop's reset) clears them too.
  startup: undefined,
  hover: undefined,
  press: undefined,
  requesting: false,
  appsReady: false,
  cursor: [860, 560],
  cursorShown: false,
  pressed: false,
  dir: "ldata",
  selected: null,
  phase: "ready",
  typed: 0,
  ramp: false,
  finished: 0,
  curtain: false,
};
const FINAL: State = {
  ...INITIAL,
  section: "pods",
  page: "jupyter",
  status: "RUNNING",
  appsReady: true,
  dir: "outputs",
  phase: "running",
  typed: COMMAND.length,
};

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
    <path d="M2 1.5v16.2l4.3-4.1 2.9 6.6 2.7-1.2-2.8-6.4h6z" fill="#111" stroke="#fff" strokeWidth="1.3" strokeLinejoin="round" />
  </svg>
);

/** The Data tab (console pages/LatchData, the info sidebar collapsed): the workspace's root, and
 *  once the outputs folder is selected, its column, with the sorted BAMs once they're written. */
function DataPage({ open, finished }: { open: boolean; finished: number }) {
  const root: Node[] = ROOT_ITEMS.map((x) => {
    const on = open && x.name === OUTPUTS_FOLDER;
    return { name: x.name, kind: x.kind, selected: on, final: on };
  });
  const files = [
    ...OUTPUTS_ITEMS.filter((x) => x.kind === "file").map((x) => x.name),
    ...FINISH.slice(0, finished).map((f) => namesorted(f.id)),
  ].sort((x, y) => x.localeCompare(y));
  const outputs: Node[] = [
    ...OUTPUTS_ITEMS.filter((x) => x.kind === "folder").map((x) => ({ name: x.name, kind: "folder" as const })),
    ...files.map((name) => ({ name, kind: "file" as const })),
  ];
  return (
    <AppShell active="data">
      <div className={page["container"]}>
        <div className={page["work-area"]}>
          <PageHeader title="Data" actions={<DataButtonBar />} />
          <div className={page["fs-container"]}>
            <DataTree columns={open ? [root, outputs] : [root]} className={page["fs"]} />
          </div>
        </div>
        <CollapsedSidebar />
      </div>
    </AppShell>
  );
}

/** The shell: the command typing in, then a merge line per finished job (parallel prints each
 *  job's output when it ends), then `time`'s summary and a fresh prompt. */
function Shell({ s }: { s: State }) {
  const ran = s.phase === "running" || s.phase === "done";
  return (
    <>
      <Prompt cwd={CWD} />
      {COMMAND.slice(0, s.typed)}
      {!ran && <Caret />}
      {ran && "\n"}
      {FINISH.slice(0, s.finished).map((f) => (
        <React.Fragment key={f.id}>{"[bam_sort_core] merging from 20 files and 10 in-memory blocks...\n"}</React.Fragment>
      ))}
      {s.phase === "running" && <Caret />}
      {s.phase === "done" && (
        <>
          {"\nreal    4m12.538s\nuser    237m41.902s\nsys     6m03.117s\n"}
          <Prompt cwd={CWD} />
          <Caret />
        </>
      )}
    </>
  );
}

function jupyterProps(s: State, still: boolean): JupyterScreenProps {
  const done = new Set(FINISH.slice(0, s.finished).map((f) => f.id));
  const jobs = s.phase === "running" ? ALL.filter((id) => !done.has(id)) : [];
  return {
    dir: s.dir,
    // Wide enough that an input and its sorted copy don't truncate to the same name.
    browserWidth: 330,
    selected: s.selected,
    terminals: 2,
    extraFiles: [...done].map((id) => ({ name: namesorted(id), modified: "seconds ago" })),
    main: <TerminalPanes top={<Shell s={s} />} bottom={<Htop jobs={jobs} all={ALL} ramp={s.ramp} still={still} />} />,
  };
}

export function DataPodsAnimation({ className }: { className?: string }) {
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
    /** Points the cursor at an element: a little below-right of a button's centre (so its icon
     *  stays in view), or on a file row's name (`name` px in from the row's left). */
    const moveTo = (sel: string, name?: number) => {
      const b = box(sel);
      if (b == null) return;
      set({ cursor: name != null ? [Math.round(b.x + name), Math.round(b.y + b.h / 2 + 3)] : [Math.round(b.x + b.w / 2 + 4), Math.round(b.y + b.h / 2 + 4)] });
    };
    const click = (ms: number, target: Target | undefined, then: Partial<State>) => {
      at(ms, () => set({ pressed: true, press: target }));
      at(ms + PRESS, () => set({ pressed: false, press: undefined, ...then }));
    };
    const cycle = () => {
      // The Data tab: the pipeline's outputs, then over to Pods.
      at(T.cursorIn, () => set({ cursorShown: true }));
      at(T.toOutputs, () => moveTo(DATA_FOLDER, 90));
      click(T.clickOutputs, undefined, { folderOpen: true });
      at(T.toPods, () => moveTo(NAV_PODS));
      click(T.clickPods, undefined, { section: "pods" });
      // Start the pod.
      at(T.toStart, () => moveTo(START));
      at(T.toStart + 650, () => set({ hover: "start" }));
      click(T.clickStart, "start", { requesting: true });
      at(T.scaling, () => set({ requesting: false, status: "STARTING", hover: undefined, startup: EVENTS.scaling }));
      at(T.toJupyter, () => moveTo(JUPYTER));
      at(T.toJupyter + 650, () => set({ hover: "jupyter" }));
      at(T.assigned, () => set({ startup: EVENTS.assigned }));
      at(T.pulling, () => set({ startup: EVENTS.pulling }));
      at(T.container, () => set({ startup: EVENTS.container }));
      at(T.running, () => set({ status: "RUNNING", startup: undefined }));
      // JupyterLab answers its health check: the Jupyter button enables. Open it.
      at(T.appsReady, () => set({ appsReady: true }));
      click(T.clickJupyter, "jupyter", {});
      at(T.open, () => set({ page: "jupyter", hover: undefined }));
      // Into the pipeline's outputs: a click selects the folder, the second opens it.
      at(T.toFolder, () => moveTo(FOLDER, 90));
      click(T.clickFolder, undefined, { selected: OUTPUTS_FOLDER });
      click(T.clickFolder + DOUBLE, undefined, {});
      at(T.browse, () => set({ dir: "outputs", selected: null }));
      at(T.cursorOut, () => set({ cursorShown: false }));
      // Type the command, a key every 16ms.
      for (let i = 1; i <= COMMAND.length; i++) at(T.type + i * KEY, () => set({ phase: "typing", typed: i }));
      // Run it: six jobs, the cores climb, then hold near full.
      at(T.enter, () => set({ phase: "running", ramp: true }));
      at(T.busy, () => set({ ramp: false }));
      // The jobs finish one by one, each result landing under its input.
      FINISH.forEach((f, i) => at(T.enter + f.after, () => set({ finished: i + 1 })));
      at(T.done, () => set({ phase: "done" }));
      // Close JupyterLab back to the console, then over to Data: the results are there.
      at(T.close, () => set({ page: "pods" }));
      at(T.toData, () => {
        set({ cursorShown: true });
        moveTo(NAV_DATA);
      });
      click(T.clickData, undefined, { section: "data", folderOpen: false });
      at(T.toOutputsAgain, () => moveTo(DATA_FOLDER, 90));
      click(T.clickOutputsAgain, undefined, { folderOpen: true });
      at(T.cursorOutAgain, () => set({ cursorShown: false }));
      // Fade to the root (the loop's first frame); everything resets under the curtain.
      at(T.reset, () => set({ curtain: true }));
      at(T.swap, () => set({ ...INITIAL, curtain: true }));
      at(T.loop, () => {
        timers = [];
        set({ curtain: false });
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

  const [cx, cy] = s.cursor;
  const card = { requesting: s.requesting, appsReady: s.appsReady, cardHover: s.hover != null, hover: s.hover, press: s.press };

  return (
    <ConsoleRoot width={W} height={H} className={className}>
      <div ref={frame} className={`${p.frame} ${a.frame}`} data-press={s.press}>
        {s.section === "data" ? (
          <DataPage open={s.folderOpen} finished={s.finished} />
        ) : (
          <PodsScreen statuses={[s.status]} startup={s.startup} cards={[card]} sidebarOpen />
        )}
        <div className={`${p.layerJupyter} ${a.jupyter}`} data-on={String(s.page === "jupyter")}>
          <JupyterScreen {...jupyterProps(s, reduced)} />
        </div>
        <div
          className={p.cursor}
          data-shown={String(s.cursorShown)}
          data-pressed={String(s.pressed)}
          style={{ transform: `translate(${cx - 2}px, ${cy - 1}px)` }}
          aria-hidden
        >
          <Pointer />
        </div>
        <div className={a.curtain} data-on={String(s.curtain)} aria-hidden>
          <DataPage open={false} finished={0} />
        </div>
      </div>
    </ConsoleRoot>
  );
}
