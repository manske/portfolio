// The notebook page's header (console pages/PlotsNotebook index.tsx, edit mode): back button,
// the title with its gradient badge, the more-actions button and the connection status bean;
// then the tabs row, the Edit Mode shell and the Run All split button.
import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { Button } from "../../vendor/components/button";
import { AppWindowArrowOutRight } from "../../vendor/components/icons/appWindowArrowOutRight";
import { Dot } from "../../vendor/components/icons/dot";
import { DoublePlay } from "../../vendor/components/icons/doublePlay";
import page from "../../vendor/pages/PlotsNotebook/index.module.css";
import shared from "../../vendor/pages/PlotsNotebook/shared.module.css";
import { PlotNotebookBadge } from "./icons";
import { Portal, SplitButton, Tip, UnderlineTab } from "./notebookParts";

function TabDropArea() {
  return (
    <div className={page["drop-area-container"]}>
      <div className={page["drop-area"]} />
    </div>
  );
}

export function NotebookHeader({
  title,
  colors,
  tabs,
  activeTab,
  titleNode,
  editMode = true,
}: {
  title: string;
  /** Show the Edit Mode shell (mode dropdown + open-app button). The Plots animation leaves it
   *  out (design change, Nathan 2026-11-27). */
  editMode?: boolean;
  /** Rendered in place of the title text (the animation's rename). */
  titleNode?: React.ReactNode;
  /** The notebook's gradient pair (its colors' 500 and 300 shades). */
  colors: [string, string];
  tabs: string[];
  activeTab: number;
}) {
  return (
    <div
      className={page["layout-header-container"]}
      data-testid="notebook-header"
    >
      <div className={page["layout-header"]}>
        <div className={page["layout-header-inner"]}>
          <Tip>
            <Button
              variant="text"
              size="tiny"
              iconLeft={<Icon.ChevronLeft />}
              data-testid="plot-layout-back-button"
            />
          </Tip>
          <div className={shared["tick"]} />
          <div
            className={page["title"]}
            title={title}
            data-testid="notebook-title"
          >
            <div
              className={page["title-badge"]}
              style={
                {
                  "--accent-color-1": colors[0],
                  "--accent-color-2": colors[1],
                } as React.CSSProperties
              }
            >
              <PlotNotebookBadge />
            </div>
            {titleNode ?? <span>{title}</span>}
          </div>
          <div>
            <Portal>
              <Button
                iconLeft={<Icon.MoreHorizontal />}
                variant="text"
                size="tiny"
                data-testid="plot-layout-more-actions-button"
              />
            </Portal>
          </div>
          <Portal>
            <button
              className={classNames(
                page["status-bean-button"],
                page["success"],
              )}
              data-testid="status-bean"
            >
              <div className={page["icon"]}>
                <Dot />
              </div>
              <div className={page["chevron"]}>
                <Icon.ChevronDown />
              </div>
            </button>
          </Portal>
        </div>

        <div className="pushdown" />

        <div className={page["layout-header-inner"]}>
          <div className={page["tiny-button-row"]} />
        </div>
      </div>

      <div className={page["layout-header"]} data-testid="notebook-tabs-header">
        <div className={page["tabs-row-container"]}>
          <div className={page["tabs-row"]}>
            {tabs.map((name, i) => (
              <React.Fragment key={name}>
                <TabDropArea />
                <Portal className={page["tab-dropdown"]}>
                  <UnderlineTab active={i === activeTab}>{name}</UnderlineTab>
                </Portal>
              </React.Fragment>
            ))}
            <TabDropArea />
            <Tip className={page["add-tab-button"]}>
              <Button variant="text" size="tiny" iconLeft={<Icon.Plus />} />
            </Tip>
          </div>
        </div>

        {editMode && (
          <div
            className={page["edit-mode-nav-shell"]}
            data-testid="edit-mode-shell"
          >
            <p>Edit Mode</p>
            <Portal>
              <Button
                variant="text"
                size="tiny"
                iconLeft={<Icon.ChevronDown />}
              />
            </Portal>
            <div className={shared["tick"]} />
            <Tip>
              <Button
                variant="text"
                size="tiny"
                iconLeft={<AppWindowArrowOutRight />}
              />
            </Tip>
          </div>
        )}

        <div className={page["layout-header-inner"]}>
          <div className={page["tiny-button-row"]}>
            <Tip>
              <SplitButton
                iconLeft={<DoublePlay />}
                size="tiny"
                data-testid="run-all"
              >
                Run All
              </SplitButton>
            </Tip>
          </div>
        </div>
      </div>
    </div>
  );
}
