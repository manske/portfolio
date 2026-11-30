// The Pods page's info sidebar, open for the selected pod (console components/sidebar SideBar +
// sidebar/podInfo PodSidebar): the pod's name with its status bean, the start / cancel / stop
// action and Manage Pod, then Created, Pod ID, Cores and RAM, Storage (bar + used / total),
// Origin (template, version), Past 7 Day Usage and the SSH Endpoint card. The status follows the
// card's, so the animation steps both together. Same markup and vendored classes as the Data
// sidebar; the JSS bits (storage bar, origin gap) are inline. Values are the demo's.
import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { Button } from "../../vendor/components/button";
import { AnimatedLoaderCircle } from "../../vendor/components/icons/animatedLoaderCircle";
import { Dot } from "../../vendor/components/icons/dot";
import { PodTemplate } from "../../vendor/components/icons/podTemplate";
import bean from "../../vendor/components/jellybean/index.module.css";
import info from "../../vendor/components/sidebar/info/index.module.css";
import side from "../../vendor/components/sidebar/index.module.css";
import { KeyValuePair, SectionWithTitle } from "../data/DataSidebar";
import { ProgressCircle, STATUS_LABEL, STATUS_PROGRESS, type PodStatus } from "./PodCard";
import cls from "./pods.module.css";

const FLAVOR: Record<PodStatus, string> = {
  STOPPED: bean["neutral"],
  STARTING: bean["warning"],
  RUNNING: bean["success"],
};

/** sidebar/info DetailChunk (no link). */
const DetailChunk = ({ text, icon }: { text: string; icon: React.ReactNode }) => (
  <div className={info["detail-chunk"]}>
    <div className={classNames(info["icon"], info["detail-icon"])}>{icon}</div>
    <span className={info["detail-text"]}>{text}</span>
  </div>
);

/** components/progressBar, as the Storage value draws it (PodSidebar singleProgessBarContainer). */
const StorageBar = ({ used, total }: { used: number; total: number }) => (
  <div style={{ display: "flex", flexWrap: "nowrap", whiteSpace: "nowrap", gap: 6, alignItems: "center" }}>
    <div style={{ height: 6, width: 48, flexShrink: 1, display: "flex", position: "relative" }}>
      <div
        style={{
          width: "100%",
          height: "100%",
          borderRadius: "var(--border-radius-small)",
          background: "var(--color-light-neutral-40)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: "0 auto 0 0",
          width: `${(used / total) * 100}%`,
          minWidth: "10%",
          borderRadius: "var(--border-radius-small)",
          background: "var(--accent-bg)",
        }}
      />
    </div>
    {used} / {total}
  </div>
);

export function PodSidebar({
  name,
  status,
  startup,
  cores,
  memory,
  disk,
}: {
  name: string;
  status: PodStatus;
  startup?: { label: string; progress: number };
  cores: number;
  /** e.g. "32 GiB" */
  memory: string;
  /** "used/total" GiB */
  disk: string;
}) {
  const [used, total] = disk.split("/").map((x) => Number.parseInt(x, 10));
  const action =
    status === "STOPPED" ? (
      <Button size="md" iconLeft={<Icon.PlayCircle className="icon" />}>
        Start Pod
      </Button>
    ) : status === "STARTING" ? (
      <Button
        size="md"
        variant="secondary"
        iconLeft={<ProgressCircle value={startup?.progress ?? STATUS_PROGRESS.STARTING ?? 0} />}
      >
        Cancel Pod Startup
      </Button>
    ) : (
      <Button size="md" variant="secondary" danger iconLeft={<Icon.OctagonPause className="icon" />}>
        Stop Pod
      </Button>
    );
  return (
    <div
      className={side["collapse-container"]}
      role="button"
      tabIndex={0}
      aria-expanded
      data-v="pod-sidebar"
    >
      <div className={side["collapse-hover-container"]}>
        <div className={side["collapse-button-container"]}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <Button variant="text" size="tiny" iconLeft={<Icon.PanelRightClose className="icon" />} />
          </div>
        </div>
      </div>
      <div className={side["container"]}>
        <div className={side["data-container"]}>
          <div className={side["data-layout-container"]}>
            <div className={side["title-container"]}>
              <div className={side["title"]}>{name}</div>
              <div className={side["description"]}>
                <div className={classNames(bean["bean"], FLAVOR[status])} data-anim="pod-sidebar-status">
                  {/* Design change (Nathan, 2026-11-27): starting, the bean shows the agent's
                      animated loader circle (live: the Loader spinner). */}
                  {status === "STARTING" ? <AnimatedLoaderCircle animate className="icon" /> : <Dot className="icon" />}
                  <div className={cls["status-item"]} style={{ color: "inherit" }}>
                    {startup?.label ?? STATUS_LABEL[status]}
                  </div>
                </div>
              </div>
              <div className={side["actions"]}>
                {action}
                <Button variant="secondary" size="md" iconLeft={<Icon.Cog className="icon" />}>
                  Manage Pod
                </Button>
              </div>
            </div>
            <div className={classNames(info["basic-section"], info["lone-basic-section"])}>
              <KeyValuePair k="Created" value="11/18/2026, 3:42 PM" />
              <KeyValuePair k="Pod ID" value="50213" />
              <KeyValuePair
                keyIcon={<Icon.Cpu className="icon" />}
                k="Cores and RAM"
                value={`${cores} Cores, ${memory.replace(" ", "")} RAM`}
              />
              <KeyValuePair
                keyIcon={<Icon.HardDrive className="icon" />}
                k="Storage"
                value={<StorageBar used={used ?? 0} total={total ?? 100} />}
              />
            </div>
            <SectionWithTitle title="Origin">
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--margin-xs)", paddingTop: "var(--margin-xs)" }}>
                <KeyValuePair
                  keyIcon={<PodTemplate className="icon" />}
                  k="Template"
                  value={<a className={info["key-value-link"]}>JupyterLab</a>}
                />
                <KeyValuePair keyIcon={<Icon.Milestone className="icon" />} k="Version" value="1.4.0" />
              </div>
            </SectionWithTitle>
            <SectionWithTitle title="Past 7 Day Usage">
              <DetailChunk text="41.25 credits" icon={<Icon.Coins className="icon" />} />
              <DetailChunk text="6.5 hours run" icon={<Icon.Bike className="icon" />} />
            </SectionWithTitle>
            <div className={info["side-bar-card"]}>
              <div className={info["side-bar-card-header"]}>
                <div className={info["title-icon"]}>
                  <Icon.SquareTerminal className="icon" />
                  SSH Endpoint
                </div>
                <div className={info["card-header-actions"]} />
              </div>
              <div>
                <div className={info["string-container"]}>
                  <p>
                    ssh -o ServerAliveInterval=30 -o ServerAliveCountMax=5 -J root@pods-ssh.latch.bio
                    root@50213.pods-ssh.latch.bio
                  </p>
                  <div className={info["copy-string"]}>
                    <div style={{ display: "flex", alignItems: "center" }}>
                      <Button
                        variant="text"
                        className={info["height-full"]}
                        iconLeft={<Icon.Copy className="icon" />}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
