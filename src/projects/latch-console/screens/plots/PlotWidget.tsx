// A w_plot widget in a code cell (console components/plots/transform/widgets: the plot branch of
// Widgets and plot/PlotWidgetViewer): the widget's label, then the bordered viewer holding the
// Plotly figure, with the "Updating…" overlay while its cell runs. The figure is drawn as SVG in
// Plotly's layout for a px.scatter of the Visium spots coloured by leiden cluster (transparent
// background, the console's viz tokens, legend on the right), from animations/plotsDemo.ts.
//
// Its parts carry data-part so the animation can build it up: "axes" (grid, ticks, titles),
// "spots" (every spot, uncoloured), "color" (the clusters, an HTML layer over the figure so it
// can be clipped) and "legend". Without the animation everything shows.
import classNames from "classnames";
import * as React from "react";

import { SPOT_CLUSTERS, SPOT_PLOT, SPOT_TICKS } from "../../animations/plotsDemo";
import { AnimatedLoaderCircle } from "../../vendor/components/icons/animatedLoaderCircle";
import plot from "../../vendor/components/plots/transform/widgets/plot/index.module.css";
import widgetShared from "../../vendor/components/plots/transform/widgets/shared.module.css";
import widgets from "../../vendor/components/plots/transform/widgets/index.module.css";
import theme from "../../vendor/css/theme.module.css";

const { width: VW, height: VH, x0, x1, y0, y1, marker } = SPOT_PLOT;
const LEGEND_X = x1 + 14;
const LEGEND_ROW = 14.6;
const ALL_SPOTS = SPOT_CLUSTERS.map((c) => c.d).join("");
const FONT = { fontSize: 10 } as const;

function Dots({ d, color }: { d: string; color: string }) {
  return <path d={d} stroke={color} strokeWidth={marker} strokeLinecap="round" fill="none" />;
}

/** The figure: one SVG for axes, uncoloured spots and legend, and the cluster colours over it. */
function SpotFigure() {
  return (
    <div style={{ position: "relative", width: "100%" }}>
      <svg viewBox={`0 0 ${VW} ${VH}`} style={{ display: "block", width: "100%", height: "auto" }} aria-hidden>
        <g data-part="axes" style={FONT}>
          {SPOT_TICKS.x.map((t) => (
            <line key={t.label} x1={t.at} x2={t.at} y1={y0} y2={y1} stroke="var(--viz-grid)" strokeWidth={1} />
          ))}
          {SPOT_TICKS.y.map((t) => (
            <line key={t.label} x1={x0} x2={x1} y1={t.at} y2={t.at} stroke="var(--viz-grid)" strokeWidth={1} />
          ))}
          {SPOT_TICKS.x.map((t) => (
            <text key={t.label} x={t.at} y={y1 + 14} textAnchor="middle" fill="var(--viz-label)">
              {t.label}
            </text>
          ))}
          {SPOT_TICKS.y.map((t) => (
            <text key={t.label} x={x0 - 6} y={t.at + 3.5} textAnchor="end" fill="var(--viz-label)">
              {t.label}
            </text>
          ))}
          <text x={(x0 + x1) / 2} y={y1 + 31} textAnchor="middle" fill="var(--viz-label)" fontSize={11}>
            x
          </text>
          <text
            x={12}
            y={(y0 + y1) / 2}
            textAnchor="middle"
            fill="var(--viz-label)"
            fontSize={11}
            transform={`rotate(-90 12 ${(y0 + y1) / 2})`}
          >
            y
          </text>
        </g>
        <g data-part="spots">
          <Dots d={ALL_SPOTS} color="var(--viz-axis)" />
        </g>
        <g data-part="legend" style={FONT}>
          <text x={LEGEND_X} y={y0 + 8} fill="var(--viz-label)" fontSize={10.5}>
            cluster
          </text>
          {SPOT_CLUSTERS.map((c, i) => {
            const y = y0 + 8 + LEGEND_ROW * (i + 1);
            return (
              <g key={c.label}>
                <circle cx={LEGEND_X + 5} cy={y - 3.5} r={3.4} fill={c.color} />
                <text x={LEGEND_X + 14} y={y} fill="var(--viz-label)">
                  {c.label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
      <div data-part="color" style={{ position: "absolute", inset: 0 }}>
        <svg viewBox={`0 0 ${VW} ${VH}`} style={{ display: "block", width: "100%", height: "100%" }} aria-hidden>
          {SPOT_CLUSTERS.map((c) => (
            <Dots key={c.label} d={c.d} color={c.color} />
          ))}
        </svg>
      </div>
    </div>
  );
}

export function PlotWidget({
  widgetKey,
  label,
  running = false,
  className,
  ...rest
}: {
  widgetKey: string;
  label: string;
  /** Its cell is running: the viewer's "Updating…" overlay. */
  running?: boolean;
  className?: string;
} & { [k: `data-${string}`]: string | undefined }) {
  return (
    <div
      className={classNames(widgets["w-container"], theme["fontDetail"], widgets["highlightable"], className)}
      data-cell-id={widgetKey}
      {...rest}
    >
      <div className={classNames(plot["container"], widgetShared["container"])}>
        <div className={plot["plot-widget-viewer-label"]}>{label}</div>
        <div className={widgetShared["reference-button-anchor"]}>
          <div className={plot["plot-widget-viewer"]} data-testid="plot-widget-viewer">
            <div className={plot["plotly"]}>
              <SpotFigure />
            </div>
            {running && (
              <div className={plot["cell-running"]} data-part="updating">
                <AnimatedLoaderCircle animate />
                Updating…
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
