"use client";

// The console's IGV file viewer (components/fileViewer/igv): its actions bar, the igv.js browser
// and the "Add track" button, with the same markup and vendored classes. The browser is igv.js
// 3.8.0 itself (the console runs a Latch fork of that version) on generated demo data:
// mm39 chromosome sizes for the genome, a BAM of demo reads, the RefSeq Snap25 gene model.

import * as Icon from "lucide-react";
import * as React from "react";

import { IGV_LOCUS } from "../../demo";
import { Button } from "../../vendor/components/button";
import { SequenceFile } from "../../vendor/components/icons/sequenceFile";
import cls from "../../vendor/components/fileViewer/igv/index.module.css";
import fix from "./fixes.module.css";
import { NodeIcon } from "./NodeIcon";
import { demoBam, GENE_FEATURES, MM39_CHROM_SIZES } from "./igvDemo";

const REFERENCE_LABEL = "Mouse (GRCm39/mm39)";

/** The console wraps these buttons in its JSS Tooltip container: a centred flex box. */
const Tip = ({ children }: { children: React.ReactNode }) => (
  <div style={{ display: "flex", alignItems: "center" }}>{children}</div>
);

/**
 * igv.js sizes its tracks from getBoundingClientRect(), which reports CSS-transformed size, but
 * lays them out in untransformed px (clientWidth etc.). Shown scaled down (the portfolio's
 * ScaledFrame), that mismatch draws the tracks at the scaled width, part-way across the viewer.
 * So for a registered igv host and everything inside it, report rects in layout px: sizes and
 * offsets from the host's corner divided by the host's current scale. Unscaled, it's a no-op.
 */
const igvHosts = new WeakSet<Element>();
let rectPatched = false;
function measureIgvInLayoutPx(hostEl: HTMLElement) {
  igvHosts.add(hostEl);
  if (rectPatched || typeof Element === "undefined") return;
  rectPatched = true;
  const orig = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = function (this: Element) {
    const r = orig.call(this);
    // The host itself (igv sizes its navbar from it) or anything in its shadow root.
    const root = this.getRootNode();
    const h = igvHosts.has(this) ? this : root instanceof ShadowRoot ? root.host : null;
    if (h == null || !igvHosts.has(h) || !(h instanceof HTMLElement)) return r;
    const hr = orig.call(h);
    const k = h.offsetWidth > 0 && hr.width > 0 ? hr.width / h.offsetWidth : 1;
    if (Math.abs(k - 1) < 0.001) return r;
    // Positions too, measured from the host's corner, so igv's x + width sums stay consistent.
    return new DOMRect(hr.x + (r.x - hr.x) / k, hr.y + (r.y - hr.y) / k, r.width / k, r.height / k);
  };
}

export function IgvViewer({
  fileName,
  onReady,
  referenceLabel = REFERENCE_LABEL,
}: {
  fileName: string;
  /** The header's reference chip: "No Reference" before one is picked (console currentReference). */
  referenceLabel?: string;
  /** Called with igv's shadow root once the browser is built (the animation reveals its tracks). */
  onReady?: (root: ShadowRoot) => void;
}) {
  const host = React.useRef<HTMLDivElement>(null);
  const onReadyRef = React.useRef(onReady);
  onReadyRef.current = onReady;

  React.useEffect(() => {
    let cancelled = false;
    let browser: unknown = null;
    const urls: string[] = [];
    const blobUrl = (data: string | Uint8Array) => {
      const u = URL.createObjectURL(new Blob([data as BlobPart]));
      urls.push(u);
      return u;
    };
    let igvLib: { removeBrowser?: (b: never) => void } | null = null;
    (async () => {
      // The ESM build: webpack resolves bare "igv" to package.json's `browser` UMD bundle,
      // whose import has no usable default export.
      const igv = (await import("igv/dist/igv.esm.js"))
        .default as typeof import("igv").default;
      igvLib = igv as never;
      if (host.current != null) measureIgvInLayoutPx(host.current);
      if (cancelled || host.current == null) return;
      browser = await igv.createBrowser(host.current, {
        reference: {
          id: "mm39",
          name: REFERENCE_LABEL,
          // A sizes-only genome (igv's "chromsizes" sequence format): no FASTA, no network.
          format: "chromsizes",
          url: blobUrl(
            MM39_CHROM_SIZES.map(([c, l]) => `${c}\t${l}`).join("\n"),
          ),
        },
        locus: `${IGV_LOCUS.chrom}:${IGV_LOCUS.start}-${IGV_LOCUS.end}`,
        tracks: [
          {
            type: "alignment",
            format: "bam",
            name: fileName,
            url: blobUrl(demoBam()),
            indexed: false,
            // The console uses igv's default window (30 kb); widened so the demo shows reads at
            // the whole-gene view.
            visibilityWindow: 100_000,
            order: 1,
          },
          {
            type: "annotation",
            name: "Refseq Curated",
            features: GENE_FEATURES,
            displayMode: "COLLAPSED",
            order: 2,
          },
        ],
      } as never);
      // Unmounted while igv was starting (e.g. React's dev double-mount): drop this browser.
      if (cancelled) igv.removeBrowser(browser as never);
      else if (host.current?.shadowRoot != null)
        onReadyRef.current?.(host.current.shadowRoot);
    })();
    return () => {
      cancelled = true;
      if (browser != null) igvLib?.removeBrowser?.(browser as never);
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [fileName]);

  return (
    <>
      <div
        className={`${cls["actions"]} ${fix["actions"]}`}
        data-v="igv-actions"
      >
        <p className={cls["title"]} data-v="igv-title">
          {/* Design change from live (Nathan, 2026-11-15): the same icon the Data tree gives this
              file (NodeIcon), not the console's separate AlignmentFile glyph. */}
          <NodeIcon name={fileName} kind="file" /> {fileName}
        </p>
        <div className="pushdown" />
        <div className={cls["sub-actions-row"]}>
          <div className={cls["reference"]} data-v="igv-reference">
            <div className={cls["reference-icon"]}>
              <SequenceFile />
            </div>
            <p>{referenceLabel}</p>
          </div>
          <Tip>
            <Button variant="text" size="tiny" iconRight={<Icon.Edit2 />} />
          </Tip>
        </div>
        <div className={cls.tick} data-v="igv-tick" />
        <span style={{ display: "contents" }} data-v="igv-defaults">
          <Button
            variant="text"
            size="tiny"
            iconLeft={<Icon.SlidersHorizontal />}
          >
            Defaults
          </Button>
        </span>
        <Button variant="text" size="tiny" iconLeft={<Icon.RotateCcw />}>
          Reset to Defaults
        </Button>
      </div>
      <div className={cls["igv"]} data-v="igv">
        <div ref={host} />
        <div className={cls["add-track-button"]} data-v="igv-add-track">
          <Button variant="text" size="tiny" iconLeft={<Icon.PlusSquare />}>
            Add track
          </Button>
        </div>
      </div>
    </>
  );
}
