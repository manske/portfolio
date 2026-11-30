// "Start a new analysis with Latch Agent…" (console pages/Plots agentPrompter + agentZeroPrompter
// + components/plots/agent/promptEntryBase). Same markup and classes; the prompt shows `prompt` as
// typed text (unsent), so Start is enabled as it is in the console once there's text.
import * as Icon from "lucide-react";
import * as React from "react";

import { Button } from "../../vendor/components/button";
import { AiBadge } from "../../vendor/components/icons/aiBadge";
import dropdown from "../../vendor/components/dropdown/index.module.css";
import entry from "../../vendor/components/plots/agent/promptEntryBase/index.module.css";
import input from "../../vendor/components/plots/agent/promptEntryBase/promptInput/index.module.css";
import zero from "../../vendor/pages/Plots/agentZeroPrompter/index.module.css";
import page from "../../vendor/pages/Plots/index.module.css";
import theme from "../../vendor/css/theme.module.css";
import { Cluster, DifferentialExpression, Gpu, LatchGpt, WigFile } from "./icons";
import jss from "./jss.module.css";
import pr from "./prompter.module.css";

const EXAMPLES = [
  { title: "GPU Single-Cell Clustering", icon: <Gpu /> },
  { title: "IGV Coverage Tracks", icon: <WigFile /> },
  { title: "UMAP by Sample Condition", icon: <Cluster /> },
  { title: "Differential Expression", icon: <DifferentialExpression /> },
];

export function AgentPrompter({
  prompt,
  focused = false,
  caret,
  loading = false,
}: {
  prompt: string;
  /** The box has focus (the console's focus ring), as while typing. */
  focused?: boolean;
  /** Rendered after the text, for a text caret (the animation's typing). */
  caret?: React.ReactNode;
  /** Submitted: the console disables the box and fades the text while it creates the notebook. */
  loading?: boolean;
}) {
  const hasText = prompt.trim() !== "";
  return (
    <div className={page["agent-prompter"]}>
      <p className={page["agent-prompter-title"]} data-testid="prompter-title">
        Start a new analysis with Latch Agent…
      </p>
      <div className={zero["agent-zero-prompter"]}>
        <div className={zero["prompt-entry-base"]}>
          <div className={entry["container"]}>
            <div className={`${entry["prompt-input-container"]} ${pr.box}`} data-testid="prompt-box">
              <div className={focused ? `${entry["prompt-text-toolbar"]} ${entry["focused"]}` : entry["prompt-text-toolbar"]}>
                {/* Design change from live (Nathan, 2026-11-15): no "Mode: Step by Step /
                    Proactive" row; the box is just the prompt and its controls. */}
                <div className={`${entry["prompt-content-container"]} ${pr.content}`}>
                  <div className={entry["text-row"]}>
                    <div className={entry["latch-gpt-icon-large"]}>
                      <AiBadge className={entry["ai-badge"]} />
                      <LatchGpt className={entry["gpt-icon"]} />
                    </div>
                    <div className={entry["prompt-textarea-container"]} style={{ minHeight: "2lh" }}>
                      <div className={input["mention-input-container"]}>
                        <div
                          className={`${input["mention-input"]} ${theme["fontBodySm"]}${loading ? ` ${input["loading"]}` : ""}`}
                          role="textbox"
                          style={{ userSelect: "text", whiteSpace: "pre-wrap", wordBreak: "break-word" }}
                        >
                          <p dir="auto">
                            {hasText ? prompt : <br />}
                            {caret}
                          </p>
                        </div>
                        {!hasText && <span className={input["mention-placeholder"]}>Ask away… </span>}
                      </div>
                    </div>
                  </div>
                  <div className={`${entry["prompt-controls"]} ${pr.controls}`}>
                    <div data-smart-ui-spotlight="files-controls">
                      <div className={dropdown["portal-container"]}>
                        <Button iconLeft={<Icon.Paperclip />} variant="text" size="tiny" disabled={loading}>
                          Attach
                        </Button>
                      </div>
                    </div>
                    <div className="pushdown" />
                    {/* Design change (Nathan, 2026-11-27): a round arrow button, not "Start". */}
                    <Button
                      variant="primary"
                      size="sm"
                      className={`${zero["circle-button"]} ${pr.send}`}
                      disabled={!hasText}
                      iconLeft={<Icon.ArrowUp className="icon" />}
                      ariaLabel="Start"
                      data-testid="start-button"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className={zero["agent-prompt-examples"]}>
          {EXAMPLES.map((e, i) => (
            <Button
              key={e.title}
              variant="secondary"
              className={zero["circle-button"]}
              iconLeft={e.icon}
              data-testid={i === 0 ? "example-chip" : undefined}
            >
              {e.title}
            </Button>
          ))}
        </div>
        <div>
          <Button
            href="https://wiki.latch.bio/agent/overview"
            target="_blank"
            rel="noreferrer"
            variant="link"
            size="tiny"
            iconRight={<Icon.ArrowUpRight />}
          >
            Learn more about Latch Agent
          </Button>
        </div>
      </div>
    </div>
  );
}
