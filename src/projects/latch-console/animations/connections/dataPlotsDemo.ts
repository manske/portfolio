// Demo data for the Data → Plots animation (connections/DataPlotsAnimation.tsx): the notebook
// cell with a w_ldata_picker, and the workspace root the picker's Data modal opens on. Made up,
// like demo.ts.
import { WORKSPACE, WORKSPACE_ID } from "../../demo";

export const CELL_NAME = "Spatial clusters";
export const PICKER_LABEL = "AnnData file";
export const WIDGET_LABEL = "Mouse brain spatial";

/** The markdown cell above the picker. */
export const INTRO = {
  title: "Spatial clusters",
  body: "Downstream analysis of the pipeline's results: pick its AnnData file from Data to explore it in the h5 viewer, colored by cluster, and lasso regions to annotate.",
} as const;
export const INTRO_SOURCE = `## ${INTRO.title}
${INTRO.body}`;

export const CELL_SOURCE = `import scanpy as sc
from lplots.widgets.h5 import w_h5
from lplots.widgets.ldata import w_ldata_picker

picker = w_ldata_picker(label="${PICKER_LABEL}", file_type="file")
if picker.value is not None:
    adata = sc.read_h5ad(picker.value.download())
    w_h5(label="${WIDGET_LABEL}", ann_data=adata)`;

/** The workspace's root node, as the modal's sidebar shows it before anything is picked. */
export const ROOT_NODE = { name: WORKSPACE, workspaceId: WORKSPACE_ID, dataId: "18290002" } as const;
