// Repacks the h5ad viewer's bundled datasets (format v2 → v3) to shrink them.
//
// v2 stores every numeric column as base64 float32. v3 stores each one as
// { q, min, max, data }: q is "u8" or "u16", data is base64 of those codes, and
// the loader (viewer/model.ts) maps codes back to floats on load.
//   - obsm coordinates: u16 (65,535 levels; finer than a cell at any zoom)
//   - integer columns whose range fits: u8/u16 with step 1, so values stay exact
//   - other continuous columns: u8 (256 levels; plenty for color scales and histograms)
// The top code (255 / 65535) is reserved for non-finite values (NaN).
//
// Usage: node scripts/quantize-h5ad-datasets.mjs <dataset.json>...
import { readFileSync, writeFileSync } from "node:fs";

const f32 = (b64) => {
  const buf = Buffer.from(b64, "base64");
  return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
};

function quantize(values, bits) {
  let min = Infinity, max = -Infinity, ints = true;
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    if (v < min) min = v;
    if (v > max) max = v;
    if (ints && !Number.isInteger(v)) ints = false;
  }
  if (min === Infinity) min = max = 0;
  const range = max - min;
  // Exact integers when the range fits in the chosen width (minus the NaN code).
  if (ints && range <= 254) bits = 8;
  else if (ints && range <= 65534) bits = 16;
  const top = bits === 8 ? 255 : 65535;
  const step = ints && range <= top - 1 ? 1 : range / (top - 1) || 1;
  const codes = bits === 8 ? new Uint8Array(values.length) : new Uint16Array(values.length);
  let maxErr = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (!Number.isFinite(v)) { codes[i] = top; continue; }
    const c = Math.min(top - 1, Math.round((v - min) / step));
    codes[i] = c;
    maxErr = Math.max(maxErr, Math.abs(min + c * step - v));
  }
  const data = Buffer.from(codes.buffer, codes.byteOffset, codes.byteLength).toString("base64");
  return { col: { q: bits === 8 ? "u8" : "u16", min, max, step, data }, maxErr, range, ints };
}

for (const path of process.argv.slice(2)) {
  const before = readFileSync(path, "utf8");
  const p = JSON.parse(before);
  if (p.version !== 2) { console.log(`${path}: version ${p.version}, skipped`); continue; }
  const report = [];
  for (const o of p.obsm) {
    for (const axis of ["x", "y"]) {
      const r = quantize(f32(o[axis]), 16);
      o[axis] = r.col;
      report.push(`  ${o.key}.${axis}: ${r.col.q} maxErr ${r.maxErr.toPrecision(2)} of range ${r.range.toPrecision(4)}`);
    }
  }
  for (const o of p.obs) {
    if (o.kind !== "continuous" || !o.values) continue;
    const r = quantize(f32(o.values), 8);
    o.values = r.col;
    report.push(`  ${o.key}: ${r.col.q}${r.ints && r.col.step === 1 ? " exact" : ""} maxErr ${r.maxErr.toPrecision(2)} of range ${r.range.toPrecision(4)}`);
  }
  p.version = 3;
  const after = JSON.stringify(p);
  writeFileSync(path, after);
  console.log(`${path}: ${(before.length / 1e6).toFixed(2)}MB → ${(after.length / 1e6).toFixed(2)}MB`);
  console.log(report.join("\n"));
}
