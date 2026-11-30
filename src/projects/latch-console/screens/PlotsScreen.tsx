"use client";

// Plots home (console pages/Plots): the Latch Agent prompter, the plots toolbar and the grid of
// plot cards, with the collapsed right sidebar. Markup and classes from the console source;
// demo plots from demo.ts.
import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { AGENT_PROMPT, NOTEBOOK } from "../demo";
import { AppShell } from "../shell/AppShell";
import { Button } from "../vendor/components/button";
import dropdown from "../vendor/components/dropdown/index.module.css";
import field from "../vendor/components/formInput/index.module.css";
import { PageSelect } from "../vendor/components/pageSelect";
import sidebar from "../vendor/components/sidebar/index.module.css";
import page from "../vendor/pages/Plots/index.module.css";
import { AgentPrompter } from "./plots/AgentPrompter";
import { PlotNotebookBadge } from "./plots/icons";
import jss from "./plots/jss.module.css";
import { PlotsHeader } from "./plots/PlotsHeader";

const noop = () => {};

/** Demo plots, most recently edited first, with the console's per-plot gradient pairs. */
const PLOTS = [
  { name: NOTEBOOK, edited: "2 hours ago", c1: "#327E09", c2: "#FFC6A9" },
  { name: "Cortex marker genes", edited: "yesterday", c1: "#1D60FA", c2: "#C6F2FF" },
  { name: "Hippocampus vs thalamus DE", edited: "3 days ago", c1: "#B84667", c2: "#CCCEFE" },
  { name: "Visium QC", edited: "1 week ago", c1: "#7A3FD1", c2: "#FFE3A3" },
  { name: "RNA-seq PCA by region", edited: "2 weeks ago", c1: "#0E8A7E", c2: "#E7D3FF" },
  { name: "Aging thalamus pathways", edited: "1 month ago", c1: "#C2581C", c2: "#BFE7D2" },
];

function PlotCard({ plot, first }: { plot: (typeof PLOTS)[number]; first: boolean }) {
  return (
    <div className={page["notebook-grid-item"]} data-testid={first ? "plot-card" : undefined}>
      <div
        className={page["notebook-grid-color"]}
        style={{ "--accent-color-1": plot.c1, "--accent-color-2": plot.c2 } as React.CSSProperties}
        data-testid={first ? "plot-card-color" : undefined}
      >
        <div className={page["notebook-grid-color-internals"]}>
          <PlotNotebookBadge className={page["notebook-badge-icon"]} />
          <div className={page["open-arrow"]}>
            <div className={`${jss.tipContainer} ${jss.tipCenter}`}>
              <Button iconRight={<Icon.ArrowRight />} variant="white" size="md" />
            </div>
          </div>
        </div>
        <div className={page["status-container"]}>
          <div className={page["status"]} />
          <div className={page["status-display"]}>Dormant</div>
        </div>
      </div>
      <div className={page["notebook-item-info"]}>
        <div className={page["notebook-item-title"]} title={plot.name} data-testid={first ? "plot-card-title" : undefined}>
          {plot.name}
        </div>
        <div className="pushdown" />
        <div className={page["notebook-item-subtitle"]}>{plot.edited}</div>
        <div className={page["more-button"]}>
          <div className={dropdown["portal-container"]}>
            <Button variant="text" size="tiny" iconLeft={<Icon.MoreHorizontal />} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Toolbar() {
  return (
    <div className={page["toolbar"]} data-testid="grid-toolbar">
      <div className={page["search-input"]}>
        <div className={jss.fieldContainer}>
          <div className={jss.fieldSub}>
            <div className={classNames(field["input-container"], field["md"], field["has-icon-right"])}>
              <input className={classNames(field["input"], field["grey"])} placeholder="Search plots..." data-testid="search" />
              <div className={classNames(field["icon-right-container"], field["icon-container"])}>
                <Icon.Search />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className={dropdown["portal-container"]}>
        <Button variant="secondary" size="sm" iconRight={<Icon.ChevronDown />}>
          Created By
        </Button>
      </div>
      <div className="pushdown" />
      <div className={dropdown["portal-container"]}>
        <Button variant="text" size="tiny" isDropdown>
          Last Edited
        </Button>
      </div>
      <div className={jss.toggle} data-testid="view-toggle">
        <div className={classNames(jss.toggleButton, jss.toggleActive)}>
          <Icon.LayoutGrid />
        </div>
        <div className={jss.toggleButton}>
          <Icon.List />
        </div>
      </div>
      <div className={dropdown["portal-container"]}>
        <Button variant="text" size="tiny" iconLeft={<Icon.MoreHorizontal />} ariaLabel="Notebook view" />
      </div>
      <Button variant="primary" iconLeft={<Icon.Plus />} data-testid="new-layout">
        Layout
      </Button>
    </div>
  );
}

/** The console's right sidebar, collapsed: only its hinter shows, top right. */
export function CollapsedSidebar() {
  return (
    <div className={classNames(sidebar["collapse-container"], sidebar["collapsed"])} role="button" tabIndex={0}>
      <div className={sidebar["collapse-hover-container"]} />
      <div className={sidebar["container"]}>
        <div className={sidebar["collapse-hinter"]}>
          <Button variant="text" size="tiny" iconLeft={<Icon.Info className="icon" />} />
        </div>
      </div>
    </div>
  );
}

/** The Plots home under the shell (the animation drives its prompter). */
export function PlotsPage({ prompter }: { prompter: React.ComponentProps<typeof AgentPrompter> }) {
  return (
    <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
      <div className={page["container"]} data-testid="plots-container">
        <PlotsHeader />
        <div className={page["work-area"]}>
          <AgentPrompter {...prompter} />
          <Toolbar />
          <div>
            <div className={page["notebook-grid"]}>
              {PLOTS.map((p, i) => (
                <PlotCard key={p.name} plot={p} first={i === 0} />
              ))}
            </div>
          </div>
          <div className={page["page-select"]}>
            <PageSelect
              nextPage={noop}
              prevPage={noop}
              statusString={`1–${PLOTS.length} of ${PLOTS.length}`}
              leftEnabled={false}
              rightEnabled={false}
            />
          </div>
        </div>
      </div>
      <CollapsedSidebar />
    </div>
  );
}

export function PlotsScreen({ prompt = AGENT_PROMPT }: { prompt?: string }) {
  return (
    <AppShell active="plots">
      <PlotsPage prompter={{ prompt }} />
    </AppShell>
  );
}
