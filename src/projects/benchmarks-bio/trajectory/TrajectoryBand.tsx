"use client";

// The SpatialBench-Long trajectory preview: every model's best run flows along the eval's rubric
// checkpoints and peels off at the first one it fails. Rendered with the site's own trajectory-tree
// library and options. The library already draws itself in strand by strand on mount; here the
// tree mounts (and so draws) the first time it scrolls into view, then keeps the site's hover and
// pin behaviour, with a small tooltip in the site's style.

import * as React from "react";
import { useInView } from "framer-motion";
import { JetBrains_Mono } from "next/font/google";

import { TrajectoryTree } from "./tree/TrajectoryTree";
import { makeLatchTheme } from "./tree/presets";
import type { Stage, Trajectory } from "./tree/types";
import {
  EVAL_TITLE,
  XENIUM_TREE,
  type RunData,
  type RunProvider,
} from "./xeniumOrganoid";
import cls from "./trajectory.module.css";

import anthropicLogo from "./logos/anthropic-logo.png";
import geminiLogo from "./logos/google_gemini_icon.svg";
import openaiLogo from "./logos/openai_logo_symbol.svg";
import xaiLogo from "./logos/xai_logo.svg";
import kimiLogo from "./logos/kimi_logo.png";

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--bb-mono",
});

const LOGO: Record<RunProvider, { src: string }> = {
  Anthropic: anthropicLogo,
  Google: geminiLogo,
  OpenAI: openaiLogo,
  SpaceXAI: xaiLogo,
  Moonshot: kimiLogo,
};

// The site's trajectoryProviderColors(false), keyed by trajectory group.
const GROUP_COLORS: Record<string, string> = {
  anthropic: "#D97757",
  openai: "#242424",
  google: "#60B481",
  xai: "#D4B069",
  moonshot: "#6CC8FC",
  deepseek: "#7A74ED",
  "z.ai": "#586D95",
  fireworks: "#586D95",
};

const THEME = makeLatchTheme(false);

const runOf = (t: Trajectory | null) =>
  (t?.data as RunData | undefined) ?? null;

/** The site's spatialLongEndpointAdornment: the provider's mark in a white disc beside each end. */
function adornment({
  trajectory,
  x,
  y,
  reachedGoal,
}: {
  trajectory: Trajectory;
  x: number;
  y: number;
  reachedGoal: boolean;
}) {
  const run = runOf(trajectory);
  if (!run) return null;
  const iconX = reachedGoal ? x + 7 : x + 8;
  const iconY = y - 7;
  return (
    <g aria-hidden="true">
      <circle
        cx={iconX + 7}
        cy={iconY + 7}
        r={7}
        fill="#ffffff"
        opacity={0.92}
      />
      <image
        href={LOGO[run.provider].src}
        x={iconX + 1.5}
        y={iconY + 1.5}
        width={11}
        height={11}
      />
    </g>
  );
}

const OPTIONS = {
  groupColors: GROUP_COLORS,
  paddingX: 58,
  paddingRight: 86,
  spineY: 82,
  laneSpread: 14,
  failZoneOffset: 46,
  deltaRowHeight: 18,
  deltaXStep: 3,
  captionMaxChars: 18,
  showAxisLabels: false,
  showDeltaCaptions: false,
  showStageComments: false,
  strandWidth: 1.7,
  focusStrandWidth: 2.8,
  goalReachedLabel: (reached: number, total: number) =>
    `${reached}/${total} pass`,
  failZoneLabel: "First checkpoint failure",
  endpointAdornment: adornment,
};

export function TrajectoryBand() {
  const boxRef = React.useRef<HTMLDivElement>(null);
  const inView = useInView(boxRef, { once: true, amount: 0.4 });
  const [traj, setTraj] = React.useState<Trajectory | null>(null);
  const [stage, setStage] = React.useState<Stage | null>(null);
  const [at, setAt] = React.useState<{
    x: number;
    y: number;
    w: number;
  } | null>(null);

  const firstFail = (t: Trajectory) => {
    const step = t.steps.find((s) => s.status === "fail");
    return step
      ? (XENIUM_TREE.stages.find((s) => s.id === step.stageId) ?? null)
      : null;
  };
  const stageFailures = (id: string) =>
    XENIUM_TREE.trajectories.filter(
      (t) =>
        !t.reachedGoal &&
        t.steps.find((s) => s.status === "fail")?.stageId === id,
    ).length;

  const run = runOf(traj);
  const tipOpen = !!at && (!!run || !!stage);

  return (
    <div className={`${cls.card} ${mono.variable}`}>
      <div className={cls.cardHead}>
        <span className={cls.evalTitle}>{EVAL_TITLE}</span>
        <span className={cls.tags}>
          <span className={cls.tag}>
            Glioblastoma organoids / in vivo tumors
          </span>
          <span className={cls.tag}>Xenium</span>
        </span>
      </div>
      <div
        ref={boxRef}
        className={cls.treeBox}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setAt({ x: e.clientX - r.left, y: e.clientY - r.top, w: r.width });
        }}
        onPointerLeave={() => setAt(null)}
      >
        {/* Mounts on scroll-in so the library's draw-in plays where it can be seen; until then it
            renders invisibly to hold its height. */}
        <div className={cls.scroller}>
          <TrajectoryTree
            key={inView ? "live" : "pre"}
            data={XENIUM_TREE}
            width={980}
            theme={THEME}
            options={OPTIONS}
            animate={inView}
            style={inView ? undefined : { visibility: "hidden" }}
            onFocusTrajectory={(t) => {
              setTraj(t);
              if (t) setStage(null);
            }}
            onSelectStage={(s) => {
              setStage(s);
              if (s) setTraj(null);
            }}
            ariaLabel={`Trajectory preview for ${EVAL_TITLE}`}
          />
        </div>

        {tipOpen && at && (
          <div
            className={cls.tip}
            role="tooltip"
            style={{
              left: at.x,
              top: at.y,
              transform: `translate(${at.x > at.w * 0.55 ? "calc(-100% - 14px)" : "14px"}, ${run ? "-50%" : "calc(-100% - 12px)"})`,
            }}
          >
            {run && traj ? (
              <>
                <div className={cls.tipHead}>
                  <span className={cls.tipModel}>
                    <img
                      src={LOGO[run.provider].src}
                      alt=""
                      width={12}
                      height={12}
                    />
                    {run.model}
                  </span>
                  <span className={run.passed ? cls.pillPass : cls.pillFail}>
                    {run.passed ? "Passed" : "Failed"}
                  </span>
                </div>
                <div className={cls.tipMeta}>
                  {run.harness} · score {run.score}
                </div>
                <p className={cls.tipBody}>
                  {run.passed
                    ? `Passed all ${traj.steps.length} checkpoints.`
                    : (() => {
                        const s = firstFail(traj);
                        return s
                          ? `First failed ${s.label}: ${s.title}.`
                          : "Failed the grader.";
                      })()}
                </p>
              </>
            ) : stage ? (
              <>
                <div className={cls.tipStage}>
                  {stage.label}
                  {stage.title && stage.title !== stage.label
                    ? ` — ${stage.title}`
                    : ""}
                </div>
                {stageFailures(stage.id) > 0 && (
                  <div className={cls.tipMeta}>
                    {stageFailures(stage.id)} of{" "}
                    {XENIUM_TREE.trajectories.length} runs first failed here
                  </div>
                )}
              </>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
