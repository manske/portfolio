// One made-up project that every console replica shows, so the same files and samples appear
// on every screen (and none of a real workspace's data does). A mouse brain study: bulk RNA-seq
// of three regions, plus the Visium section the h5ad case study uses.

export const WORKSPACE = "Demo Lab";

export const SAMPLES = [
  // The study compares brain regions: two replicates of each, so rep1 and rep2 are repeats of the
  // same region, each from its own mouse (every mouse gives all three regions: a paired design).
  // `animal` and `rin` (RNA integrity number, the quality check before sequencing) are what the
  // Registry knows that the sample name doesn't. (Design change, Nathan 2026-11-28: was
  // Control/Aged per region, which made the "replicates" one sample per group.)
  { id: "MB_cortex_rep1", region: "Cortex", replicate: 1, animal: "M01", rin: 9.1 },
  { id: "MB_cortex_rep2", region: "Cortex", replicate: 2, animal: "M02", rin: 8.8 },
  { id: "MB_hippocampus_rep1", region: "Hippocampus", replicate: 1, animal: "M01", rin: 8.6 },
  { id: "MB_hippocampus_rep2", region: "Hippocampus", replicate: 2, animal: "M02", rin: 9.3 },
  { id: "MB_thalamus_rep1", region: "Thalamus", replicate: 1, animal: "M01", rin: 8.9 },
  { id: "MB_thalamus_rep2", region: "Thalamus", replicate: 2, animal: "M02", rin: 9.0 },
] as const;

/**
 * The Registry component's own view of the same table: every region and mouse in the study, with
 * more of what the lab records about each sample (sex, age, sequencing batch). The six SAMPLES
 * above are the first two replicates of the first three regions, with the same animal and RIN.
 * (Design change, Nathan 2026-11-29: more records and columns, so the table can scroll and filter.)
 */
const REGISTRY_REGIONS = ["Cortex", "Hippocampus", "Thalamus", "Striatum", "Cerebellum"] as const;
const REGISTRY_RIN: Record<(typeof REGISTRY_REGIONS)[number], number[]> = {
  Cortex: [9.1, 8.8, 8.4, 9.0],
  Hippocampus: [8.6, 9.3, 8.9, 8.2],
  Thalamus: [8.9, 9.0, 8.7, 9.2],
  Striatum: [8.5, 9.1, 8.8, 8.3],
  Cerebellum: [9.4, 8.7, 9.0, 8.6],
};
export const REGISTRY_RECORDS = REGISTRY_REGIONS.flatMap((region) =>
  [1, 2, 3, 4].map((replicate) => ({
    id: `MB_${region.toLowerCase()}_rep${replicate}`,
    region,
    replicate,
    animal: `M0${replicate}`,
    rin: REGISTRY_RIN[region][replicate - 1]!,
    sex: replicate % 2 === 1 ? "Male" : "Female",
    age: replicate <= 2 ? 12 : 14,
    batch: replicate <= 2 ? "B1" : "B2",
    // The bulk RNA-seq run uses the six SAMPLES; the study's other sections went to single-nucleus
    // RNA-seq and ATAC-seq (so a filter on Assay finds exactly the run's six).
    assay: SAMPLES.some((x) => x.id === `MB_${region.toLowerCase()}_rep${replicate}`)
      ? "Bulk RNA-seq"
      : replicate <= 2
        ? "snRNA-seq"
        : "ATAC-seq",
  })),
);
export type RegistryRecord = {
  id: string;
  region: string;
  replicate: number;
  animal: string;
  rin: number;
  sex?: string;
  age?: number;
  batch?: string;
  assay?: string;
};

export const fastq = (sample: string, read: 1 | 2) => `${sample}_R${read}.fastq.gz`;
export const bam = (sample: string) => `${sample}.markdup.sorted.bam`;
export const bigwig = (sample: string) => `${sample}.bigWig`;

/** The lab's own S3 bucket, mounted in Latch Data (the Data page's "Mount S3 Bucket"): the FASTQs
 *  stay where the sequencing core delivered them. Its root is drawn with the bucket icon. */
export const S3_MOUNT = "demo-lab-rnaseq";

/** The Data screen's top level, folders first (the console sorts them that way). */
export const ROOT_ITEMS = [
  { name: "Shared with Me", kind: "shared" },
  { name: S3_MOUNT, kind: "folder" },
  { name: "Mouse brain Visium", kind: "folder" },
  { name: "nf-core rnaseq outputs", kind: "folder" },
  { name: "References", kind: "folder" },
  { name: "mouse_brain.h5ad", kind: "file" },
  // AlphaFold's model of mouse GluN1 (Grin1, UniProt P35438), and the console's .cheems easter egg.
  { name: "Grin1_alphafold.pdb", kind: "file" },
  { name: "lab_mascot.cheems", kind: "file" },
  { name: "sample_metadata.csv", kind: "file" },
  { name: "README.md", kind: "file" },
] as const;

/** Inside "nf-core rnaseq outputs": the pipeline's report folders and each sample's BAM. */
export const OUTPUTS_FOLDER = "nf-core rnaseq outputs";
export const OUTPUTS_ITEMS = [
  { name: "multiqc", kind: "folder" },
  { name: "pipeline_info", kind: "folder" },
  ...SAMPLES.map((x) => ({ name: bam(x.id), kind: "file" as const })),
] as const;

export const REFERENCES = ["GRCm39.primary_assembly.fa", "gencode.vM33.annotation.gtf"] as const;

/** The gene the IGV preview opens on. */
export const IGV_LOCUS = { gene: "Snap25", chrom: "chr2", start: 136_552_000, end: 136_628_000 } as const;

export const REGISTRY_TABLE = "Mouse brain samples";
export const WORKFLOW = { name: "nf-core/rnaseq", version: "3.14.0" } as const;
export const PODS = [
  // A big machine (the Data → Pods loop sorts six BAMs at once across its 64 cores).
  { name: "Mouse brain analysis", status: "Dormant", cores: 64, memory: "256 GiB", disk: "0/500", region: "Oregon" },
  { name: "Visium QC", status: "Dormant", cores: 4, memory: "16 GiB", disk: "0/50", region: "Oregon" },
] as const;
export const NOTEBOOK = "Mouse brain spatial";
export const AGENT_PROMPT = "Cluster the Visium spots and plot marker genes for each region";

/** The workspace's made-up id, for latch:// paths. */
export const WORKSPACE_ID = "40211";

/** The file the Data screen has selected, as its info sidebar shows it. */
export const SELECTED_FILE = {
  name: "mouse_brain.h5ad",
  size: "1.24 GB",
  dataId: "18294517",
  versionId: "3f9c1a7e52d84b06",
  created: "3/14/2026, 10:42:18 AM",
  contentType: "application/octet-stream",
  path: `latch://${WORKSPACE_ID}.account/mouse_brain.h5ad`,
} as const;

/** The selected file's provenance, as the sidebar's event cards show it: written out of a pod
 *  over LData Fuse (Pods → Data), then last opened in the console. */
export const SELECTED_FILE_EVENTS = {
  created: { kind: "ingress", title: "Entered Data Store", ago: "3d", cause: "Pod 1482", subCause: "LData Fuse", link: true },
  last: { kind: "egress", title: "File Viewed from the Console", ago: "2h", cause: "User Sam Okafor" },
} as const;

/** The file that lands in the Data animation: a workflow output (Workflows → Data). */
export const LANDED_FILE = {
  name: bam(SAMPLES[0].id),
  size: "2.31 GB",
  dataId: "18294633",
  versionId: "a41e09c2d7f35b18",
  created: "3/17/2026, 2:08:51 PM",
  contentType: "application/octet-stream",
  path: `latch://${WORKSPACE_ID}.account/${bam(SAMPLES[0].id)}`,
} as const;

export const LANDED_FILE_EVENTS = {
  created: {
    kind: "ingress",
    title: "Entered Data Store",
    ago: "8s",
    cause: `Workflow ${WORKFLOW.name}`,
    subCause: "Mouse brain bulk RNA-seq",
    link: true,
  },
} as const;
