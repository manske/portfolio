/** Visual tokens. Every colour on the canvas derives from one of these. */
export interface TrajectoryTreeTheme {
  /** Canvas background. */
  ground: string;
  /** Slightly raised surface (node fills). */
  surface: string;
  text: string;
  muted: string;
  faint: string;
  line: string;
  /** The ideal-pipeline filament (spine + non-key stages). */
  spine: string;
  /** The goal accent + key-stage emphasis. */
  goal: string;
  /** Failure accent (deltas, crash rings, captions). */
  fail: string;
  /** Partial-pass accent. */
  partial: string;
  /** Categorical palette for colour-grouped strands. */
  palette: string[];
  fontSans: string;
  fontMono: string;
}

/** Default "night microscope" indigo theme. */
export const defaultTheme: TrajectoryTreeTheme = {
  ground: "#0E1322",
  surface: "#161D2E",
  text: "#DCE3F0",
  muted: "#8A94AC",
  faint: "#5C6685",
  line: "#26314F",
  spine: "#5FE3C8",
  goal: "#F2B33D",
  fail: "#FF5C7A",
  partial: "#C9A23A",
  palette: ["#FF9061", "#54E0A8", "#6EA8FF", "#B98BFF", "#FFC24B", "#6FE0D2", "#F49AC2"],
  fontSans: '"Inter",system-ui,-apple-system,"Helvetica Neue",sans-serif',
  fontMono: 'ui-monospace,"SF Mono","JetBrains Mono",Menlo,Consolas,monospace',
};

export function resolveTheme(partial?: Partial<TrajectoryTreeTheme>): TrajectoryTreeTheme {
  return partial ? { ...defaultTheme, ...partial } : defaultTheme;
}

/* ---------------------------------------------------------------------------
 * CSS-variable theming. Colors are applied as `var(--tt-*, fallback)` so they
 * INHERIT from the host's Tailwind tokens — map --tt-* to theme('colors.…')
 * once in your global CSS (see trajectory-tree.css). SVG presentation
 * attributes don't resolve var(), so the component applies these via `style`.
 * ------------------------------------------------------------------------- */
type ColorKey =
  | "ground" | "surface" | "text" | "muted" | "faint" | "line"
  | "spine" | "goal" | "fail" | "partial";

const VAR: Record<ColorKey | "fontSans" | "fontMono", string> = {
  ground: "--tt-ground", surface: "--tt-surface", text: "--tt-text",
  muted: "--tt-muted", faint: "--tt-faint", line: "--tt-line",
  spine: "--tt-spine", goal: "--tt-goal", fail: "--tt-fail", partial: "--tt-partial",
  fontSans: "--tt-font-sans", fontMono: "--tt-font-mono",
};

// Fallbacks used when the host hasn't mapped --tt-* (a neutral light palette,
// so an unconfigured drop-in still reads cleanly on a light surface).
const FALLBACK: Record<ColorKey | "fontSans" | "fontMono", string> = {
  ground: "#ffffff", surface: "#f9fafb", text: "#111827", muted: "#4b5563",
  faint: "#9ca3af", line: "#e5e7eb", spine: "#059669", goal: "#059669",
  fail: "#dc2626", partial: "#d97706",
  fontSans: defaultTheme.fontSans, fontMono: defaultTheme.fontMono,
};

/** A CSS value that reads the host's --tt-<key> with a baked-in fallback. */
export function cv(key: ColorKey | "fontSans" | "fontMono"): string {
  return `var(${VAR[key]}, ${FALLBACK[key]})`;
}

/** Per-token inline overrides from a partial theme prop (sets --tt-* on root). */
export function themeVarStyle(theme?: Partial<TrajectoryTreeTheme>): Record<string, string> {
  const s: Record<string, string> = {};
  if (!theme) return s;
  for (const k of Object.keys(theme) as (keyof TrajectoryTreeTheme)[]) {
    const v = theme[k];
    if (typeof v === "string" && k in VAR) s[VAR[k as ColorKey | "fontSans" | "fontMono"]] = v;
  }
  return s;
}
