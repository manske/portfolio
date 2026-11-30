// Notebook cells in edit mode (console pages/PlotsNotebook/cells): the shared cell frame
// (cells/base/editMode CellContainer), the markdown cell, the code cell with its in-cell
// CodeMirror editor and output rows, and the new-cell bars between and after cells.
// Markup and classes from the source, in its idle state: the session is connected, every cell
// has run, no cell is active or hovered, so the hover-only toolbars sit at opacity 0.
import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { Button } from "../../vendor/components/button";
import { HammerPlus } from "../../vendor/components/icons/hammerPlus";
import { LineChartPlus } from "../../vendor/components/icons/lineChartPlus";
import { TablePropertiesReversePlus } from "../../vendor/components/icons/tablePropertiesReversePlus";
import { TypeSquarePlus } from "../../vendor/components/icons/typeSquarePlus";
import { AiBadge } from "../../vendor/components/icons/aiBadge";
import { AnimatedLoaderCircle } from "../../vendor/components/icons/animatedLoaderCircle";
import md from "../../vendor/components/markdownViewer/index.module.css";
import "./showOnHover.css";
import base from "./editMode.module.css";
import code from "../../vendor/pages/PlotsNotebook/cells/code/index.module.css";
import editor from "../../vendor/pages/PlotsNotebook/cells/code/codeEditor/index.module.css";
import mdCell from "../../vendor/pages/PlotsNotebook/cells/markdown/index.module.css";
import cellShared from "../../vendor/pages/PlotsNotebook/cells/shared.module.css";
import bar from "../../vendor/pages/PlotsNotebook/newCellBar/index.module.css";
import shared from "../../vendor/pages/PlotsNotebook/shared.module.css";
import cm from "./codemirror.module.css";
import { LatchGpt } from "./icons";
import {
  JellyBean,
  Portal,
  SplitButton,
  Tip,
  fontDetail,
} from "./notebookParts";

// >>> CodeMirror (static)

type Tok = "keyword" | "atom" | "literal" | "string" | "definition" | "comment";

// @lezer/python's tags for the tokens that defaultHighlightStyle colors: keywords (control,
// definition, module, operator keywords, and `print`/`with`/`as`), True/False (bool → atom),
// None (null → literal), numbers (literal), strings, comments, and def/class names.
const KEYWORDS = new Set(
  "and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass print raise return try while with yield".split(
    " ",
  ),
);
const TOKEN_RE =
  /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)/g;

function highlight(line: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let at = 0;
  let prev = "";
  for (const m of line.matchAll(TOKEN_RE)) {
    const word = m[4];
    let kind: Tok | null = null;
    if (m[1]) kind = "comment";
    else if (m[2]) kind = "string";
    else if (m[3]) kind = "literal";
    else if (word === "True" || word === "False") kind = "atom";
    else if (word === "None") kind = "literal";
    else if (word && KEYWORDS.has(word)) kind = "keyword";
    else if (word && (prev === "def" || prev === "class")) kind = "definition";
    if (word) prev = word;
    if (!kind) continue;
    const s = m.index!;
    if (s > at) out.push(line.slice(at, s));
    out.push(
      <span key={s} className={cm[kind]}>
        {m[0]}
      </span>,
    );
    at = s + m[0].length;
  }
  if (at < line.length) out.push(line.slice(at));
  return out;
}

/** @uiw/react-codemirror's DOM for a read-only snapshot: wrapper, editor, gutters, lines. */
export function CodeMirrorView({
  source,
  className,
}: {
  source: string;
  className?: string;
}) {
  const lines = source.split("\n");
  return (
    <div className={classNames("cm-theme-none", className)}>
      <div className={classNames("cm-editor", cm.editor)}>
        <div className="cm-scroller">
          <div className="cm-gutters" aria-hidden="true">
            <div className="cm-gutter cm-lineNumbers">
              {lines.map((_, k) => (
                <div key={k} className="cm-gutterElement">
                  {k + 1}
                </div>
              ))}
            </div>
            <div className="cm-gutter cm-foldGutter">
              {lines.map((_, k) => (
                <div key={k} className="cm-gutterElement" />
              ))}
            </div>
          </div>
          <div
            className="cm-content"
            role="textbox"
            aria-multiline="true"
            aria-readonly="true"
          >
            {lines.map((l, k) => (
              <div key={k} className="cm-line">
                {l === "" ? <br /> : highlight(l)}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// >>> Cell frame

/** cells/base/editMode CellContainer, edit mode, not read-only. */
function CellContainer({
  cellId,
  displayName,
  isCode,
  codeEditor,
  codeEditorCollapsed,
  showBorderOnHover,
  showControlsOnHover,
  headerExtra,
  hideHeader = false,
  children,
}: {
  cellId: string;
  displayName?: string;
  /** No header row (title and its extras). */
  hideHeader?: boolean;
  /** After the title in the header (e.g. the Running bean). */
  headerExtra?: React.ReactNode;
  isCode: boolean;
  codeEditor?: React.ReactNode;
  codeEditorCollapsed: boolean;
  showBorderOnHover?: boolean;
  showControlsOnHover?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div data-cell-id={cellId} className={base["cell-base"]}>
      {!hideHeader && (
        <div className={base["cell-header"]}>
          {displayName != null && (
            <div className={base["cell-title"]}>
              {isCode && <Icon.Hammer />}
              <div className={base["title-text-container"]}>
                <span role="button" tabIndex={0}>
                  {displayName}
                </span>
              </div>
            </div>
          )}
          {headerExtra}
        </div>
      )}

      <div className={base["cell-toolbar-placer"]}>
        <div className={base["cell-toolbar"]}>
          <div
            className={classNames(base["subcell-toolbar"], "show-on-hover")}
          />
          <Tip>
            {isCode && (
              <SplitButton
                iconLeft={<Icon.Play />}
                variant="primary"
                size="tiny"
                className="show-on-hover"
              >
                Run
              </SplitButton>
            )}
          </Tip>
        </div>
      </div>

      <div
        className={classNames(base["cell-container"], {
          [base["show-border-on-hover"]]:
            showBorderOnHover && codeEditorCollapsed,
          [base["show-controls-on-hover"]]: showControlsOnHover,
        })}
        role="button"
        tabIndex={0}
      >
        <div className={base["contents-container"]}>
          {codeEditor != null && !codeEditorCollapsed && (
            <div className={base["code-editor-container"]}>{codeEditor}</div>
          )}
          {children}
        </div>
        <div className={base["vertical-toolbar"]}>
          {codeEditorCollapsed ? (
            <Tip>
              <Button iconLeft={<Icon.Code2 />} variant="text" size="tiny" />
            </Tip>
          ) : (
            <Tip>
              <Button
                iconLeft={<Icon.Code2 />}
                pressed
                variant="secondary"
                size="tiny"
              />
            </Tip>
          )}
          {isCode && (
            <Tip>
              <Button iconLeft={<Icon.Maximize />} variant="text" size="tiny" />
            </Tip>
          )}
          <Portal>
            <Button
              iconLeft={<Icon.MoreHorizontal />}
              variant="text"
              size="tiny"
            />
          </Portal>
        </div>
      </div>
    </div>
  );
}

// >>> Cells

/** cells/markdown MarkdownCellContainer; `children` is the rendered markdown. */
export function MarkdownCell({
  cellId,
  source,
  collapsed = true,
  children,
  testId,
}: {
  cellId: string;
  source: string;
  collapsed?: boolean;
  children: React.ReactNode;
  testId?: string;
}) {
  return (
    <div
      className={classNames(cellShared["cell-padder"], mdCell["cell"])}
      data-testid={testId}
    >
      <CellContainer
        cellId={cellId}
        isCode={false}
        showBorderOnHover
        showControlsOnHover
        codeEditorCollapsed={collapsed}
        codeEditor={<CodeMirrorView source={source} />}
      >
        <div
          className={classNames(
            mdCell["content"],
            md["container"],
            md["scale-comfortable"],
          )}
        >
          {children}
        </div>
      </CellContainer>
    </div>
  );
}

/** cells/code CodeCellContainer: editor, widgets, the collapsible output area, output rows. */
export function CodeCell({
  cellId,
  tfId,
  runCount,
  name,
  source,
  outputs,
  collapsed = false,
  widgets,
  testId,
  running = false,
  outlineOnHover = false,
  bare = false,
}: {
  cellId: string;
  tfId: number;
  /** "-" before the first run, as the console shows it. */
  runCount: number | string;
  name: string;
  source: string;
  outputs: string[];
  collapsed?: boolean;
  widgets?: React.ReactNode;
  testId?: string;
  /** The cell is running: the header's Running bean (editMode CellContainer). */
  running?: boolean;
  /** With its editor collapsed, the cell's outline shows only on hover, as a markdown cell's does
   *  (design change; live, code cells are always outlined). */
  outlineOnHover?: boolean;
  /** Just the cell's widgets: no header, no output toggle, no signal / output rows (design
   *  change, for a notebook read as an app). */
  bare?: boolean;
}) {
  return (
    <div className={code["cell-padder"]} data-testid={testId}>
      <CellContainer
        cellId={cellId}
        displayName={name}
        headerExtra={
          running ? (
            <JellyBean
              flavor="primary"
              iconLeft={<AnimatedLoaderCircle animate />}
            >
              Running
            </JellyBean>
          ) : undefined
        }
        isCode
        hideHeader={bare}
        showBorderOnHover={outlineOnHover}
        codeEditorCollapsed={collapsed}
        codeEditor={
          <div className={editor["inline-code-editor"]}>
            <div className={editor["code"]}>
              <CodeMirrorView
                source={source}
                className={editor["code-mirror-input"]}
              />
            </div>
          </div>
        }
      >
        {widgets != null && (
          <div className={code["widget-container"]}> {widgets} </div>
        )}

        {!bare && (
          <div className={code["transform-output-container"]}>
            <div className={code["toggle-transform-table-display"]}>
              <Button
                iconLeft={
                  <div className={code["chevron"]}>
                    <Icon.ChevronDown />
                  </div>
                }
                size="tiny"
                variant="link"
              />
            </div>
            <div className={code["table-action-toolbar"]} />
          </div>
        )}
      </CellContainer>

      {!bare && (
        <>
          <div className={cellShared["cell-out-bottom"]}>
            <div className={cellShared["cell-outputs-bottom-display"]}>
              <div className={cellShared["icon"]}>
                <Icon.CornerDownRight />
              </div>
              <JellyBean flavor="neutral">No signals…</JellyBean>
            </div>
          </div>
          <div className={cellShared["cell-out-bottom"]}>
            <div className={cellShared["cell-outputs-bottom-display"]}>
              <div className={cellShared["icon"]}>
                <Icon.CornerDownRight />
              </div>
              {outputs.length > 0 ? (
                outputs.map((o) => (
                  <JellyBean
                    key={o}
                    flavor="info"
                    hover
                    iconLeft={<Icon.Variable />}
                  >
                    {o}
                  </JellyBean>
                ))
              ) : (
                // Design change (Nathan, 2026-11-28): "No variables…" (was "No outputs…").
                <JellyBean flavor="neutral">No variables…</JellyBean>
              )}
            </div>
            <div className="pushdown" />
            <div
              className={classNames(cellShared["cell-run-count"], fontDetail)}
            >
              <span>Id {tfId},</span>
              <span>Run Seq. {runCount}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// >>> New cell bars

function ManualButtons() {
  return (
    <>
      <Button
        variant="text"
        size="tiny"
        iconLeft={<TypeSquarePlus />}
        className={shared["layout-button"]}
      >
        Text
      </Button>
      <Button
        variant="text"
        size="tiny"
        iconLeft={<HammerPlus />}
        className={shared["layout-button"]}
      >
        Analysis
      </Button>
      <Button
        variant="text"
        size="tiny"
        iconLeft={<LineChartPlus />}
        className={shared["layout-button"]}
      >
        Plot
      </Button>
      <Button
        variant="text"
        size="tiny"
        iconLeft={<TablePropertiesReversePlus />}
        className={shared["layout-button"]}
      >
        Table
      </Button>
    </>
  );
}

/** newCellBar display "inline": the bar above each cell, shown on hover. */
export function NewCellBarInline({ id }: { id: string }) {
  return (
    <div data-cell-id={id}>
      <div className={bar["insert-cell-inline"]}>
        <div className={bar["line"]} />
        <Button iconLeft={<LatchGpt />} variant="text" size="tiny">
          Prompt
        </Button>
        <div className={bar["short-line"]} />
        <div tabIndex={0} role="button">
          <div className={bar["manual-hover-container"]}>
            insert manually
            <Icon.ChevronDown />
          </div>
        </div>
        <div className={bar["line"]} />
      </div>
    </div>
  );
}

/** newCellBar display "last-row": the add-cell toolbar after the tab's last cell. */
export function NewCellBarLastRow({ id }: { id: string }) {
  return (
    <div data-cell-id={id}>
      <div className={bar["outer-container"]}>
        <div className={bar["last-row-container"]}>
          <div className={bar["add-layout-item-toolbar"]}>
            <div
              className={bar["layout-button-row"]}
              data-testid="new-cell-toolbar"
            >
              <Button
                variant="text"
                size="tiny"
                iconLeft={<LatchGpt />}
                className={shared["layout-button"]}
              >
                <span className={bar["prompt-button-text"]}>
                  Prompt
                  <AiBadge className={bar["ai-badge"]} />
                </span>
              </Button>
              <div className={shared["tick"]} />
              <ManualButtons />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
