/**
 * Ready-made themes that match the benchmarks.bio look: light-default with a
 * dark variant, neutral/gray structure, emerald/red status, and the same brand
 * colors as the site's getProviderColor(). The SVG stays Tailwind-free — these
 * are plain token objects you pass to <TrajectoryTree theme={…} />.
 */
import type { TrajectoryTreeTheme } from "./theme";

const FONT_SANS =
  'system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif';
const FONT_MONO =
  'ui-monospace,"JetBrains Mono","SF Mono",Menlo,Consolas,monospace';

/** Theme matching the site's neutral palette. `isDark` mirrors your isDarkMode. */
export function makeLatchTheme(isDark: boolean): TrajectoryTreeTheme {
  return isDark
    ? {
        ground: "#0A0A0A", // neutral-950
        surface: "#171717", // neutral-900
        text: "#FAFAFA", // neutral-50
        muted: "#A3A3A3", // neutral-400
        faint: "#737373", // neutral-500
        line: "#262626", // neutral-800
        spine: "#34D399", // emerald-400 — the ideal path
        goal: "#34D399",
        fail: "#F87171", // red-400
        partial: "#FBBF24", // amber-400
        palette: latchPalette(true),
        fontSans: FONT_SANS,
        fontMono: FONT_MONO,
      }
    : {
        ground: "#FFFFFF",
        surface: "#F9FAFB", // gray-50
        text: "#111827", // gray-900
        muted: "#4B5563", // gray-600
        faint: "#9CA3AF", // gray-400
        line: "#E5E7EB", // gray-200
        spine: "#059669", // emerald-600
        goal: "#059669",
        fail: "#DC2626", // red-600
        partial: "#D97706", // amber-600
        palette: latchPalette(false),
        fontSans: FONT_SANS,
        fontMono: FONT_MONO,
      };
}

export const latchLightTheme: TrajectoryTreeTheme = makeLatchTheme(false);
export const latchDarkTheme: TrajectoryTreeTheme = makeLatchTheme(true);

function latchPalette(isDark: boolean): string[] {
  return [
    "#D97757", // Anthropic clay
    isDark ? "#ECEDEC" : "#242424", // OpenAI off-white / charcoal
    "#60B481", // Google green
    "#D4B069", // SpaceXAI warm tan
    "#3B7EED", // Moonshot blue
    isDark ? "#8095C3" : "#586D95", // slate spare
    isDark ? "#F49AC2" : "#DB2777", // pink spare
  ];
}

/**
 * Provider → color map keyed by the `group` strings used in trajectory data
 * (anthropic / openai / google|gemini / xai / moonshot|fireworks|kimi). Pass as
 * `options.groupColors`. Mirrors the site's getProviderColor(org, isDark).
 */
export function latchProviderColors(isDark: boolean): Record<string, string> {
  const moonshot = "#3B7EED";
  const zai = isDark ? "#8095C3" : "#586D95";
  return {
    anthropic: "#D97757",
    openai: isDark ? "#ECEDEC" : "#242424",
    google: "#60B481",
    gemini: "#60B481",
    xai: "#D4B069",
    deepseek: "#7A74ED",
    latch: isDark ? "#1445CA" : "#002FA7",
    moonshot,
    "z.ai": zai,
    fireworks: zai,
    kimi: moonshot,
  };
}
