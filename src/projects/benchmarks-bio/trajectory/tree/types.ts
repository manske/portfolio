/**
 * @latch/trajectory-tree — public data model.
 *
 * The library is domain-agnostic. It models a *pipeline of ordered stages* and a
 * set of *trajectories* that flow along the pipeline and diverge at the first stage
 * they fail. You map your own data (eval runs, onboarding funnels, CI pipelines,
 * decision trees, …) onto these types in your app.
 */

/** Outcome of one trajectory at one stage. `fail` is what makes a strand peel off. */
export type StageStatus = "pass" | "partial" | "fail";

/** A documented failure mode at a stage (a branch the pipeline can peel off into). */
export interface Branch {
  /** Stable id; link a {@link TrajectoryStep.branchId} to it. */
  id?: string;
  /** Short human label, e.g. "Best marker = CD39 (recall prior)". */
  label: string;
  /** `hard` failures render stronger (e.g. a counterfactual veto) than `soft` ones. */
  kind?: "soft" | "hard";
  /** Small free-text note about this failure mode (surfaced in panels / tooltips). */
  comment?: string;
}

/**
 * A sub-chokepoint: a second (or third) gate stacked at one chokepoint. A run
 * must clear all of a stage's sub-stages (`subRule:"all"`, default) and peels
 * off at whichever one it fails — lets you split a chokepoint that isn't
 * decisive on its own into the criteria that actually discriminate.
 */
export interface SubStage {
  id: string;
  label: string;
  title?: string;
  comment?: string;
  branches?: Branch[];
}

/** Structured rubric copy for checkpoint inspector panels. */
export interface RubricStageDetail {
  decision?: string;
  why?: string;
  scoring?: string;
}

/** One stage (a "hoop") in the ideal pipeline. */
export interface Stage {
  id: string;
  /** Short label used on the bottom axis. */
  label: string;
  /** Longer title for panels (falls back to {@link label}). */
  title?: string;
  /** Description of the analytical commitment this stage tests. */
  detail?: string;
  /** Structured rubric fields when the stage maps to a rubric checkpoint. */
  rubricDetail?: RubricStageDetail;
  /** `key` stages get an emphasised node + a faint backdrop band. */
  emphasis?: "normal" | "key";
  /** Documented failure modes that peel off here. */
  branches?: Branch[];
  /**
   * Small info shown right at this failure stage (under the delta caption when
   * `options.showStageComments` is on). This is the "comment at the failure stage".
   */
  comment?: string;
  /**
   * Optional stacked sub-chokepoints. A run's {@link TrajectoryStep}s target the
   * sub-stage ids; the run clears the stage iff it clears all subs (the default
   * `subRule`), and diverges at the first sub it fails.
   */
  subStages?: SubStage[];
  subRule?: "all" | "any";
}

/** What one trajectory did at one stage. */
export interface TrajectoryStep {
  stageId: string;
  status: StageStatus;
  /** Which {@link Branch} it took (by id). Optional. */
  branchId?: string;
  /** Free-form branch label if you don't use branch ids. */
  branchLabel?: string;
  /** What this trajectory actually produced/answered here (shown in panels). */
  note?: string;
}

/** A single run/path through the pipeline. */
export interface Trajectory {
  id: string;
  label: string;
  /** Used to colour-group strands (e.g. provider, team, cohort). */
  group?: string;
  /** Explicit colour override; wins over palette/group colour. */
  tone?: string;
  /** Optional badge (e.g. a score) — passed through to panels, not rendered on canvas. */
  score?: number | string;
  /** Force goal-reached state; otherwise derived (a trajectory reaches goal iff no step fails). */
  reachedGoal?: boolean;
  /**
   * How many underlying runs this strand represents (for grouped/deduplicated
   * strands — e.g. "runs 1+2 ended up here"). Default 1. The endpoint scales
   * with it and shows "×N".
   */
  weight?: number;
  /** Arbitrary passthrough for your own panels — the library never reads this. */
  data?: unknown;
  steps: TrajectoryStep[];
}

/** Labels for the two pipeline endpoints. */
export interface Endpoint {
  label?: string;
  sublabel?: string;
}

/** The full dataset handed to {@link TrajectoryTree}. */
export interface TrajectoryTreeData {
  stages: Stage[];
  trajectories: Trajectory[];
  start?: Endpoint;
  goal?: Endpoint;
}
