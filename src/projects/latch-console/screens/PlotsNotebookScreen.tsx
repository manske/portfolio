"use client";

// A Plots notebook ("layout") in edit mode (console pages/PlotsNotebook): the header with the
// tabs and Run All, the outline on the left, and the cells: a markdown cell, a code cell that
// loads the AnnData, and a code cell whose w_h5 widget is the portfolio's h5ad viewer replica.
// The session is connected and every cell has run; the right sidebar is collapsed, as on the
// Plots home (both read the same stored state). Demo content from demo.ts.
import * as Icon from "lucide-react";
import * as React from "react";

import { ViewerReplica } from "../../h5ad-viewer/viewer/ViewerReplica";
import { NOTEBOOK } from "../demo";
import { AppShell } from "../shell/AppShell";
import { Button } from "../vendor/components/button";
import page from "../vendor/pages/PlotsNotebook/index.module.css";
import { CodeCell, MarkdownCell, NewCellBarInline, NewCellBarLastRow } from "./plots/cells";
import { NotebookHeader } from "./plots/NotebookHeader";
import { NotebookNavtree, OutlineNode } from "./plots/NotebookNavtree";
import { CollapsedSidebar } from "./PlotsScreen";

const INTRO_SOURCE = `# ${NOTEBOOK}
Visium section of an adult mouse brain (coronal). Spots are clustered with Leiden on the top 2,000 variable genes; open the viewer to color by cluster or gene, lasso regions and annotate them.`;

const LOAD_SOURCE = `import scanpy as sc
from latch.ldata.path import LPath

adata = sc.read_h5ad(LPath("latch:///mouse_brain.h5ad").download())

sc.pp.neighbors(adata, n_neighbors=15)
sc.tl.leiden(adata, resolution=0.8)`;

const VIEWER_SOURCE = `from lplots.widgets.h5 import w_h5

viewer = w_h5(label="${NOTEBOOK}", ann_data=adata)`;

const OUTLINE: OutlineNode[] = [
  {
    kind: "header",
    title: NOTEBOOK,
    children: [
      { kind: "cell", name: "Load Visium data", icon: <Icon.Hammer /> },
      { kind: "cell", name: "Spatial viewer", icon: <Icon.Hammer />, hasWidgets: true },
    ],
  },
];

const TABS = ["Spatial", "Marker genes"];

export function PlotsNotebookScreen() {
  return (
    <AppShell active="plots">
      <div style={{ display: "flex", flex: 1, minHeight: 0, minWidth: 0 }}>
        <div className={page["page-container"]}>
          <div className={page["container"]} data-testid="notebook-container">
            <NotebookHeader title={NOTEBOOK} colors={["#327E09", "#FFC6A9"]} tabs={TABS} activeTab={0} />

            <div className={page["work-area"]}>
              <NotebookNavtree outline={OUTLINE} />
              <div className={`${page["plot-layout"]} ${page["dev-mode"]}`} data-testid="plot-layout">
                <div className={page["cells-container"]}>
                  <NewCellBarInline id="new-cell-bar-1" />
                  <MarkdownCell cellId="intro" source={INTRO_SOURCE} testId="markdown-cell">
                    <h1>{NOTEBOOK}</h1>
                    <p>
                      Visium section of an adult mouse brain (coronal). Spots are clustered with Leiden on the top
                      2,000 variable genes; open the viewer to color by cluster or gene, lasso regions and annotate
                      them.
                    </p>
                  </MarkdownCell>

                  <NewCellBarInline id="new-cell-bar-2" />
                  <CodeCell
                    cellId="load"
                    tfId={1}
                    runCount={1}
                    name="Load Visium data"
                    source={LOAD_SOURCE}
                    outputs={["adata"]}
                    testId="code-cell"
                  />

                  <NewCellBarInline id="new-cell-bar-3" />
                  <CodeCell
                    cellId="viewer"
                    tfId={2}
                    runCount={1}
                    name="Spatial viewer"
                    source={VIEWER_SOURCE}
                    outputs={["viewer"]}
                    collapsed
                    widgets={<ViewerReplica dataset="mouse-brain" />}
                    testId="widget-cell"
                  />

                  <NewCellBarLastRow id="new-cell-bar-4" />
                  <div className={page["footer-buttons-container"]}>
                    <div className="pushdown" />
                    <Button variant="link" iconRight={<Icon.ChevronRight />}>
                      {TABS[1]}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <CollapsedSidebar />
        </div>
      </div>
    </AppShell>
  );
}
