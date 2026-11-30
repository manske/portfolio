// The notebook's right sidebar on its Agent tab (console pages/PlotsNotebook: ResizableSideBar
// from components/sidebar, AgentHistory from components/plots/agent/agentHistory, and
// AgentPromptEntry from components/plots/agent/promptEntry over promptEntryBase). Markup and
// classes from the source: the history is one headerless section (the user's prompt, then the
// agent's tool results as action rows) with the shimmering status line under it; the prompt entry
// sits at the bottom. As on the Plots home, the "Mode: Step by Step / Proactive" row is left out
// (design change from live).
import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { Button } from "../../vendor/components/button";
import { AiBadge } from "../../vendor/components/icons/aiBadge";
import { AnimatedLoaderCircle } from "../../vendor/components/icons/animatedLoaderCircle";
import pr from "./prompter.module.css";
import history from "../../vendor/components/plots/agent/agentHistory/index.module.css";
import promptEntry from "../../vendor/components/plots/agent/promptEntry/index.module.css";
import entry from "../../vendor/components/plots/agent/promptEntryBase/index.module.css";
import input from "../../vendor/components/plots/agent/promptEntryBase/promptInput/index.module.css";
import resize from "../../vendor/components/resizeContainer/index.module.css";
import sidebar from "../../vendor/components/sidebar/index.module.css";
import theme from "../../vendor/css/theme.module.css";
import nb from "../../vendor/pages/PlotsNotebook/index.module.css";
import { LatchGpt } from "./icons";
import { Portal, Tip } from "./notebookParts";

export type AgentAction = {
  key: string;
  icon: React.ReactNode;
  label: React.ReactNode;
  /** Tool results that carry details get the expand chevron (TruncatedItem); plain ones don't. */
  expandable?: boolean;
  className?: string;
};

/** A tool result's cell name (bold, clickable to scroll to the cell). */
export const CellName = ({ children }: { children: React.ReactNode }) => (
  <strong className={history["clickable-value"]}>{children}</strong>
);

function ActionRow({ action }: { action: AgentAction }) {
  return (
    <div className={classNames(history["action-container"], action.className)} data-agent-action={action.key}>
      {action.expandable ? (
        <div className={history["action-item"]} role="button" tabIndex={0}>
          {action.icon}
          <span>{action.label}</span>
          <div className={history["action-item-expand"]}>
            <Icon.ChevronRight />
          </div>
        </div>
      ) : (
        <div className={history["action-item"]}>
          {action.icon}
          {action.label}
        </div>
      )}
    </div>
  );
}

/** Design change (Nathan, 2026-11-27): tighter than the Plots home's prompt. A 24px round send /
 *  stop button, evenly inset, the box's corners concentric with it (prompter.module.css); while
 *  the agent runs, stop is a ghost button rather than a filled one. */
function PromptEntry({ running }: { running: boolean }) {
  return (
    <div className={entry["container"]}>
      <div className={`${entry["prompt-input-container"]} ${pr.compactBox}`}>
        <div className={entry["prompt-text-toolbar"]}>
          <div className={`${entry["prompt-content-container"]} ${pr.compactContent}`}>
            <div className={entry["text-row"]}>
              <div className={entry["latch-gpt-icon-large"]}>
                <AiBadge className={entry["ai-badge"]} />
                <LatchGpt className={entry["gpt-icon"]} />
              </div>
              <div className={entry["prompt-textarea-container"]} style={{ minHeight: "1lh" }}>
                <div className={input["mention-input-container"]}>
                  <div
                    className={`${input["mention-input"]} ${theme["fontBodySm"]}`}
                    role="textbox"
                    style={{ userSelect: "text", whiteSpace: "pre-wrap", wordBreak: "break-word" }}
                  >
                    <p dir="auto">
                      <br />
                    </p>
                  </div>
                  <span className={input["mention-placeholder"]}>Interact with Latch Agent…</span>
                </div>
              </div>
            </div>
            <div className={`${entry["prompt-controls"]} ${pr.compactControls}`}>
              <div data-smart-ui-spotlight="files-controls">
                <Portal>
                  <Button iconLeft={<Icon.Paperclip />} variant="text" size="tiny">
                    Attach
                  </Button>
                </Portal>
              </div>
              <div className="pushdown" />
              <Portal>
                <Button iconLeft={<Icon.MoreHorizontal />} size="tiny" variant="text" />
              </Portal>
              {running ? (
                <div className={promptEntry["hover-tooltip-top"]} data-tooltip-label="Stop agent">
                  <Button
                    iconLeft={<Icon.Square />}
                    size="tiny"
                    variant="text"
                    className={`${promptEntry["circle-button"]} ${pr.compactSend}`}
                  />
                </div>
              ) : (
                <div className={promptEntry["hover-tooltip-top"]} data-tooltip-label="Submit">
                  <Button
                    iconLeft={<Icon.ArrowUp />}
                    size="tiny"
                    disabled
                    className={`${promptEntry["circle-button"]} ${pr.compactSend}`}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AgentPanel({
  width = 400,
  prompt,
  actions,
  status,
  statusClassName,
  promptClassName,
}: {
  /** The sidebar's stored width (the console's default is 500; min 324). */
  width?: number;
  prompt: string;
  actions: AgentAction[];
  /** The status line under the history ("Thinking…"); none when the agent is idle. */
  status?: string;
  statusClassName?: string;
  promptClassName?: string;
}) {
  const collapseButton = (
    <div className={sidebar["collapse-hover-container"]}>
      <div className={sidebar["collapse-button-container"]}>
        <Tip>
          <Button variant="text" size="tiny" iconLeft={<Icon.PanelRightClose className="icon" />} />
        </Tip>
      </div>
    </div>
  );
  return (
    <div
      className={classNames(sidebar["collapse-container"], sidebar["resizable-sidebar"])}
      style={{ "--sidebar-width": `${width}px` } as React.CSSProperties}
      role="button"
      tabIndex={0}
      aria-expanded
      data-testid="agent-panel"
    >
      {collapseButton}
      <div
        className={classNames(
          sidebar["resize-container-wrapper"],
          resize["resize-container"],
          resize["left-right"],
          resize["left-drag-area"],
        )}
      >
        <div style={{ width }} className={sidebar["resize-container-content"]}>
          {collapseButton}
          <div className={sidebar["data-container"]}>
            <div className={sidebar["tabs"]}>
              <Button size="tiny" variant="text" iconLeft={<Icon.Info />}>
                Info
              </Button>
              <Button size="tiny" variant="text" iconLeft={<LatchGpt />} pressed>
                Agent
              </Button>
            </div>
            <div className={sidebar["resize-container-content"]}>
              <div className={nb["agent-history"]}>
                <div className={history["agent-history-container"]}>
                  <div className={history["content"]}>
                    <div className={classNames(history["step-section"], history["small-headerless"])}>
                      <div className={classNames(history["user-prompt"], promptClassName)} data-testid="agent-user-prompt">
                        <div className={history["user-prompt-header"]}>
                          <span className={history["user-prompt-query"]}>{prompt}</span>
                        </div>
                      </div>
                      {actions.map((x) => (
                        <ActionRow key={x.key} action={x} />
                      ))}
                    </div>
                    {status != null && (
                      <div className={statusClassName} data-testid="agent-status">
                        <div className={history["agent-status"]}>
                          <AnimatedLoaderCircle animate />
                          <span className={classNames(history["agent-status-label"], history["shimmer"])}>{status}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className={nb["agent-prompt-entry-container"]}>
                <PromptEntry running={status != null} />
              </div>
            </div>
          </div>
        </div>
        <div className={resize["drag-area"]} role="button" tabIndex={0} />
      </div>
    </div>
  );
}
