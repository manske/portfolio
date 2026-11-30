// One motion system for every benchmarks.bio band (after Emil Kowalski's standards):
// strong ease-out for things arriving, strong ease-in-out for things moving on screen.

export const EASE_OUT = [0.23, 1, 0.32, 1] as const;
export const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;
export const EASE_OUT_CSS = "cubic-bezier(0.23, 1, 0.32, 1)";
export const EASE_IN_OUT_CSS = "cubic-bezier(0.77, 0, 0.175, 1)";

/** The frame fades in as its band arrives; the lead inside it does the moving. */
export const FRAME_FADE = { duration: 0.4, ease: EASE_OUT };

/**
 * A front-loaded wave: the first `n` items spread over `total` seconds with the gaps shrinking
 * (eased, not a metronome), and everything after them arrives with the last.
 */
export function wave(i: number, n = 8, total = 0.3) {
  const k = Math.min(i, n - 1) / (n - 1);
  return total * (1 - Math.pow(1 - k, 2));
}
