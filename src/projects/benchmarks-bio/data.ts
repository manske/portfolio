// Snapshot of the benchmarks.bio Overall leaderboard (Capabilities, V1, best harness per model),
// read from the live site on 10 Nov 2026. Frozen so the portfolio demo doesn't drift from its caption.

export const SNAPSHOT_DATE = "November 2026";

export type Provider =
  | "Anthropic"
  | "OpenAI"
  | "Google"
  | "SpaceXAI"
  | "DeepSeek"
  | "Moonshot"
  | "Mistral"
  | "Z.ai"
  | "NVIDIA"
  | "Meta"
  | "Inception"
  | "Reflection";

export interface Entry {
  id: string;
  model: string;
  provider: Provider;
  harness: string;
  passRate: number;
  ci: [number, number];
  lsvp?: boolean;
}

// Provider colours, from the site.
export const PROVIDER_COLOR: Record<Provider, string> = {
  Anthropic: "#D97757",
  OpenAI: "#242424",
  SpaceXAI: "#D4B069",
  Google: "#60B481",
  DeepSeek: "#7A74ED",
  "Z.ai": "#586D95",
  Moonshot: "#6CC8FC",
  NVIDIA: "#93C341",
  Mistral: "#BD3E30",
  Meta: "#5684F3",
  Inception: "#5BC1C2",
  Reflection: "#1E3207",
};

/** The site abbreviates long harness names under the model label. */
export const harnessLabel = (h: string) =>
  h === "Claude Code" ? "CC" : h === "Grok Build" ? "GB" : h === "mini-swe-agent" ? "mini-swe" : h;

export const LSVP_NOTE =
  "LSVP is Anthropic's safety-filter-exempt evaluation variant, which produces fewer refusals on biology prompts. This result is reported alongside the model's standard run.";

const e = (
  id: string,
  model: string,
  provider: Provider,
  harness: string,
  passRate: number,
  lo: number,
  hi: number,
  lsvp = false,
): Entry => ({ id, model, provider, harness, passRate, ci: [lo, hi], lsvp });

/** Row constructor, shared with the per-category snapshots. */
export const entry = e;

export const OVERALL: Entry[] = [
  e("opus-5-5-lsvp-pi", "Opus 5.5", "Anthropic", "Pi", 58.0, 55.5, 60.5, true),
  e("sonnet-5-5-pi", "Sonnet 5.5", "Anthropic", "Pi", 54.2, 51.5, 56.9),
  e("fable-5-1-lsvp-pi", "Fable 5.1", "Anthropic", "Pi", 53.0, 50.5, 55.5, true),
  e("gemini-4-argon-pi", "Gemini 4 Argon", "Google", "Pi", 52.4, 49.8, 55.0),
  e("gpt-6-astra-pi", "GPT-6 Astra", "OpenAI", "Pi", 51.3, 48.7, 53.9),
  e("gpt-6-1-sol-pi", "GPT-6.1 Sol", "OpenAI", "Pi", 50.6, 48.0, 53.3),
  e("opus-5-pi", "Opus 5", "Anthropic", "Pi", 50.0, 47.4, 52.5),
  e("grok-4-6-pi", "Grok 4.6", "SpaceXAI", "Pi", 47.4, 44.9, 49.8),
  e("grok-4-7-pi", "Grok 4.7", "SpaceXAI", "Pi", 47.3, 44.9, 49.7),
  e("gpt-6-sol-pi", "GPT-6 Sol", "OpenAI", "Pi", 46.7, 44.1, 49.2),
  e("opus-4-8-pi", "Opus 4.8", "Anthropic", "Pi", 45.3, 42.8, 47.8),
  e("gpt-6-1-terra-pi", "GPT-6.1 Terra", "OpenAI", "Pi", 43.4, 40.8, 45.9),
  e("gpt-5-6-sol-pi", "GPT-5.6 Sol", "OpenAI", "Pi", 43.3, 40.8, 45.8),
  e("opus-5-5-pi", "Opus 5.5", "Anthropic", "Pi", 42.3, 39.0, 45.7),
  e("deepseek-v4-1-flash-pi", "DeepSeek V4.1 Flash", "DeepSeek", "Pi", 42.1, 39.8, 44.4),
  e("gpt-5-5-pi", "GPT-5.5", "OpenAI", "Pi", 41.9, 39.3, 44.4),
  e("sonnet-5-pi", "Sonnet 5", "Anthropic", "Pi", 40.9, 38.5, 43.3),
  e("gemini-3-7-flash-pi", "Gemini 3.7 Flash", "Google", "Pi", 40.8, 38.3, 43.3),
  e("opus-4-7-pi", "Opus 4.7", "Anthropic", "Pi", 38.6, 36.2, 41.1),
  e("gemini-3-8-flash-pi", "Gemini 3.8 Flash", "Google", "Pi", 37.7, 35.3, 40.1),
  e("gpt-6-luna-pi", "GPT-6 Luna", "OpenAI", "Pi", 37.2, 34.8, 39.5),
  e("kimi-k3-pi", "Kimi K3", "Moonshot", "Pi", 36.3, 34.1, 38.6),
  e("mistral-large-4-0-pi", "Mistral Large 4.0", "Mistral", "Pi", 34.9, 32.7, 37.2),
  e("glm-5-3-pi", "GLM 5.3", "Z.ai", "Pi", 33.7, 31.6, 35.7),
  e("gpt-5-6-luna-codex", "GPT-5.6 Luna", "OpenAI", "Codex", 33.5, 31.2, 35.8),
  e("sonnet-4-6-pi", "Sonnet 4.6", "Anthropic", "Pi", 31.5, 29.2, 33.8),
  e("nemotron-3-ultra-550b-a55b-pi", "Nemotron 3 Ultra 550B A55B", "NVIDIA", "Pi", 24.2, 22.2, 26.1),
  e("nemotron-3-5-lightning-pi", "Nemotron 3.5 Lightning", "NVIDIA", "Pi", 14.4, 12.8, 15.9),
];
