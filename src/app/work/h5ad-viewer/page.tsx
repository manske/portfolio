import React from "react";
import { config } from "@/config/index.js";
import { ChunkyIndent } from "@/components/layout";
import { Hero } from "@/components/hero";
import { MainTemplate } from "@/components/mainTemplate";
import { Credits } from "@/components/credits";
import {
  LazyNotebookCell,
  LazyViewer,
  type ViewerStep,
} from "@/projects/h5ad-viewer/LazySections";

// Exploded view of the real widget on ink navy (code, UI, tissue, points); 2x, 15:8 like the other headers.
import HeroImage from "@/images/h5ad-viewer/h5ad-viewer-hero.webp";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: `LatchBio: h5ad Widget — ${config.TITLE_BASE}`,
};

/**
 * The story under the widget: each step sets the widget to a view of the Xenium breast cancer
 * sample. Claims checked against the data: ERBB2 averages 2.2 in invasive tumor and DCIS cells,
 * 1.1 in stromal cells and 0.7 in CD8+ T cells; within 30 µm, 12% of an immune cell's neighbors
 * are tumor cells, against 41% tumor cells in the sample overall.
 */
const STORY: ViewerStep[] = [
  {
    title: "Cell types",
    caption:
      "Each dot is one cell of a breast cancer sample, colored by its cell type. The red cells are invasive tumor: cancer that has broken out of the milk ducts into the tissue around them.",
    view: { colorBy: "cell_type" },
  },
  {
    title: "The ducts",
    caption:
      "Only the DCIS cells and the myoepithelial cells show here, without the tissue image. DCIS is an early cancer that is still inside its duct, and a ring of myoepithelial cells holds each duct in.",
    view: {
      colorBy: "cell_type",
      show: { cell_type: ["DCIS_1", "DCIS_2", "Myoepi_ACTA2+", "Myoepi_KRT15+"] },
      // On white: the pale pink of Myoepi_ACTA2+ is lost on the pink tissue image.
      image: false,
    },
  },
  {
    title: "HER2",
    caption:
      "Colored by ERBB2, the gene for HER2. It is high in the tumor cells, both invasive and DCIS, and low in the tissue around them. HER2 status helps decide how a patient is treated.",
    view: { colorBy: "ERBB2" },
  },
  {
    title: "Immune cells",
    caption:
      "Only the immune cells show here. Most of them sit in the tissue between the tumor nests, not inside them: about 1 in 8 of their neighbors is a tumor cell.",
    view: {
      colorBy: "cell_type",
      show: {
        cell_type: [
          "CD4+_T_Cells",
          "CD8+_T_Cells",
          "B_Cells",
          "Macrophages_1",
          "Macrophages_2",
          "IRF7+_DCs",
          "LAMP3+_DCs",
          "Mast_Cells",
        ],
      },
    },
  },
];

// DRAFT COPY: placeholder write-up based on the project README. Rewrite in your own words.
export default function Page() {
  return (
    <MainTemplate pageName="h5ad__viewer">
      <Hero heroImg={HeroImage.src}>
        <p className="smalls">Project</p>
        <h1>LatchBio: h5ad Widget</h1>
      </Hero>

      <ChunkyIndent className="chunky__block--lead-in">
        <div className="row">
          <div className="col-md-7">
            <h3>
              Interacting with hundreds of thousands of cells without leaving the notebook.
            </h3>
            <hr className="tick" />
            <p>
              Single-cell and spatial experiments measure which genes are active in
              each cell of a sample, often for hundreds of thousands of cells. The
              results are usually saved as an h5ad file. This file is a table with
              one row for each cell. Each row holds the clusters of the cell, its
              gene activity and its coordinates, such as its position on a UMAP
              plot or on the tissue.
            </p>
            <p>
              To understand that table, scientists look at the cells. They find the
              clusters, find the genes that mark each cluster, and name the cell
              types. In most tools, this means that they write plotting code, read
              a static image, change the code and plot again.
            </p>
            <p>
              The h5ad widget puts that loop into the interactive notebooks of
              LatchBio. One line of Python opens a live view of the dataset.
              Scientists can color cells by any column or gene, filter them, zoom
              into the tissue, and draw a lasso around a group of cells to label
              it. The widget saves the labels back to the data, so the next code
              cell can use them.
            </p>
            {/* TODO: add your role here, e.g. what you designed and built, and who you worked with. */}
          </div>
          <div className="col col-md-4 offset-md-1">
            {/* TODO: confirm the role, and add a "Team" group with names and roles. */}
            <Credits
              groups={[
                { label: "Company", people: [{ name: "LatchBio" }] },
                { label: "Role", people: [{ name: "Design Engineer" }] },
              ]}
            />
          </div>
        </div>
      </ChunkyIndent>

      <ChunkyIndent className="chunky__block--flush-top">
        <LazyViewer
          steps={STORY}
          note="Four things to see in this sample. Click a step to set the widget to that view. The widget stays live, so you can pan, zoom or draw a lasso from there."
          touchNote="Four things to see in this sample. Tap a step to set the widget to that view, and pinch to look closer."
        />
      </ChunkyIndent>

      {/* Tinted band, like the section breaks in the other case studies. */}
      <div className="bg__lightest__grey container_bg">
        <ChunkyIndent className="chunky__block--lead-in">
          <div className="row">
            <div className="col-md-7">
              <h2>From the widget back to code, so the next analysis can use the labels</h2>
              <p>
                The widget writes annotations back to the AnnData object, so the
                notebook can read them directly. These cells load the data, open
                the widget, read the new labels, and then use them in the next step
                of the analysis.
              </p>
            </div>
          </div>
        </ChunkyIndent>

        <ChunkyIndent className="chunky__block--flush-top">
          <LazyNotebookCell part="viewer" />
        </ChunkyIndent>

        <ChunkyIndent className="chunky__block--flush-top chunky__block--lead-in">
          <div className="row">
            <div className="col-md-7">
              <p>
                Labels from the lasso go directly into{" "}
                <code>adata.obs</code>, the same table that the rest of the analysis
                reads. One line of pandas counts the cell types, and the new Antral
                granulosa group is already in the count.
              </p>
            </div>
          </div>
        </ChunkyIndent>

        <ChunkyIndent className="chunky__block--flush-top">
          <LazyNotebookCell part="counts" />
        </ChunkyIndent>

        <ChunkyIndent className="chunky__block--flush-top chunky__block--lead-in">
          <div className="row">
            <div className="col-md-7">
              <p>
                Code can also read the state of the widget.{" "}
                <code>viewer.value</code> holds the current lasso selection. A cell
                that reads it runs again automatically each time a scientist draws a
                new selection.
              </p>
            </div>
          </div>
        </ChunkyIndent>

        <ChunkyIndent className="chunky__block--flush-top">
          <LazyNotebookCell part="lasso" />
        </ChunkyIndent>

        <ChunkyIndent className="chunky__block--flush-top chunky__block--lead-in">
          <div className="row">
            <div className="col-md-7">
              <p>
                The label is in <code>adata</code>, so each cell after this one can
                use it. Scientists do not have to export anything. A common next step
                is to check that the new group is real. A dot plot of known marker
                genes does this. The Antral granulosa cells express{" "}
                <em>Cyp19a1</em> and <em>Lhcgr</em> more than the other granulosa
                cells, and <em>Amh</em> less. This is what biologists expect in
                larger follicles.
              </p>
            </div>
          </div>
        </ChunkyIndent>

        <ChunkyIndent className="chunky__block--flush-top">
          <LazyNotebookCell part="markers" />
        </ChunkyIndent>

        <ChunkyIndent className="chunky__block--flush-top">
          <div className="row">
            <div className="col-md-7">
              <p>
                The analysis then continues in the same notebook. For example,
                scientists can sub-cluster the new group with{" "}
                <code>sc.tl.leiden</code>, or find more genes that make it different
                with <code>sc.tl.rank_genes_groups</code>.
              </p>
            </div>
          </div>
        </ChunkyIndent>
      </div>
    </MainTemplate>
  );
}
