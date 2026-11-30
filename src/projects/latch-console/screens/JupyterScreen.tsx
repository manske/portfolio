"use client";

// JupyterLab, as a running pod opens it: open-source JupyterLab 4 in its default light theme,
// the file browser on the workspace's Latch Data mount (/ldata) and a notebook reading
// mouse_brain.h5ad. No live pod to compare against (starting one costs money), so layout and
// colours follow JupyterLab 4's public source (theme-light-extension variables.css, core layout);
// styles in pods/jupyter.module.css. Icons are close lucide stand-ins for JupyterLab's own.

import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { NOTEBOOK, OUTPUTS_FOLDER, OUTPUTS_ITEMS, ROOT_ITEMS } from "../demo";
import cls from "./pods/jupyter.module.css";

const NOTEBOOK_FILE = `${NOTEBOOK.toLowerCase().replace(/ /g, "_")}.ipynb`;
const H5AD = ROOT_ITEMS.find((i) => i.name.endsWith(".h5ad"))!.name;

const MENUS = [
  "File",
  "Edit",
  "View",
  "Run",
  "Kernel",
  "Tabs",
  "Settings",
  "Help",
];

const MODIFIED: Record<string, string> = {
  ldata: "2 minutes ago",
  "demo-lab-rnaseq": "3 days ago",
  "Mouse brain Visium": "3 days ago",
  "nf-core rnaseq outputs": "2 days ago",
  References: "last month",
  [H5AD]: "yesterday",
  "sample_metadata.csv": "3 days ago",
  "README.md": "last week",
  "Grin1_alphafold.pdb": "last week",
  "lab_mascot.cheems": "last year",
  [NOTEBOOK_FILE]: "seconds ago",
  // The pipeline's outputs, written when the run finished.
  ...Object.fromEntries(OUTPUTS_ITEMS.map((i) => [i.name, "2 days ago"])),
};

/** jp-JupyterIcon, the top-left logo. */
function JupyterMark() {
  return (
    <svg viewBox="0 0 38 44" width="16" height="18" aria-hidden>
      <path
        fill="#F37726"
        d="M19 31.4c-6.4 0-12-2.3-14.9-5.7a16 16 0 0 0 29.8 0C31 29.1 25.4 31.4 19 31.4zM19 12.6c6.4 0 12 2.3 14.9 5.7a16 16 0 0 0-29.8 0C7 14.9 12.6 12.6 19 12.6z"
      />
      <circle cx="31.5" cy="4.2" r="2.6" fill="#989798" />
      <circle cx="5" cy="40" r="3.2" fill="#6F7070" />
      <circle cx="4.6" cy="6.7" r="2" fill="#616262" />
    </svg>
  );
}

/** ui-components notebook icon (orange). */
function NotebookIcon() {
  return (
    <svg viewBox="0 0 22 22" className={cls["ico"]} aria-hidden>
      <path
        fill="#EF6C00"
        d="M18.7 3.3v15.4H3.3V3.3h15.4m1.5-1.5H1.8v18.3h18.3l.1-18.3z"
      />
      <path fill="#EF6C00" d="M16.5 16.5l-5.4-4.3-5.6 4.3v-11h11z" />
    </svg>
  );
}

/** ui-components folder icon (filled grey). */
function FolderIcon() {
  return (
    <svg viewBox="0 0 24 24" className={cls["ico"]} aria-hidden>
      <path
        fill="#616161"
        d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"
      />
    </svg>
  );
}

function FileIcon({ name }: { name: string }) {
  if (name.endsWith(".ipynb")) return <NotebookIcon />;
  if (name.endsWith(".csv"))
    return <Icon.Sheet className={cls["ico"]} style={{ color: "#4caf50" }} />;
  if (name.endsWith(".md"))
    return (
      <Icon.FileText className={cls["ico"]} style={{ color: "#7b1fa2" }} />
    );
  return <Icon.File className={cls["ico"]} style={{ color: "#616161" }} />;
}

/** A tiny Python highlighter for the demo cells (CodeMirror's jupyter theme colours). */
export function Py({ code }: { code: string }) {
  const parts = code.split(
    /(#[^\n]*|"[^"]*"|\b(?:import|as|from|def|return|for|in)\b|\b\d[\d_]*\b|[=+*])/g,
  );
  return (
    <>
      {parts.map((p, i) => {
        if (!p) return null;
        const c = p.startsWith("#")
          ? "com"
          : p.startsWith('"')
            ? "str"
            : /^(import|as|from|def|return|for|in)$/.test(p)
              ? "kw"
              : /^\d/.test(p)
                ? "num"
                : /^[=+*]$/.test(p)
                  ? "op"
                  : null;
        return c ? (
          <span key={i} className={cls[c]}>
            {p}
          </span>
        ) : (
          p
        );
      })}
    </>
  );
}

export function CodeCell({
  n,
  code,
  out,
  active,
}: {
  n?: number;
  code: string;
  out?: string;
  active?: boolean;
}) {
  return (
    <div className={classNames({ [cls["cell-active"]]: active })}>
      <div className={cls["cell"]}>
        <div className={cls["collapser"]} />
        <div className={cls["prompt"]}>[{n ?? " "}]:</div>
        <div className={cls["editor"]}>
          <Py code={code} />
        </div>
      </div>
      {out && (
        <div className={cls["cell"]}>
          <div className={cls["collapser"]} />
          <div className={cls["prompt-out"]}>[{n}]:</div>
          <div className={cls["output"]}>{out}</div>
        </div>
      )}
    </div>
  );
}

/** The notebook's own cells (the screen's default). */
function DefaultCells() {
  return (
    <>
      <div className={cls["cell"]}>
        <div className={cls["collapser"]} />
        <div className={cls["prompt"]} />
        <div className={cls["markdown"]}>
          <div className={cls["h1"]}>{NOTEBOOK}</div>
          The Visium section in <code>/ldata/{H5AD}</code>, read straight from
          Latch Data.
        </div>
      </div>
      <CodeCell
        n={1}
        code={`import scanpy as sc\n\nadata = sc.read_h5ad("/ldata/${H5AD}")\nadata`}
        out={
          "AnnData object with n_obs × n_vars = 2698 × 32285\n" +
          "    obs: 'in_tissue', 'array_row', 'array_col', 'region'\n" +
          "    var: 'gene_ids', 'feature_types', 'genome'\n" +
          "    uns: 'spatial'\n" +
          "    obsm: 'spatial'"
        }
      />
      <CodeCell
        n={2}
        code={`sc.pp.normalize_total(adata)\nsc.pp.log1p(adata)\nsc.pp.highly_variable_genes(adata, n_top_genes=2000)`}
      />
      <CodeCell
        active
        code={`# Cluster the spots, then plot them on the tissue\nsc.pp.pca(adata)\nsc.pp.neighbors(adata)\nsc.tl.leiden(adata, key_added="cluster")\nsc.pl.spatial(adata, color="cluster")`}
      />
    </>
  );
}

const TOOL = (I: Icon.LucideIcon, title: string) => (
  <div className={cls["tool"]} title={title} key={title}>
    <I className={cls["ico"]} />
  </div>
);

export { NOTEBOOK_FILE as JUPYTER_NOTEBOOK_FILE, H5AD as JUPYTER_H5AD };

/** Optional overrides, so an animation can drive the screen. Leaving them out renders the screen
 *  as it is: the browser on /ldata with the notebook selected, the notebook's cells, kernel idle. */
export type JupyterScreenProps = {
  /** The file browser's folder: the server's home (which holds the `ldata` mount), /ldata, or
   *  the pipeline's outputs folder inside it. */
  dir?: "home" | "ldata" | "outputs";
  /** The file browser's width (JupyterLab's sidebar is resizable; 250 is the screen's default). */
  browserWidth?: number;
  /** The selected row in the file browser (null: none). */
  selected?: string | null;
  /** The notebook's cells, in place of the default ones. */
  cells?: React.ReactNode;
  kernelBusy?: boolean;
  /** The notebook's mode and the editor position, as the status bar shows them. */
  mode?: "Command" | "Edit";
  lnCol?: string;
  /** Replaces the whole main area (dock tabs, toolbar, notebook), e.g. with terminals. */
  main?: React.ReactNode;
  /** Files added to the listing (sorted in with the rest), with their "Last Modified". */
  extraFiles?: { name: string; modified: string }[];
  /** The status bar for a terminal in focus: its terminal count, no kernel or editor position. */
  terminals?: number;
};

export function JupyterScreen({
  dir = "ldata",
  browserWidth,
  selected = NOTEBOOK_FILE,
  cells,
  kernelBusy = false,
  mode = "Command",
  lnCol = "Ln 1, Col 1",
  main,
  extraFiles = [],
  terminals,
}: JupyterScreenProps = {}) {
  const modified = {
    ...MODIFIED,
    ...Object.fromEntries(extraFiles.map((f) => [f.name, f.modified])),
  };
  const files: { name: string; kind: string }[] =
    dir === "home"
      ? [{ name: "ldata", kind: "folder" }]
      : dir === "outputs"
        ? [
            ...OUTPUTS_ITEMS.filter((i) => i.kind === "folder"),
            ...[
              ...OUTPUTS_ITEMS.filter((i) => i.kind === "file"),
              ...extraFiles.map((f) => ({ name: f.name, kind: "file" })),
            ].sort((a, b) => a.name.localeCompare(b.name)),
          ]
        : [
          ...ROOT_ITEMS.filter((i) => i.kind === "folder"),
          ...[
            ...ROOT_ITEMS.filter((i) => i.kind === "file"),
            { name: NOTEBOOK_FILE, kind: "file" },
            ...extraFiles.map((f) => ({ name: f.name, kind: "file" })),
          ].sort((a, b) => a.name.localeCompare(b.name)),
        ];

  return (
    <div className={cls["lab"]}>
      <div className={cls["top"]}>
        <div className={cls["logo"]}>
          <JupyterMark />
        </div>
        <div className={cls["menu"]}>
          {MENUS.map((m) => (
            <div key={m} className={cls["menu-item"]}>
              {m}
            </div>
          ))}
        </div>
      </div>

      <div className={cls["body"]}>
        <div className={cls["tabs"]}>
          <div className={cls["tab-on"]} title="File Browser">
            <Icon.Folder className={cls["ico"]} />
          </div>
          <div className={cls["tab"]} title="Running Terminals and Kernels">
            <Icon.CircleStop className={cls["ico"]} />
          </div>
          <div className={cls["tab"]} title="Table of Contents">
            <Icon.ListTree className={cls["ico"]} />
          </div>
          <div className={cls["tab"]} title="Extension Manager">
            <Icon.Puzzle className={cls["ico"]} />
          </div>
        </div>

        <div className={cls["browser"]} style={browserWidth != null ? { width: browserWidth } : undefined}>
          <div className={cls["toolbar"]}>
            <div className={cls["new-launcher"]} title="New Launcher">
              <Icon.Plus className={cls["ico-sm"]} />
            </div>
            {TOOL(Icon.FolderPlus, "New Folder")}
            {TOOL(Icon.Upload, "Upload Files")}
            {TOOL(Icon.RefreshCw, "Refresh the file browser")}
          </div>
          <div className={cls["filter"]}>
            <Icon.Search className={cls["ico-sm"]} />
            Filter files by name
          </div>
          <div className={cls["crumbs"]} data-jp-dir={dir}>
            <span>
              <Icon.House
                className={cls["ico-sm"]}
                style={{ verticalAlign: -2 }}
              />
              {" / "}
            </span>
            {dir !== "home" && (
              <>
                ldata
                <span> /</span>
              </>
            )}
            {dir === "outputs" && (
              <>
                {" "}
                {OUTPUTS_FOLDER}
                <span> /</span>
              </>
            )}
          </div>
          <div className={cls["list-head"]}>
            <span>Name ▴</span>
            <span>Last Modified</span>
          </div>
          {files.map((f) => (
            <div
              key={f.name}
              className={cls[f.name === selected ? "item-on" : "item"]}
              data-jp-item={f.name}
            >
              {f.kind === "folder" ? (
                <FolderIcon />
              ) : (
                <FileIcon name={f.name} />
              )}
              <span className={cls["item-name"]}>{f.name}</span>
              <span className={cls["item-date"]}>{modified[f.name]}</span>
            </div>
          ))}
        </div>

        {main ?? (
          <div className={cls["main"]}>
            <div className={cls["dock-tabs"]}>
              <div className={cls["dock-tab"]}>
                <NotebookIcon />
                <span className={cls["item-name"]}>{NOTEBOOK_FILE}</span>
                <Icon.X className={classNames(cls["ico-sm"], cls["close"])} />
              </div>
              <div className={cls["dock-tab-off"]}>
                <Icon.Rocket className={cls["ico-sm"]} />
                <span className={cls["item-name"]}>Launcher</span>
                <Icon.X className={classNames(cls["ico-sm"], cls["close"])} />
              </div>
            </div>
            <div className={cls["nb-toolbar"]}>
              {TOOL(Icon.Save, "Save and create checkpoint")}
              {TOOL(Icon.Plus, "Insert a cell below")}
              {TOOL(Icon.Scissors, "Cut this cell")}
              {TOOL(Icon.Copy, "Copy this cell")}
              {TOOL(Icon.ClipboardPaste, "Paste this cell from the clipboard")}
              {TOOL(Icon.Play, "Run this cell and advance")}
              {TOOL(Icon.Square, "Interrupt the kernel")}
              {TOOL(Icon.RotateCw, "Restart the kernel")}
              {TOOL(Icon.FastForward, "Restart the kernel and run all cells")}
              <div className={cls["cell-type"]}>
                Code
                <Icon.ChevronDown
                  className={cls["ico-sm"]}
                  style={{ position: "absolute", right: 4 }}
                />
              </div>
              <div className={cls["kernel"]}>
                Python 3 (ipykernel)
                <div
                  className={cls["kernel-dot"]}
                  title={kernelBusy ? "Kernel Busy" : "Kernel Idle"}
                  data-busy={kernelBusy || undefined}
                />
              </div>
            </div>

            <div className={cls["notebook"]}>{cells ?? <DefaultCells />}</div>
          </div>
        )}

        <div className={cls["tabs-right"]}>
          <div className={cls["tab"]} title="Property Inspector">
            <Icon.Wrench className={cls["ico"]} />
          </div>
          <div className={cls["tab"]} title="Debugger">
            <Icon.Bug className={cls["ico"]} />
          </div>
        </div>
      </div>

      <div className={cls["status"]}>
        <span>Simple</span>
        <div className={cls["switch"]} />
        <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {terminals ?? 0} <Icon.SquareTerminal className={cls["ico-sm"]} /> 1{" "}
          <Icon.Cog className={cls["ico-sm"]} />
        </span>
        {terminals == null && (
          <span>Python 3 (ipykernel) | {kernelBusy ? "Busy" : "Idle"}</span>
        )}
        <div className={cls["status-right"]}>
          {terminals == null && (
            <>
              <span>Mode: {mode}</span>
              <span>{lnCol}</span>
              <span>{NOTEBOOK_FILE}</span>
            </>
          )}
          <Icon.Bell className={cls["ico-sm"]} />
        </div>
      </div>
    </div>
  );
}
