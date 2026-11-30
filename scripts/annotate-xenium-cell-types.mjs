// Adds the published cell-type annotation to the h5ad viewer's Xenium breast dataset
// (src/projects/h5ad-viewer/viewer/real/xenium-breast/dataset.json) as a "cell_type"
// categorical observation: the supervised labels for Xenium Sample 1, Replicate 1 from Janesick
// et al., Nature Communications 2023 (10x Genomics, Cell_Barcode_Type_Matrices.xlsx, sheet
// "Xenium R1 Fig1-5 (supervised)", columns Barcode,Cluster), values exactly as published.
//
// The bundled dataset is a spatial crop of Rep1 that keeps no cell ids, so each cell is matched
// to the Rep1 cell table (Xenium_FFPE_Human_Breast_Cancer_Rep1_cells.csv.gz) by centroid (the
// dataset stores spatial y negated). Every cell matches within 0.05 µm (the u16 quantisation) and
// is checked against its transcript count; the script stops if any cell fails either.
//
// Colours: the console's Stallion palette by rank of count (as the viewer colours categories),
// taken from graphclust's rows, which are already in that order. cell_type is listed first and is
// the default color-by.
//
// Inputs (from 10x Genomics, not committed):
//   https://cdn.10xgenomics.com/raw/upload/v1695234604/Xenium%20Preview%20Data/Cell_Barcode_Type_Matrices.xlsx
//     → the R1 supervised sheet saved as CSV (Barcode,Cluster)
//   https://cf.10xgenomics.com/samples/xenium/1.0.1/Xenium_FFPE_Human_Breast_Cancer_Rep1/Xenium_FFPE_Human_Breast_Cancer_Rep1_cells.csv.gz
//
// Usage: node scripts/annotate-xenium-cell-types.mjs <r1_supervised.csv> <rep1_cells.csv.gz>
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const PATH = "src/projects/h5ad-viewer/viewer/real/xenium-breast/dataset.json";
const KEY = "cell_type";
const [labelsPath, cellsPath] = process.argv.slice(2);
if (!labelsPath || !cellsPath) throw new Error("usage: <r1_supervised.csv> <rep1_cells.csv.gz>");

const d = JSON.parse(readFileSync(PATH, "utf8"));

/** A packed column (dataset v3) back to numbers; NaN code → null. */
function decode(col) {
  const buf = Buffer.from(col.data, "base64");
  const codes =
    col.q === "u16"
      ? new Uint16Array(buf.buffer, buf.byteOffset, buf.byteLength / 2)
      : new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  const nan = col.q === "u16" ? 0xffff : 0xff;
  return Array.from(codes, (c) => (c === nan ? null : col.min + c * col.step));
}

// Published labels, by cell id.
const label = new Map();
for (const line of readFileSync(labelsPath, "utf8").trim().split("\n").slice(1)) {
  const [id, cluster] = line.split(",");
  label.set(Number(id), cluster.trim());
}

// Rep1 cells: id, centroid, transcript count; bucketed on a 5 µm grid for the nearest-centroid match.
const rows = gunzipSync(readFileSync(cellsPath)).toString("utf8").trim().split("\n");
const head = rows[0].split(",").map((h) => h.replaceAll('"', ""));
const col = (name) => head.indexOf(name);
const [iId, iX, iY, iT] = ["cell_id", "x_centroid", "y_centroid", "transcript_counts"].map(col);
const cells = rows.slice(1).map((r) => {
  const f = r.split(",");
  return { id: Number(f[iId].replaceAll('"', "")), x: Number(f[iX]), y: Number(f[iY]), t: Number(f[iT]) };
});
const grid = new Map();
const cellKey = (x, y) => `${Math.floor(x / 5)},${Math.floor(y / 5)}`;
for (const c of cells) {
  const k = cellKey(c.x, c.y);
  if (!grid.has(k)) grid.set(k, []);
  grid.get(k).push(c);
}

const spatial = d.obsm.find((o) => o.key === "spatial");
const xs = decode(spatial.x);
const ys = decode(spatial.y).map((v) => -v);
const tcs = decode(d.obs.find((o) => o.key === "transcript_counts").values);

const ours = new Array(d.n);
for (let i = 0; i < d.n; i++) {
  let best = null;
  let bd = Infinity;
  const gx = Math.floor(xs[i] / 5);
  const gy = Math.floor(ys[i] / 5);
  for (let dx = -1; dx <= 1; dx++)
    for (let dy = -1; dy <= 1; dy++)
      for (const c of grid.get(`${gx + dx},${gy + dy}`) ?? []) {
        const dd = (c.x - xs[i]) ** 2 + (c.y - ys[i]) ** 2;
        if (dd < bd) [bd, best] = [dd, c];
      }
  if (best == null || Math.sqrt(bd) > 0.05) throw new Error(`cell ${i}: no Rep1 cell within 0.05 µm`);
  if (Math.abs(best.t - tcs[i]) > 0.5) throw new Error(`cell ${i}: transcript count ${tcs[i]} ≠ ${best.t}`);
  const l = label.get(best.id);
  if (l == null) throw new Error(`cell ${i}: Rep1 cell ${best.id} has no published label`);
  ours[i] = l;
}

// Categories by count (the viewer lists rows that way), coloured by rank.
const counts = new Map();
for (const l of ours) counts.set(l, (counts.get(l) ?? 0) + 1);
const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
const palette = d.obs.find((o) => o.key === "graphclust").rows.map((r) => r.color);
const categories = ranked.map(([l]) => l);
const colors = Object.fromEntries(categories.map((c, i) => [c, palette[i % palette.length]]));
const index = new Map(categories.map((c, i) => [c, i]));

const obs = {
  key: KEY,
  kind: "categorical",
  categories,
  colors,
  rows: ranked.map(([l, count]) => ({ label: l, count, color: colors[l] })),
  codes: Buffer.from(Uint8Array.from(ours, (l) => index.get(l))).toString("base64"),
};

d.obs = [obs, ...d.obs.filter((o) => o.key !== KEY)];
d.categoricalOrder = [KEY, ...d.categoricalOrder.filter((k) => k !== KEY)];
d.colorBy = KEY;
d.initial = { ...d.initial, expanded: [KEY] };
d.credit =
  "Data: 10x Genomics, Xenium FFPE Human Breast Cancer (Rep1), CC BY 4.0. Cell types: Janesick et al., Nat. Commun. 2023.";

writeFileSync(PATH, JSON.stringify(d));
console.log(`${d.n} cells matched and labelled`);
console.log(obs.rows.map((r) => `${String(r.count).padStart(6)} ${r.label}`).join("\n"));
