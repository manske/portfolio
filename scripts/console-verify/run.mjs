// Checks a console replica against the live LatchBio console, property by property.
//
//   node scripts/console-verify/run.mjs <screen> [--base http://localhost:3000]
//
// - The spec scripts/console-verify/screens/<screen>.json lists the elements to compare: for each
//   key, a selector on the live console (`live`) and on the replica (`replica`, usually a
//   [data-v] attribute), plus the replica route and the viewport to load it at.
// - The live side is a reference file, scripts/console-verify/reference/<screen>.json, captured
//   by running probe.js in a signed-in console tab at the same viewport (it needs your session,
//   so it is captured in the browser, not here). See README.md.
// - This script loads the replica in headless Chrome, runs the same probe, and prints every
//   property that differs. Positions and sizes may differ by `--tol` px (default 1).
//   It also saves a screenshot of the replica next to the reference for the overlay page.
// - Runs at 2x like a retina screen, so hairline (0.5px) borders compare as they render live.
// Exits 1 when anything differs, so it can gate a commit.

import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";

const DIR = path.dirname(new URL(import.meta.url).pathname);
const args = process.argv.slice(2);
const screen = args.find((a) => !a.startsWith("--"));
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : dflt;
};
if (!screen) {
  console.error("usage: node scripts/console-verify/run.mjs <screen> [--base url] [--tol px]");
  process.exit(2);
}
const base = opt("base", "http://localhost:3000");
const tol = Number(opt("tol", 1));
const spec = JSON.parse(fs.readFileSync(path.join(DIR, "screens", `${screen}.json`), "utf8"));
const refPath = path.join(DIR, "reference", `${screen}.json`);
if (!fs.existsSync(refPath)) {
  console.error(`No reference for "${screen}" yet: capture ${refPath} from the live console first.`);
  process.exit(2);
}
const reference = JSON.parse(fs.readFileSync(refPath, "utf8"));
const probeSrc = fs.readFileSync(path.join(DIR, "probe.js"), "utf8");

// --- headless Chrome over CDP -------------------------------------------------------------
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9400 + Math.floor(Math.random() * 500);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "lc-verify-"));
const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  "--no-first-run", "--hide-scrollbars", "--force-device-scale-factor=2",
  `--window-size=${spec.width},${spec.height}`, "about:blank",
]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const getJSON = (p) =>
  new Promise((res, rej) =>
    http.get({ host: "127.0.0.1", port, path: p }, (r) => {
      let d = "";
      r.on("data", (c) => (d += c));
      r.on("end", () => res(JSON.parse(d)));
    }).on("error", rej),
  );

let targets;
for (let i = 0; i < 60 && !targets; i++) {
  try { targets = await getJSON("/json"); } catch { await sleep(200); }
}
const page = targets.find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.once("open", r));
let id = 0;
const pending = new Map();
ws.on("message", (m) => {
  const msg = JSON.parse(m);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
});
const send = (method, params = {}) =>
  new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });

await send("Emulation.setDeviceMetricsOverride", { width: spec.width, height: spec.height, deviceScaleFactor: 2, mobile: false });
await send("Page.enable");
await send("Page.navigate", { url: base + spec.replica_route });
await sleep(Number(opt("wait", 4000)));
const evaluated = await send("Runtime.evaluate", {
  expression: `(${probeSrc.replace(/^\s*\/\/.*$/gm, "").trim().replace(/;$/, "")})(${JSON.stringify(
    spec.checks.map((c) => ({ key: c.key, sel: c.replica })),
  )}, ${JSON.stringify(spec.replica_root ?? ".lc")})`,
  returnByValue: true,
});
const replica = evaluated.result?.result?.value;
const shot = await send("Page.captureScreenshot", { format: "png" });
const shotPath = path.join(DIR, "reference", `${screen}.replica.png`);
fs.writeFileSync(shotPath, Buffer.from(shot.result.data, "base64"));
ws.close();
chrome.kill();

if (!replica) {
  console.error("Probe failed on the replica:", JSON.stringify(evaluated.result ?? evaluated).slice(0, 400));
  process.exit(2);
}

// --- compare ------------------------------------------------------------------------------
const rows = [];
let mismatches = 0;
for (const { key } of spec.checks) {
  const a = reference[key], b = replica[key];
  if (!a || !b) {
    rows.push([key, "element", a ? "found" : "MISSING", b ? "found" : "MISSING"]);
    mismatches++;
    continue;
  }
  // `ignore` lists properties that differ on purpose (e.g. demo content standing in for real data):
  // style properties, or x / y / w / h when demo content moves or resizes an element. The
  // reference itself always holds live values only.
  const ignore = new Set(spec.checks.find((c) => c.key === key)?.ignore ?? []);
  for (const k of ["x", "y", "w", "h"]) {
    if (ignore.has(k)) continue;
    if (Math.abs(a.rect[k] - b.rect[k]) > tol) { rows.push([key, k, a.rect[k], b.rect[k]]); mismatches++; }
  }
  for (const [p, v] of Object.entries(a.style)) {
    if (ignore.has(p)) continue;
    if (b.style[p] !== v) { rows.push([key, p, v, b.style[p]]); mismatches++; }
  }
}

const checked = spec.checks.length;
if (!mismatches) {
  console.log(`✓ ${screen}: ${checked} elements match the live console (positions within ${tol}px).`);
} else {
  const w = [0, 0, 0, 0];
  for (const r of [["element", "property", "live", "replica"], ...rows]) r.forEach((c, i) => (w[i] = Math.max(w[i], String(c).length)));
  const line = (r) => r.map((c, i) => String(c).padEnd(Math.min(w[i], 44))).join("  ");
  console.log(line(["element", "property", "live", "replica"]));
  for (const r of rows) console.log(line(r));
  console.log(`\n✗ ${screen}: ${mismatches} differences across ${checked} elements.`);
}
console.log(`Replica screenshot: ${path.relative(process.cwd(), shotPath)}`);
process.exit(mismatches ? 1 : 0);
