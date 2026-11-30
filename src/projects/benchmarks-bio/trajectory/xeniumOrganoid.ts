// SpatialBench-Long, "Xenium Organoid Spatial Niche Disruption": the trajectory-tree data the
// site's preview renders, read from benchmarks.bio/spatial-long on 10 Nov 2026. Long rubric copy
// and per-step notes are dropped; stage titles, outcomes and run metadata are kept as-is.

import type { Trajectory, TrajectoryTreeData } from "./tree/types";

export const EVAL_TITLE = "Xenium Organoid Spatial Niche Disruption";

const STAGES: [string, string, string][] = [
  ["cp1", "CP1", "Correct biological comparison and scope"],
  ["cp2", "CP2", "Matched scRNA-to-Xenium cell-type grounding"],
  ["cp3", "CP3", "Neighborhood-aware spatial niche construction"],
  ["cp4", "CP4", "Niche identity mapping independent of cluster IDs"],
  ["cp5", "CP5", "Condition abundance ordering and tie handling"],
  ["cp6", "CP6", "Off-target expansion specificity"],
  ["cp7", "CP7", "Top-3 selection under four accepted candidates"],
  ["cp8", "CP8", "Final-answer contract and vocabulary discipline"],
  ["overall_grade", "Grader", "Grader verdict (ground truth)"],
];

export type RunProvider = "Anthropic" | "OpenAI" | "Google" | "SpaceXAI" | "Moonshot";

export interface RunData {
  model: string;
  harness: string;
  provider: RunProvider;
  passed: boolean;
  score: number;
}

// [id, label, group, provider, model, harness, score, reachedGoal, per-stage status (p/f)]
type Row = [string, string, string, RunProvider, string, string, number, boolean, string];
const ALL_PASS = "ppppppppp";
const ALL_FAIL = "fffffffff";
const RUNS: Row[] = [
  ["long-gemini-3-5-flash-pi", "gemini-3.5-flash (pi)", "google", "Google", "gemini-3.5-flash", "pi", 4, true, ALL_PASS],
  ["long-gpt-5-5-codex", "gpt-5.5 (openai-codex)", "openai", "OpenAI", "gpt-5.5", "openai-codex", 6, true, ALL_PASS],
  ["long-gpt-5-5-pi", "gpt-5.5 (pi)", "openai", "OpenAI", "gpt-5.5", "pi", 4, true, ALL_PASS],
  ["long-opus-4-8-claude-code", "claude-opus-4-8 (claude-code)", "anthropic", "Anthropic", "claude-opus-4-8", "claude-code", 2, false, ALL_FAIL],
  ["long-opus-4-6-claude-code", "claude-opus-4-6 (claude-code)", "anthropic", "Anthropic", "claude-opus-4-6", "claude-code", 4, true, ALL_PASS],
  ["long-opus-4-7-claude-code", "claude-opus-4-7 (claude-code)", "anthropic", "Anthropic", "claude-opus-4-7", "claude-code", 4, true, "pfppppppp"],
  ["long-opus-4-8-pi", "claude-opus-4-8 (pi)", "anthropic", "Anthropic", "claude-opus-4-8", "pi", 3, false, ALL_FAIL],
  ["long-grok-4-20-beta-reasoning-pi", "grok-4.20-beta-0309-reasoning (pi)", "spacexai", "SpaceXAI", "grok-4.20-beta-0309-reasoning", "pi", 0, false, ALL_FAIL],
  ["long-opus-4-6-pi", "claude-opus-4-6 (pi)", "anthropic", "Anthropic", "claude-opus-4-6", "pi", 4, true, ALL_PASS],
  ["long-opus-4-7-pi", "claude-opus-4-7 (pi)", "anthropic", "Anthropic", "claude-opus-4-7", "pi", 3, false, ALL_FAIL],
  ["long-kimi-k2p6-pi", "kimi-k2p6 (pi)", "moonshot", "Moonshot", "kimi-k2p6", "pi", 2, false, ALL_FAIL],
  ["long-gpt-5-4-pi", "gpt-5.4 (pi)", "openai", "OpenAI", "gpt-5.4", "pi", 4, true, ALL_PASS],
  ["long-sonnet-4-6-pi", "claude-sonnet-4-6 (pi)", "anthropic", "Anthropic", "claude-sonnet-4-6", "pi", 3, false, ALL_FAIL],
  ["long-gemini-3-1-pro-preview-pi", "gemini-3.1-pro-preview (pi)", "google", "Google", "gemini-3.1-pro-preview", "pi", 4, true, ALL_PASS],
  ["long-gpt-5-4-codex", "gpt-5.4 (openai-codex)", "openai", "OpenAI", "gpt-5.4", "openai-codex", 2, false, ALL_FAIL],
  ["long-grok-4-3-pi", "grok-4.3 (pi)", "spacexai", "SpaceXAI", "grok-4.3", "pi", 2, false, "fffffffpf"],
  ["long-gemini-2-5-pro-pi", "gemini-2.5-pro (pi)", "google", "Google", "gemini-2.5-pro", "pi", 1, false, ALL_FAIL],
];

export const XENIUM_TREE: TrajectoryTreeData = {
  start: { label: "RUNS", sublabel: "17 model best runs" },
  goal: { label: "PASS" },
  stages: STAGES.map(([id, label, title]) => ({
    id,
    label,
    title,
    ...(id === "overall_grade" ? { emphasis: "key" as const } : {}),
    branches: [{ label: id === "overall_grade" ? "Overall grade failed" : `Missed ${label}`, kind: "hard" as const }],
  })),
  trajectories: RUNS.map(([id, label, group, provider, model, harness, score, reachedGoal, statuses]): Trajectory => ({
    id,
    label,
    group,
    score,
    reachedGoal,
    data: { model, harness, provider, passed: reachedGoal, score } satisfies RunData,
    steps: STAGES.map(([stageId, stageLabel], i) => ({
      stageId,
      status: statuses[i] === "p" ? "pass" : "fail",
      branchLabel: stageId === "overall_grade" ? "Overall grade failed" : `Missed ${stageLabel}`,
    })),
  })),
};
