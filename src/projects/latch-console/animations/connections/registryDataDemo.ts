// Demo data for the Registry ↔ Data animation: the lab's mounted S3 bucket's
// contents and the info the Data picker's sidebar shows for it and for the picked FASTQ.
import { S3_MOUNT, SAMPLES, WORKSPACE_ID, fastq } from "../../demo";

/** The sample whose R1 cell is empty: the last record (added after the others were linked). */
export const TARGET_ROW = SAMPLES.length - 1;
export const TARGET_SAMPLE = SAMPLES[TARGET_ROW];
export const TARGET_FILE = fastq(TARGET_SAMPLE.id, 1);

/** Where the FASTQs are: the lab's own S3 bucket, mounted in Latch Data (demo.ts S3_MOUNT). */
export const FASTQ_FOLDER = S3_MOUNT;

/** Its contents, as the tree sorts them: each sample's R1 and R2. */
export const FASTQ_FILES = SAMPLES.flatMap((s) => [fastq(s.id, 1), fastq(s.id, 2)]);

/** The folder, as the picker's sidebar shows it (a folder has no object metadata). */
export const FOLDER_INFO = {
  name: FASTQ_FOLDER,
  dataId: "18294102",
  items: FASTQ_FILES.length,
} as const;

/** The picked FASTQ, as the picker's sidebar shows it. Uploaded in the console. */
export const FASTQ_INFO = {
  name: TARGET_FILE,
  size: "1.62 GB",
  dataId: "18294388",
  versionId: "c7d2e91f04b8a635",
  created: "3/12/2026, 4:17:05 PM",
  contentType: "application/gzip",
  path: `latch://${WORKSPACE_ID}.account/${FASTQ_FOLDER}/${TARGET_FILE}`,
} as const;

export const FASTQ_EVENTS = {
  created: { kind: "ingress", title: "Entered Data Store", ago: "5d", cause: "User Sam Okafor" },
} as const;
