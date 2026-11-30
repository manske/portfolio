// The Data page's Miller-column tree (components/ldata/tree, column, row): the same markup and
// vendored classes, with the demo workspace's nodes. Rows sit at fixed offsets like the
// console's virtualised column (--ldata-row-height: 29).
import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { Button } from "../../vendor/components/button";
import column from "../../vendor/components/ldata/column/index.module.css";
import row from "../../vendor/components/ldata/row/index.module.css";
import tree from "../../vendor/components/ldata/tree/index.module.css";
import theme from "../../vendor/css/theme.module.css";
import { NodeIcon } from "./NodeIcon";
import dt from "./DataTree.module.css";

/** `selected` highlights a row; `final` marks the last selected one (solid accent, as the
 *  console shows the node whose info the sidebar is showing). */
export type Node = {
  name: string;
  kind: "folder" | "file" | "shared";
  selected?: boolean;
  final?: boolean;
};

const ROW_H = 29;
const FIRST_TOP = 35;

const selectorClass = (name: string) =>
  `selector-${name.replaceAll(".", "").replaceAll(" ", "")}-integration-test`;

function Row({ node, v }: { node: Node; v?: string }) {
  return (
    <div
      className={classNames(
        row["container"],
        theme["fontBodySm"],
        selectorClass(node.name),
        {
          [row["selected"]]: node.selected,
          [row["final"]]: node.selected && node.final,
          [dt.parentSelected]: node.selected && !node.final,
        },
      )}
      data-v={v}
    >
      <div className={row["outline"]} style={{ display: "none" }} />
      <div className={row["name-container"]}>
        <NodeIcon name={node.name} kind={node.kind} selected={node.selected && node.final} />
        <span
          className={classNames(row["name"], row["has-icon"])}
          data-v={v && `${v}-name`}
        >
          {node.name}
        </span>
      </div>
      {node.kind !== "shared" && (
        <div
          className={classNames(
            row["more-icon-container"],
            `${selectorClass(node.name)}-more`,
          )}
        >
          <Button
            variant="link"
            size="tiny"
            iconLeft={<Icon.MoreHorizontal className="icon" />}
          />
        </div>
      )}
    </div>
  );
}

/** One column of the tree. The first node may be the "Shared with Me" entry, which the console
 *  renders above the virtualised rows. */
/** Extra style / data attributes for one row's positioned wrapper (the animation moves rows). */
export type RowExtra = (
  node: Node,
  i: number,
) =>
  | { className?: string; style?: React.CSSProperties; attrs?: Record<string, string> }
  | undefined;

export function Column({
  nodes,
  v,
  rowExtra,
}: {
  nodes: Node[];
  v?: string;
  rowExtra?: RowExtra;
}) {
  const [head, ...rest] =
    nodes[0]?.kind === "shared" ? nodes : [undefined, ...nodes];
  const height = FIRST_TOP + rest.length * ROW_H + 64;
  return (
    <div className={column["container"]} style={{ width: 280 }} data-v={v}>
      <div className={column["scroll-container"]} style={{ height }}>
        {head != null && <Row node={head} v={v && `${v}-shared`} />}
        {rest.map((n, i) =>
          n == null ? null : (
            <div
              key={n.name}
              className={classNames(column["row"], rowExtra?.(n, i)?.className)}
              {...rowExtra?.(n, i)?.attrs}
              style={{ top: FIRST_TOP + i * ROW_H, ...rowExtra?.(n, i)?.style }}
            >
              <Row node={n} v={v && i === 0 ? `${v}-row0` : undefined} />
            </div>
          ),
        )}
        <div className={column["drag-area"]}>
          <div
            className={column["drag-border"]}
            data-v={v && `${v}-drag-border`}
          />
        </div>
      </div>
    </div>
  );
}

export function DataTree({
  columns,
  className,
  rowExtra,
}: {
  columns: Node[][];
  className?: string;
  /** Applied to the first column's rows. */
  rowExtra?: RowExtra;
}) {
  const [first, ...more] = columns;
  return (
    <div
      className={classNames(tree["container"], className)}
      style={{ "--ldata-row-height": 29 } as React.CSSProperties}
      data-v="tree"
    >
      <div className={tree["first-column"]}>
        <Column nodes={first} v="col0" rowExtra={rowExtra} />
      </div>
      {more.map((nodes, i) => (
        <Column key={i} nodes={nodes} v={`col${i + 1}`} />
      ))}
      <div className={tree["last-column-padder"]} />
    </div>
  );
}
