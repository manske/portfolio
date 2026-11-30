// The icon the console shows for a data node (components/ldata/icons/NodeIcon + FileIcon):
// folders get the colour folder with the row icon shadow, a mounted S3 bucket's root the bucket
// in juicy pink (LdataNodeType.Mount, s3BucketIcon), files are matched by extension.
import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { S3_MOUNT } from "../../demo";
import { AlignmentFile2 } from "../../vendor/components/icons/alignmentFile2";
import { Bucket1 } from "../../vendor/components/icons/bucket1";
import { FolderColor } from "../../vendor/components/icons/folderColor";
import { GeneAnnotation2 } from "../../vendor/components/icons/geneAnnotation2";
import { H5adColorFile } from "../../vendor/components/icons/h5adColorFile";
import { PdbIcon } from "../../vendor/components/icons/pdbIcon";
import { SequenceFile } from "../../vendor/components/icons/sequenceFile";
import { WigFile } from "../../vendor/components/icons/wigFile";
import cheems from "./cheems.webp";

/** theme.components.dataRow.iconShadow (console src/theme.tsx). */
const iconShadow: React.CSSProperties = { filter: "drop-shadow(0px 1px 1px rgba(107, 119, 140, 0.16))" };

export function NodeIcon({
  name,
  kind,
  selected = false,
}: {
  name: string;
  kind: "folder" | "file" | "shared";
  /** The row itself is selected (the accent fill, not a parent of the selection's lighter
   *  fill): a single-colour icon turns white with the text. */
  selected?: boolean;
}) {
  if (kind === "shared") return <Icon.Users className="icon" />;
  // Design change (Nathan, 2026-11-29): white on a selected row (live, it stays juicy pink).
  if (kind === "folder" && name === S3_MOUNT)
    return (
      <Bucket1
        className={classNames("icon", "color-icon")}
        style={{ color: selected ? "var(--color-light-neutral-00, #fff)" : "var(--color-juicy-pink-500)" }}
      />
    );
  if (kind === "folder") return <FolderColor className={classNames("icon", "color-icon")} style={iconShadow} />;
  const n = name.toLowerCase();
  // LatchIcons.Cheems: the console's .cheems easter egg, an image (its webp copied beside this
  // file, as the sync script can't copy an icon that imports an asset).
  if (/\.cheems/.test(n))
    return (
      <div className={classNames("icon", "lucide", "color-icon")} style={iconShadow}>
        <img src={cheems.src} alt="" />
      </div>
    );
  if (/\.pdb$/.test(n)) return <PdbIcon className={classNames("icon", "color-icon")} style={iconShadow} />;
  if (/\.(gtf|gff|gff3|broadpeak|narrowpeak|genepred|bedmethyl|bigbed|bb)(\.gz)?$/.test(n))
    return <GeneAnnotation2 className="icon" />;
  if (/\.(bam|sam|cram|bed|vcf)(\.gz)?$/.test(n)) return <AlignmentFile2 className="icon" />;
  if (/\.(fa|fastq|fasta|fq|fna|gb|gbk)(\.gz)?$/.test(n)) return <SequenceFile className="icon" />;
  if (/\.(bw|bigwig|wig|bedgraph)(\.gz)?$/.test(n)) return <WigFile />;
  if (/\.json$/.test(n)) return <Icon.FileJson2 className="icon" />;
  if (/\.(tsv|csv|xlsx)$/.test(n)) return <Icon.FileSpreadsheet className="icon" />;
  if (/\.txt$/.test(n)) return <Icon.FileText className="icon" />;
  if (/\.h5ad$/.test(n))
    return <H5adColorFile className={classNames("icon", "color-icon")} style={iconShadow} />;
  return <Icon.File />;
}
