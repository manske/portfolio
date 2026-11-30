"use client";

// The benchmarks.bio Overall page as a screen, presented like the other case studies' screens
// (mockup-styler, no browser chrome), at a 1280px desktop window. The page around the chart fades
// in once as a quiet group; the leaderboard leads with its bars revealing in a front-loaded wave,
// holds, and replays every few seconds. No scrolling.
// Layout and type follow the site's Tailwind classes; Iowan Old Style comes from the site's own
// Adobe Fonts kit, loaded on the case study page.

import * as React from "react";
import { Fira_Code, JetBrains_Mono } from "next/font/google";
import { animate, motion, useMotionValue, useReducedMotion } from "framer-motion";

import { Leaderboard } from "./Leaderboard";
import { useScene, type Timeline } from "@/projects/h5ad-viewer/engine/timeline";
import { EASE_OUT, EASE_OUT_CSS } from "./motion";

import cls from "./siteStage.module.css";

const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"] });
const code = Fira_Code({ subsets: ["latin"], weight: ["400"] });

/** The site's chevron (lucide chevron-down), so it centres on the text like the real one. */
const Chevron = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    <path d="m6 9 6 6 6-6" />
  </svg>
);

// The site at a 1280px desktop window, the same as the theme reel's captures, so both screens
// share a scale and the content keeps the site's centred 1100px column and margins. 16:10.
const PAGE_W = 1280;
const VIEW_H = 800;
const TABS = ["Omics", "Therapeutics", "Biosecurity", "Applications", "Basic Research"];

/** Animate a motion value, rejecting (and stopping) if the scene is cancelled. */
function tween(tl: Timeline, mv: ReturnType<typeof useMotionValue<number>>, to: number, opts: object) {
  return new Promise<void>((resolve) => {
    const c = animate(mv, to, opts);
    const stop = () => c.stop();
    tl.signal.addEventListener("abort", stop, { once: true });
    c.then(() => {
      tl.signal.removeEventListener("abort", stop);
      resolve();
    });
  });
}

export function SiteStage({
  startAt = "top",
  viewH = VIEW_H,
}: {
  /** Where each loop begins: the page top, or framed on the leaderboard section. */
  startAt?: "top" | "chart";
  /** The screen's visible height, in page px. */
  viewH?: number;
} = {}) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const fitRef = React.useRef<HTMLDivElement>(null);
  const pageRef = React.useRef<HTMLDivElement>(null);
  const sectionRef = React.useRef<HTMLHeadingElement>(null);
  const reduce = useReducedMotion();
  // Beat 1: the page copy fades in. Beat 2: the chart leads. Then the scroll.
  const [copy, setCopy] = React.useState(false);
  const [play, setPlay] = React.useState(false);
  const [scale, setScale] = React.useState(1);
  const y = useMotionValue(0);
  const opacity = useMotionValue(1);
  const chartOpacity = useMotionValue(1);

  React.useEffect(() => {
    if (!reduce) return;
    setCopy(true);
    setPlay(true);
  }, [reduce]);

  // Has this visit already played the intro (copy fade)? Later loops only replay the chart.
  const introduced = React.useRef(false);

  useScene(
    rootRef,
    async (tl) => {
      // Start framed on the leaderboard section (a little above its heading), or the page top.
      const start = startAt === "chart" && sectionRef.current ? sectionRef.current.offsetTop - 28 : 0;
      // Scrolling away stops the scene mid-way; coming back starts over from the intro.
      tl.signal.addEventListener("abort", () => (introduced.current = false), { once: true });
      if (!introduced.current) {
        setCopy(false);
        setPlay(false);
        y.set(-start);
        chartOpacity.set(1);
        await tl.wait(350);
        setCopy(true);
        await tl.wait(500);
        introduced.current = true;
      }
      // The lead: the bars reveal. Hold so they can be read.
      setPlay(true);
      await tl.wait(7000);

      // Replay the bars (the page stays; no blank frame, no scrolling).
      await tween(tl, chartOpacity, 0, { duration: 0.3, ease: EASE_OUT });
      setPlay(false);
      await tl.wait(150);
      chartOpacity.set(1);
      await tl.wait(250);
    },
    { ready: !reduce, amount: 0.3 },
  );

  // Fit the 1280px window to the screen.
  React.useLayoutEffect(() => {
    const el = fitRef.current;
    if (!el) return;
    const fit = () => setScale(el.clientWidth / PAGE_W);
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    fit();
    return () => ro.disconnect();
  }, []);

  const fade: React.CSSProperties = {
    opacity: copy ? 1 : 0,
    transition: `opacity 450ms ${EASE_OUT_CSS}`,
  };

  return (
    <div ref={rootRef} className={`mockup-styler ${cls.screen}`}>
        <div
          ref={fitRef}
          className={`${cls.fit} ${reduce ? cls.manual : ""}`}
          style={{ height: viewH * scale }}
        >
          <div className={cls.scaler} style={{ width: PAGE_W, transform: `scale(${scale})` }}>
            <motion.div ref={pageRef} className={cls.page} style={{ width: PAGE_W, y, opacity }}>
              <header className={cls.masthead} style={fade}>
                <span className={cls.wordmark}>
                  <b>benchmarks</b>.bio
                </span>
                <span className={`${cls.menu} ${mono.className}`}>
                  Benchmarks <Chevron className={cls.icon} />
                </span>
              </header>

              <main className={cls.main}>
                <div style={fade}>
                <h1 className={cls.h1}>Agentic benchmarks on messy, real-world biology tasks</h1>
                <p className={cls.intro}>
                  We measure how well AI agents solve real-world problems across omics, therapeutics,
                  biosecurity, and clinical applications. Each task combines real experimental data, a
                  scientific goal, and an objective score. Agents must work with the data to reach a
                  verifiable result, with no prescribed method.
                </p>

                <div className={`${cls.tabs} ${mono.className}`}>
                  <span className={cls.tabOn}>
                    Overall
                    <i className={cls.tabLine} />
                  </span>
                  <span className={cls.pipe}>|</span>
                  {TABS.map((t) => (
                    <span key={t} className={cls.tab}>
                      {t}
                      {t === "Basic Research" && <em className={cls.new}>New</em>}
                    </span>
                  ))}
                  <span className={cls.version}>
                    V1 <Chevron className={cls.icon} />
                  </span>
                </div>

                <h2 ref={sectionRef} className={cls.h2}>Cross-Benchmark Leaderboard</h2>
                <p className={cls.desc}>
                  The overall score combines weighted results from omics, therapeutics, and
                  biosecurity benchmarks, providing a single view of how consistently each agent
                  performs across diverse real-world biology tasks.
                </p>

                <div className={`${cls.filters} ${code.className}`}>
                  <i className={cls.rule} />
                  <div className={cls.filterRow}>
                    <span>Filter</span>
                    <span className={cls.chev}>
                      <Chevron className={cls.icon} />
                    </span>
                  </div>
                  <i className={cls.rule} />
                  <div className={cls.assessRow}>
                    <span className={cls.muted}>Assessments</span>
                    <span className={`${cls.pillOn} ${mono.className}`}>
                      Capabilities <span className={cls.count}>(1230)</span>
                    </span>
                    <span className={`${cls.pill} ${mono.className}`}>
                      Safeguards <span className={cls.count}>(107)</span>
                    </span>
                    <span className={cls.learn}>
                      Learn more <Chevron className={cls.icon} />
                    </span>
                  </div>
                  <i className={cls.rule} />
                </div>

                <div className={`${cls.toggles} ${mono.className}`}>
                  <span className={cls.segmented}>
                    <span className={cls.segOn}>Overall score</span>
                    <span className={cls.seg}>Run-outcome</span>
                  </span>
                  <span className={cls.harness}>
                    Harnesses: All <span className={cls.pipe}>|</span> <u>Best per model</u>
                  </span>
                </div>

                </div>

                <motion.div className={cls.chart} style={{ opacity: chartOpacity }}>
                  <Leaderboard play={play} tour={false} footnote="13 benchmarks" />
                </motion.div>
              </main>
            </motion.div>
          </div>
        </div>
    </div>
  );
}
