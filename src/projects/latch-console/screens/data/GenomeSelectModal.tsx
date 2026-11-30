// The console's "Select Reference Genome" modal (components/fileViewer/igv/select.tsx
// GenomeSelectModal + IgvGenomeSelector, in components/newModal), which opens on its own the
// first time a file is viewed with no reference and no workspace default. Same markup and
// vendored classes; display-only, with its state passed in so an animation can drive it.
// No close button or Cancel: the console hides both until a reference is set.
import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { Button } from "../../vendor/components/button";
import dd from "../../vendor/components/dropdown/index.module.css";
import modal from "../../vendor/components/newModal/index.module.css";
import g from "./genome.module.css";

/** select.tsx igvRefGenomes (the first rows; the console's list continues past what fits). */
export const IGV_REF_GENOMES = [
  { id: "hs1", name: "Human (T2T CHM13-v2.0/hs1)" },
  { id: "chm13v1.1", name: "Human (T2T CHM13-v1.1)" },
  { id: "hg38", name: "Human (GRCh38/hg38)" },
  { id: "hg38_1kg", name: "Human (hg38 1kg/GATK)" },
  { id: "hg19", name: "Human (GRCh37/hg19)" },
  { id: "hg18", name: "Human (hg18)" },
  { id: "mm39", name: "Mouse (GRCm39/mm39)" },
  { id: "mm10", name: "Mouse (GRCm38/mm10)" },
  { id: "mm9", name: "Mouse (NCBI37/mm9)" },
  { id: "rn7", name: "Rat (rn7) " },
  { id: "rn6", name: "Rat (RGCS 6.0/rn6)" },
  { id: "gorGor6", name: "Gorilla (Kamilah_GGO_v0/gorGor6) " },
  { id: "gorGor4", name: "Gorilla (gorGor4.1/gorGor4)" },
  { id: "panTro6", name: "Chimp (panTro6) (panTro6)" },
] as const;

export type GenomeModalState = {
  /** Genome id chosen in the dropdown, if any. */
  value?: string;
  dropdownOpen: boolean;
  /** Row the pointer rests on (styled as hover). */
  hoverId?: string;
};

export function GenomeSelectModal({
  state,
  open = true,
  overlayClassName,
  overlayStyle,
  dialogClassName,
}: {
  state: GenomeModalState;
  /** Exposed as data-open on the overlay, for the caller's enter / exit styles. */
  open?: boolean;
  overlayClassName?: string;
  overlayStyle?: React.CSSProperties;
  dialogClassName?: string;
}) {
  const chosen = IGV_REF_GENOMES.find((x) => x.id === state.value);
  return (
    <div
      className={classNames(modal["overlay"], overlayClassName)}
      style={{ display: "flex", ...overlayStyle }}
      data-open={String(open)}
    >
      <div className={classNames(modal["modal"], g.modal)} role="dialog" aria-label="Select Reference Genome">
        <div className={classNames(modal["modal-vert-flow"], g.vertFlow, dialogClassName)} data-anim="genome-modal">
          <div className={modal["title-row"]}>
            <div className={modal["title-stack"]}>
              <h1 className={classNames(modal["title"], g.title)}>Select Reference Genome</h1>
            </div>
            <div className={modal["pushdown"]} />
          </div>
          <div className={modal["children-container"]} style={{ overflow: "visible" }}>
            <div className={g.container}>
              <div className={g.row}>
                <label className={g.rowTitle}>Reference Genome</label>
                <div className={g.subContainer}>
                  <div className={classNames(dd["portal-container"], g.dropdownAnchor)}>
                    <Button
                      className={g.selectButton}
                      variant="secondary"
                      data-testid="genome-select"
                      iconRight={
                        state.dropdownOpen ? <Icon.ChevronUp className="icon" /> : <Icon.ChevronDown className="icon" />
                      }
                    >
                      {chosen?.name ?? "Select a genome..."}
                    </Button>
                    <div
                      className={classNames(dd["container"], dd["visible"], g.dropdown)}
                      style={{ opacity: state.dropdownOpen ? 1 : 0, pointerEvents: "none" }}
                      data-anim="genome-dropdown"
                    >
                      <div className={dd["option-row"]}>
                        <div className={dd["row-sub-container"]}>
                          <div className={dd["check-icon-placeholder"]} />
                          <div className={dd["icon-container"]}>
                            <Icon.HardDrive />
                          </div>
                          Select a file…
                        </div>
                      </div>
                      <div className={dd["separator"]} />
                      {IGV_REF_GENOMES.map((x) => (
                        <div
                          key={x.id}
                          className={classNames(dd["option-row"], state.hoverId === x.id && g.hover)}
                          data-genome={x.id}
                        >
                          <div className={dd["row-sub-container"]}>
                            <div className={dd["check-icon-placeholder"]}>{state.value === x.id && <Icon.Check />}</div>
                            {x.name}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className={modal["controls-row"]}>
            <div className={g.pushdown} />
            <Button size="md" disabled={state.value == null} data-testid="genome-save">
              Save
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
