"use client";

// Two JupyterLab terminals docked one above the other in the main area (a split dock, each panel
// with its own tab bar), for the Data → Pods loop: a shell above and htop below. JupyterLab's
// terminal is xterm.js in the light theme (white, black text, the code font); htop is drawn as
// styled text in its default colour scheme, and redraws in steps as the real tool refreshes. htop
// shows however many `samtools sort` jobs GNU parallel has running, each on 10 threads.

import * as Icon from "lucide-react";
import * as React from "react";

import cls from "./jupyter.module.css";
import t from "./terminal.module.css";

export const CORES = 64;
const MEM_TOTAL = "251G"; // what htop shows for a 256 GiB pod

/** A dock panel: its tab bar (one terminal tab) over its content. */
function Panel({ title, children, grow }: { title: string; children: React.ReactNode; grow: number }) {
  // Like xterm.js, keep the newest line in view: once output outgrows the pane, it scrolls up.
  const term = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const el = term.current;
    if (el != null) el.scrollTop = el.scrollHeight;
  });
  return (
    <div className={t.panel} style={{ flexGrow: grow }}>
      <div className={cls["dock-tabs"]}>
        <div className={cls["dock-tab"]}>
          <Icon.SquareTerminal className={cls["ico-sm"]} />
          <span className={cls["item-name"]}>{title}</span>
          <Icon.X className={`${cls["ico-sm"]} ${cls["close"]}`} />
        </div>
      </div>
      <div ref={term} className={t.term}>
        {children}
      </div>
    </div>
  );
}

export function TerminalPanes({ top, bottom }: { top: React.ReactNode; bottom: React.ReactNode }) {
  return (
    <div className={`${cls["main"]} ${t.split}`}>
      <Panel title="Terminal 1" grow={3}>
        {top}
      </Panel>
      <Panel title="Terminal 2" grow={7}>
        {bottom}
      </Panel>
    </div>
  );
}

/** The shell prompt: user@host in green, the working directory in blue (a common bashrc). */
export const Prompt = ({ cwd = "/ldata" }: { cwd?: string }) => (
  <>
    <span className={t.user}>root@pod-50213</span>:<span className={t.path}>{cwd}</span>#{" "}
  </>
);

export const Caret = () => <span className={t.caret} aria-hidden />;

// >>> htop

/** Threads per `samtools sort` job (its -@), so each running job keeps about this many cores busy. */
export const THREADS = 10;
/** samtools sort's default memory per thread (-m 768M), so a job holds about THREADS × this. */
const GB_PER_JOB = (THREADS * 768) / 1024;

/** Deterministic jitter in [0, 1) for core i at refresh tick n. */
const noise = (i: number, n: number) => {
  const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** The order cores pick up work in: scattered, as the scheduler spreads threads, not top-down. */
const CORE_RANK = (() => {
  const order = Array.from({ length: CORES }, (_, i) => i).sort((a, b) => noise(a, 999) - noise(b, 999));
  const rank: number[] = [];
  order.forEach((core, r) => (rank[core] = r));
  return rank;
})();

function corePct(busyCores: number, ramp: boolean, i: number, n: number) {
  const r = noise(i, n);
  if (CORE_RANK[i] >= busyCores) return r < 0.85 ? r * 2.4 : 2 + r * 4;
  if (ramp) return 50 + r * 40;
  return r < 0.08 ? 86 + r * 40 : 93 + r * 7;
}

const W_CPU = 24; // characters inside a CPU meter's brackets

function CpuMeter({ n, pct }: { n: number; pct: number }) {
  const label = `${pct.toFixed(1)}%`;
  const room = W_CPU - label.length;
  const filled = Math.round((Math.min(pct, 100) / 100) * room);
  // Mostly user time (green), a sliver of kernel time (red) on a busy core.
  const kernel = pct > 50 ? Math.max(1, Math.round(filled * 0.04)) : 0;
  return (
    <span className={t.meter}>
      <span className={t.num}>{String(n).padStart(3)}</span>
      <span className={t.bracket}>[</span>
      <span className={t.green}>{"|".repeat(filled - kernel)}</span>
      <span className={t.red}>{"|".repeat(kernel)}</span>
      {" ".repeat(room - filled)}
      <span className={t.dim}>{label}</span>
      <span className={t.bracket}>]</span>
    </span>
  );
}

function Bar({ label, frac, text, width }: { label: string; frac: number; text: string; width: number }) {
  const room = width - text.length;
  const filled = Math.round(frac * room);
  const blue = Math.round(filled * 0.06);
  return (
    <span className={t.meter}>
      <span className={t.num}>{label}</span>
      <span className={t.bracket}>[</span>
      <span className={t.green}>{"|".repeat(filled - blue)}</span>
      <span className={t.blue}>{"|".repeat(blue)}</span>
      {" ".repeat(room - filled)}
      <span className={t.dim}>{text}</span>
      <span className={t.bracket}>]</span>
    </span>
  );
}

type Proc = { pid: number; user: string; virt: string; res: string; shr: string; s: string; cpu: number; mem: number; time: string; cmd: string };

/** The sort job for one sample, as GNU parallel expands it. */
export const sortCommand = (sample: string) =>
  `samtools sort -n -@ ${THREADS} -o ${sample}.namesorted.bam ${sample}.markdup.sorted.bam`;

function procs(jobs: readonly string[], all: readonly string[], ramp: boolean, n: number): Proc[] {
  const busy = jobs.length > 0;
  const sorts: Proc[] = jobs.map((id) => {
    const k = all.indexOf(id);
    return {
      pid: 4212 + k * 3,
      user: "root",
      virt: "8956M",
      res: ramp ? "3.81G" : `${(GB_PER_JOB - 0.2 + noise(k, n) * 0.3).toFixed(2)}G`,
      shr: "4108",
      s: "R",
      cpu: ramp ? 480 + Math.round(noise(k, n) * 120) : 948 + Math.round(noise(k + 20, n) * 50),
      mem: ramp ? 1.5 : 3.0,
      time: ramp ? `${4 + k}:${String(10 + k * 7).padStart(2, "0")}.31` : `${33 + k * 2 + (n % 5)}:${String((n * 13 + k * 11) % 60).padStart(2, "0")}.06`,
      cmd: sortCommand(id),
    };
  });
  const rest: Proc[] = [
    {
      pid: 211,
      user: "root",
      virt: "2512M",
      res: "96.0M",
      shr: "12.3M",
      s: "S",
      cpu: busy ? jobs.length * 7 + Math.round(noise(7, n) * 9) : 0,
      mem: 0,
      time: busy ? "2:14.80" : "0:41.18",
      cmd: "ldata-fuse /ldata",
    },
    ...(busy
      ? [{ pid: 4205, user: "root", virt: "21516", res: "14336", shr: "5632", s: "S", cpu: 0.7, mem: 0, time: "0:00.48", cmd: `perl /usr/bin/parallel -j ${all.length} samtools sort -n -@ ${THREADS} -o {= s/markdup.sorted/namesorted/ =} {} ::: *.markdup.sorted.bam` }]
      : []),
    { pid: 87, user: "root", virt: "1094M", res: "142M", shr: "30.6M", s: "S", cpu: 0.7, mem: 0.1, time: "0:12.44", cmd: "jupyter-lab --no-browser --ip=0.0.0.0" },
    { pid: 4180, user: "root", virt: "9272", res: "5120", shr: "3584", s: "R", cpu: busy ? 1.3 : 0.4, mem: 0, time: "0:00.21", cmd: "htop" },
    { pid: 4127, user: "root", virt: "7232", res: "4096", shr: "3328", s: "S", cpu: 0, mem: 0, time: "0:00.02", cmd: "/bin/bash -l" },
    { pid: 1, user: "root", virt: "4344", res: "1536", shr: "1408", s: "S", cpu: 0, mem: 0, time: "0:00.09", cmd: "/sbin/tini -- start-pod" },
  ];
  // htop sorts by CPU%, busiest first.
  return [...sorts.sort((a, b) => b.cpu - a.cpu), ...rest];
}

const pad = (v: string | number, w: number) => String(v).padStart(w);

/** htop: 64 CPU meters in four columns, memory and swap, the task / load / uptime lines, the
 *  process list (busiest first, the top row selected) and the function-key bar. `jobs` are the
 *  samples whose sort is running (of `all`); `ramp` is the second after they start, threads still
 *  spinning up. It redraws on a ~0.8s tick while busy (htop's own refresh is 1.5s; quicker here
 *  so the loop reads). */
export function Htop({
  jobs = [],
  all = [],
  ramp = false,
  still = false,
}: {
  jobs?: readonly string[];
  all?: readonly string[];
  ramp?: boolean;
  still?: boolean;
}) {
  const busy = jobs.length > 0;
  const [n, setN] = React.useState(0);
  React.useEffect(() => {
    if (still) return;
    const id = window.setInterval(() => setN((x) => x + 1), busy ? 800 : 1500);
    return () => window.clearInterval(id);
  }, [busy, still]);

  const busyCores = Math.min(CORES, jobs.length * THREADS);
  const pcts = Array.from({ length: CORES }, (_, i) => corePct(busyCores, ramp, i, n));
  const avg = pcts.reduce((a, b) => a + b, 0) / CORES;
  const used = 3.42 + jobs.length * GB_PER_JOB * (ramp ? 0.5 : 1) + (busy ? noise(3, n) * 0.4 : 0);
  const memText = `${used.toFixed(busy ? 1 : 2)}G/${MEM_TOTAL}`;
  const l1 = busy ? busyCores * (ramp ? 0.35 : 0.9) + noise(5, n) * 3 : 0.08;
  const loadAvg = busy ? [l1, l1 * 0.55, l1 * 0.22] : [0.08, 0.11, 0.06];
  const rows = 16;

  return (
    <div className={t.htop}>
      <div className={t.cpus}>
        {[0, 1, 2, 3].map((c) => (
          <div key={c} className={t.cpuCol}>
            {Array.from({ length: rows }, (_, r) => {
              const i = c * rows + r;
              return <CpuMeter key={i} n={i + 1} pct={pcts[i]} />;
            })}
          </div>
        ))}
      </div>
      <div className={t.memRow}>
        <div className={t.half}>
          <Bar label="  Mem" frac={used / 251} text={memText} width={52} />
          <Bar label="  Swp" frac={0} text="0K/8.00G" width={52} />
        </div>
        <div className={t.half}>
          <span>
            <span className={t.label}>Tasks: </span>
            <span className={t.val}>{12 + jobs.length + (busy ? 1 : 0)}</span>, <span className={t.val}>{31 + jobs.length * (THREADS + 1)}</span> thr;{" "}
            <span className={t.val}>{1 + busyCores}</span> running
          </span>
          <span>
            <span className={t.label}>Load average: </span>
            <span className={t.val}>{loadAvg.map((x) => x.toFixed(2)).join(" ")}</span>
          </span>
          <span>
            <span className={t.label}>Uptime: </span>
            <span className={t.val}>00:01:{String(12 + (n % 40)).padStart(2, "0")}</span>
            <span className={t.dim}>{"   avg CPU " + avg.toFixed(1) + "%"}</span>
          </span>
        </div>
      </div>
      <div className={t.head}>
        {"    PID USER      PRI  NI  VIRT   RES   SHR S  CPU% MEM%   TIME+  Command"}
      </div>
      {procs(jobs, all, ramp, n).map((p, i) => (
        <div key={p.pid} className={i === 0 ? t.sel : t.row}>
          {`${pad(p.pid, 7)} ${p.user.padEnd(8)}  20   0 ${pad(p.virt, 5)} ${pad(p.res, 5)} ${pad(p.shr, 5)} `}
          <span className={p.s === "R" && i !== 0 ? t.green : undefined}>{p.s}</span>
          {` ${pad(p.cpu >= 100 ? Math.round(p.cpu) + "." : p.cpu.toFixed(1), 5)} ${pad(p.mem.toFixed(1), 4)} ${pad(p.time, 8)}  ${p.cmd}`}
        </div>
      ))}
      <div className={t.grow} />
      <div className={t.fkeys}>
        {["Help", "Setup", "Search", "Filter", "Tree", "SortBy", "Nice -", "Nice +", "Kill", "Quit"].map((l, i) => (
          <span key={l}>
            <span className={t.fkey}>F{i + 1}</span>
            <span className={t.flabel}>{l.padEnd(6)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
