# Console replica checker

Checks that a LatchBio console replica in the portfolio matches the live console, element by
element: font, size, weight, line height, letter spacing, colors, padding, borders, radius,
shadow, gap, and position/size within 1px. Runs at 2x like a retina screen.

## Pieces

- `screens/<screen>.json`: what to compare. Each check pairs a selector on the live console
  (`live`, hashed class names matched with `[class*='_name']`) with one on the replica
  (`replica`, a `data-v` attribute). `ignore` lists properties that differ on purpose (demo
  content standing in for real data).
- `reference/<screen>.json`: the live side, captured by running `probe.js` in a signed-in console
  tab at 1280×800 with the spec's `live` selectors and `live_root` (`#app`). It needs your session,
  so it is captured in the browser, never here.
- `run.mjs`: loads the replica's preview route (`/bb-preview/console/<screen>/`) in headless
  Chrome, runs the same probe, prints every difference, and saves `reference/<screen>.replica.png`.

## Use

```bash
node scripts/sync-console-styles.mjs      # after changing scripts/console-styles/*.json
node scripts/console-verify/run.mjs data  # ✓ or a table of differences; exits 1 on any
```

The replicas' styles come from the console's source via `scripts/sync-console-styles.mjs`:
tokens, base styles and each component's CSS module, scoped under `.lc`, rem → px, nesting
flattened. Leaf components (icons, Button) are copied verbatim into
`src/projects/latch-console/vendor/`.
