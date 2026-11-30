// A w_h5 widget in a code cell: the portfolio's h5ad viewer replica on the mouse brain Visium
// section (as the static notebook, PlotsNotebookScreen, embeds it). While its cell runs, the
// console's "Updating…" overlay (widgets/plot cell-running) sits over it and the viewer is held
// back; once the cell has run (data-drawn "true") the viewer fades up. It mounts when the cell
// starts running so its data is loaded by the time it shows.
import classNames from "classnames";
import * as React from "react";

import { ViewerReplica } from "../../../h5ad-viewer/viewer/ViewerReplica";
import { AnimatedLoaderCircle } from "../../vendor/components/icons/animatedLoaderCircle";
import plot from "../../vendor/components/plots/transform/widgets/plot/index.module.css";
import s from "./h5Widget.module.css";

export function H5Widget({
  running = false,
  className,
  ...rest
}: {
  /** Its cell is running: the "Updating…" overlay, the viewer held back. */
  running?: boolean;
  className?: string;
} & { [k: `data-${string}`]: string | undefined }) {
  return (
    <div className={classNames(s.root, className)} {...rest}>
      <div className={s.viewer} data-part="viewer">
        {/* The cell draws the plot much smaller than the h5ad page does: smaller dots. */}
        {/* Left-aligned with the cell's other widgets (the viewer centres itself by default). */}
        <ViewerReplica dataset="mouse-brain" markerScale={0.6} className={s.viewerLeft} />
      </div>
      {running && (
        <div className={plot["cell-running"]} data-part="updating">
          <AnimatedLoaderCircle animate />
          Updating…
        </div>
      )}
    </div>
  );
}
