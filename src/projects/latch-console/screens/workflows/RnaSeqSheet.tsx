// The one part of the redesigned RNA-seq samplesheet (Nathan, 2026-11-26) the filled sheet keeps:
// each sample's reads in one Files cell, "Paired End" over its two FASTQs, each with the console's
// genomic (sequence) file icon. The rest of the sheet is the console's own (WorkflowsScreen
// Samplesheet): its "Samplesheet" label, header row, cells and Add Row / Import Rows footer.
import classNames from "classnames";
import * as React from "react";

import { fastq } from "../../demo";
import { SequenceFile } from "../../vendor/components/icons/sequenceFile";
import s from "./rnaseq.module.css";

export function PairedFiles({ sample }: { sample: string }) {
  return (
    <div className={s.files}>
      <span className={s.kind}>Paired End</span>
      {([1, 2] as const).map((read) => (
        <span key={read} className={s.file}>
          <SequenceFile className={classNames("icon", s.fileIcon)} />
          <span className={s.fileName}>{fastq(sample, read)}</span>
        </span>
      ))}
    </div>
  );
}
