// Demo data for the IGV state of the Data replica. The gene model is the real RefSeq Snap25
// transcript on GRCm39 chr2; the ~1,500 spliced single-end RNA-seq reads over its exons are
// generated here (deterministically), never taken from a real workspace, and written as a BAM
// (below) so igv.js's own alignment track draws the coverage and reads exactly as it does for a
// BAM in the console.

import { IGV_LOCUS } from "../../demo";

/** GRCm39 chromosome sizes (UCSC mm39), so igv.js needs no genome from the network. */
export const MM39_CHROM_SIZES = [
  ["chr1", 195154279], ["chr2", 181755017], ["chr3", 159745316], ["chr4", 156860686],
  ["chr5", 151758149], ["chr6", 149588044], ["chr7", 144995196], ["chr8", 130127694],
  ["chr9", 124359700], ["chr10", 130530862], ["chr11", 121973369], ["chr12", 120092757],
  ["chr13", 120883175], ["chr14", 125139656], ["chr15", 104073951], ["chr16", 98008968],
  ["chr17", 95294699], ["chr18", 90720763], ["chr19", 61420004], ["chrX", 169476592],
  ["chrY", 91455967], ["chrM", 16299],
] as const;

const CHROM = IGV_LOCUS.chrom;

/**
 * Snap25 as RefSeq has it: NM_011428.4 on mm39 (UCSC ncbiRefSeqCurated, 0-based half-open, as
 * igv.js takes them). 8 exons, the 5th being exon 5b, the adult-brain splice form; long 3′ UTR.
 */
const EXONS: [number, number][] = [
  [136_555_373, 136_555_520],
  [136_597_987, 136_598_121],
  [136_600_230, 136_600_272],
  [136_605_492, 136_605_541],
  [136_611_976, 136_612_094],
  [136_615_814, 136_615_940],
  [136_619_255, 136_619_400],
  [136_622_994, 136_624_340],
];

export const GENE_FEATURES = [
  {
    chr: CHROM,
    start: EXONS[0][0],
    end: EXONS[EXONS.length - 1][1],
    name: IGV_LOCUS.gene,
    strand: "+",
    cdStart: 136_598_049,
    cdEnd: 136_623_063,
    exons: EXONS.map(([start, end]) => ({ start, end })),
  },
];

/** Small deterministic PRNG so the reads are the same on every render. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const READ_LEN = 76;

/** Transcript coordinate (0-based, along concatenated exons) → genome position (0-based). */
function genomeAt(t: number) {
  let acc = 0;
  for (let i = 0; i < EXONS.length; i++) {
    const [s, e] = EXONS[i];
    const len = e - s;
    if (t < acc + len) return { exon: i, pos: s + (t - acc) };
    acc += len;
  }
  return null;
}

/** One read starting at transcript position t: CIGAR with N gaps where it crosses junctions. */
function readAt(t: number) {
  const start = genomeAt(t);
  if (start == null) return null;
  const ops: string[] = [];
  let left = READ_LEN;
  let exon = start.exon;
  let pos = start.pos;
  while (left > 0) {
    const [, e] = EXONS[exon];
    const take = Math.min(left, e - pos);
    ops.push(`${take}M`);
    left -= take;
    if (left > 0) {
      if (exon + 1 >= EXONS.length) return null;
      ops.push(`${EXONS[exon + 1][0] - e}N`);
      exon++;
      pos = EXONS[exon][0];
    }
  }
  return { pos: start.pos + 1, cigar: ops.join("") };
}

/** The demo reads, sorted by position: SAM-style 1-based `pos`, CIGAR string, flag. */
function demoReads(n: number) {
  const rand = rng(25);
  const txLen = EXONS.reduce((a, [s, e]) => a + (e - s), 0);
  const reads: { pos: number; cigar: string; flag: number }[] = [];
  while (reads.length < n) {
    // Even coverage along the transcript, so each exon shows its own peak at the whole-gene
    // view. (A polyA library's 3′ bias piled most reads into the last exon and flattened the
    // rest of the coverage track.)
    const t = Math.floor(rand() * (txLen - READ_LEN));
    const r = readAt(t);
    if (r) reads.push({ ...r, flag: rand() < 0.5 ? 0 : 16 });
  }
  return reads.sort((a, b) => a.pos - b.pos);
}

// --- BAM writer -------------------------------------------------------------------------------
// igv.js reads alignments from BAM only, so the reads are written as a small BAM: binary records
// (SAM spec §4.2, no SEQ/QUAL), BGZF-framed with *stored* deflate blocks, which any inflater
// reads, so no compressor is needed.

const CIGAR_OPS: Record<string, number> = { M: 0, I: 1, D: 2, N: 3, S: 4 };

/** SAM spec §5.3: the UCSC bin of a 0-based, half-open interval. */
function reg2bin(beg: number, end: number) {
  end--;
  if (beg >> 14 === end >> 14) return ((1 << 15) - 1) / 7 + (beg >> 14);
  if (beg >> 17 === end >> 17) return ((1 << 12) - 1) / 7 + (beg >> 17);
  if (beg >> 20 === end >> 20) return ((1 << 9) - 1) / 7 + (beg >> 20);
  if (beg >> 23 === end >> 23) return ((1 << 6) - 1) / 7 + (beg >> 23);
  if (beg >> 26 === end >> 26) return ((1 << 3) - 1) / 7 + (beg >> 26);
  return 0;
}

class Bytes {
  private buf = new Uint8Array(1 << 16);
  private view = new DataView(this.buf.buffer);
  length = 0;
  private grow(n: number) {
    if (this.length + n <= this.buf.length) return;
    const next = new Uint8Array(Math.max(this.buf.length * 2, this.length + n));
    next.set(this.buf);
    this.buf = next;
    this.view = new DataView(next.buffer);
  }
  u8(v: number) { this.grow(1); this.view.setUint8(this.length, v); this.length += 1; }
  u16(v: number) { this.grow(2); this.view.setUint16(this.length, v, true); this.length += 2; }
  i32(v: number) { this.grow(4); this.view.setInt32(this.length, v, true); this.length += 4; }
  u32(v: number) { this.grow(4); this.view.setUint32(this.length, v >>> 0, true); this.length += 4; }
  str(s: string) { for (let i = 0; i < s.length; i++) this.u8(s.charCodeAt(i)); }
  bytes() { return this.buf.subarray(0, this.length); }
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(data: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** BGZF (SAM spec §4.1): gzip members with a BC extra field; here each holds one stored block. */
function bgzf(data: Uint8Array) {
  const out = new Bytes();
  const CHUNK = 60_000;
  for (let off = 0; off < data.length; off += CHUNK) {
    const chunk = data.subarray(off, Math.min(off + CHUNK, data.length));
    const cdata = 5 + chunk.length; // stored block: BFINAL/BTYPE byte, LEN, NLEN, bytes
    out.u8(0x1f); out.u8(0x8b); out.u8(8); out.u8(4); // gzip magic, deflate, FEXTRA
    out.u32(0); out.u8(0); out.u8(0xff); // MTIME, XFL, OS
    out.u16(6); out.u8(66); out.u8(67); out.u16(2); // XLEN, "BC", SLEN
    out.u16(18 + cdata + 8 - 1); // BSIZE: block size - 1
    out.u8(1); out.u16(chunk.length); out.u16(~chunk.length & 0xffff);
    for (let i = 0; i < chunk.length; i++) out.u8(chunk[i]);
    out.u32(crc32(chunk)); out.u32(chunk.length);
  }
  // The empty BGZF EOF block.
  for (const b of [31, 139, 8, 4, 0, 0, 0, 0, 0, 255, 6, 0, 66, 67, 2, 0, 27, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0]) out.u8(b);
  return out.bytes();
}

/** The demo reads as a coordinate-sorted BAM. */
export function demoBam(n = 1500) {
  const bam = new Bytes();
  const text = "@HD\tVN:1.6\tSO:coordinate\n";
  bam.str("BAM\x01");
  bam.i32(text.length);
  bam.str(text);
  bam.i32(MM39_CHROM_SIZES.length);
  for (const [name, len] of MM39_CHROM_SIZES) {
    bam.i32(name.length + 1);
    bam.str(name);
    bam.u8(0);
    bam.i32(len);
  }
  const refID = MM39_CHROM_SIZES.findIndex(([c]) => c === CHROM);
  demoReads(n).forEach((r, i) => {
    const name = `MB_cortex_rep1.${i + 1}`;
    const ops = [...r.cigar.matchAll(/(\d+)([MIDNS])/g)].map(([, len, op]) => [Number(len), op] as const);
    const refLen = ops.reduce((a, [len, op]) => a + (op === "M" || op === "D" || op === "N" ? len : 0), 0);
    const beg = r.pos - 1;
    const tag = 3 + 1; // NH:C:1
    bam.i32(32 + name.length + 1 + ops.length * 4 + tag);
    bam.i32(refID);
    bam.i32(beg);
    bam.u8(name.length + 1);
    bam.u8(255); // MAPQ
    bam.u16(reg2bin(beg, beg + refLen));
    bam.u16(ops.length);
    bam.u16(r.flag);
    bam.i32(0); // l_seq: SEQ and QUAL are "*"
    bam.i32(-1); // next refID
    bam.i32(-1); // next pos
    bam.i32(0); // tlen
    bam.str(name);
    bam.u8(0);
    for (const [len, op] of ops) bam.u32((len << 4) | CIGAR_OPS[op]);
    bam.str("NHC");
    bam.u8(1);
  });
  return bgzf(bam.bytes());
}
