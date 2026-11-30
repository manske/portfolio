// The notebook's left outline (console pages/PlotsNotebook/navtree): a ResizeContainer at its
// 164px default, the collapse button and the "Outline" tree. Markdown headings become header
// nodes (expanded by default) holding the cells after them; code cells are nodes with their
// widgets as leaves (collapsed by default).
import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { Button } from "../../vendor/components/button";
import resize from "../../vendor/components/resizeContainer/index.module.css";
import tree from "../../vendor/components/tree/index.module.css";
import nav from "../../vendor/pages/PlotsNotebook/navtree/index.module.css";
import { Tip } from "./notebookParts";

export type OutlineNode =
  | { kind: "header"; title: string; children: OutlineNode[] }
  | { kind: "cell"; name: string; icon: React.ReactNode; hasWidgets?: boolean };

function DropArea() {
  return (
    <div className={nav["drop-area-container"]}>
      <div className={nav["drop-area"]} />
    </div>
  );
}

/** components/tree TreeNode. */
function TreeNode({
  displayName,
  itemIcon,
  expanded,
  hideExpandButton,
  className,
  children,
}: {
  displayName: string;
  itemIcon?: React.ReactNode;
  expanded: boolean;
  hideExpandButton?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={className}>
      <div className={classNames(tree["tree-item"], tree["sm"])} draggable>
        {hideExpandButton ? (
          <div className={tree["expand-button-placeholder"]} />
        ) : (
          <Button
            size="custom"
            variant="link"
            className={tree["expand-button"]}
            iconLeft={
              <div
                className={classNames(tree["expand-button-chevron"], tree["show-on-hover"], {
                  [tree["rotate-chevron"]]: expanded,
                })}
              >
                <Icon.ChevronRight />
              </div>
            }
          />
        )}
        <div className={tree["flex-fill"]}>
          {itemIcon != null && (
            <div className={classNames(tree["item-icon"], tree["plain-icon"])}>{itemIcon}</div>
          )}
          <div className={tree["node-name"]} title={displayName}>
            <span>{displayName}</span>
          </div>
        </div>
      </div>
      {expanded && <div className={tree["children-container"]}>{children}</div>}
    </div>
  );
}

function renderTree(nodes: OutlineNode[], isRoot: boolean): React.ReactNode[] {
  const res = nodes.map((n, idx) => (
    <React.Fragment key={idx}>
      <DropArea />
      {n.kind === "header" ? (
        <TreeNode displayName={n.title} expanded className={nav["tree-node"]}>
          {n.children.length > 0 && renderTree(n.children, false)}
        </TreeNode>
      ) : (
        <TreeNode
          displayName={n.name}
          itemIcon={n.icon}
          expanded={false}
          hideExpandButton={!n.hasWidgets}
          className={nav["tree-node"]}
        />
      )}
    </React.Fragment>
  ));
  if (isRoot) res.push(<DropArea key="lastDragArea" />);
  return res;
}

export function NotebookNavtree({
  outline,
  collapsed = false,
}: {
  outline: OutlineNode[];
  /** The outline collapsed (console usePlotsStoredNavSidebarCollapsed): the panel slides out of
   *  view and only the muted menu icon shows at the left edge. */
  collapsed?: boolean;
}) {
  return (
    <div
      className={classNames(nav["container"], collapsed && nav["collapsed-navbar"])}
      // Design change (Nathan, 2026-11-27): collapsed, the outline keeps a narrow column for its
      // menu icon, so the notebook starts beside it instead of scrolling under it (live, the icon
      // floats over the notebook's left edge).
      style={collapsed ? { position: "relative", width: 32, flexShrink: 0 } : undefined}
      data-testid="navtree"
    >
      <div className={nav["sidebar"]}>
        <div
          className={classNames(nav["side-navbar-container"], resize["resize-container"], resize["left-right"], resize["right-drag-area"])}
        >
          <div style={{ width: 164 }} className={nav["resize-sub-container"]}>
            <div className={nav["toolbar"]}>
              <div className="pushdown" />
              {collapsed && (
                <Tip>
                  <Button iconLeft={<Icon.PanelLeftOpen />} size="tiny" variant="text" />
                </Tip>
              )}
              <div className={nav["collapse-button"]}>
                {!collapsed && (
                  <Tip>
                    <Button iconLeft={<Icon.PanelLeftClose />} size="tiny" variant="text" />
                  </Tip>
                )}
              </div>
            </div>
            <div className={nav["layouts-list"]}>
              <div className={nav["outline-title"]}>Outline</div>
              {renderTree(outline, true)}
            </div>
          </div>
          <div className={resize["drag-area"]} role="button" tabIndex={0} />
        </div>
        {collapsed && (
          <div className={nav["sidebar-hover-to-show-container"]}>
            <Icon.Menu />
          </div>
        )}
      </div>
    </div>
  );
}
