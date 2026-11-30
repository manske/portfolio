"use client";

// Pods: the workspace's pod list (console pages/Apps): page header with the My Pods / Templates
// tabs, the Pod Grouping / New Pod toolbar, the ungrouped pod group of cards, and the collapsed
// right sidebar. Markup and classes from the console; JSS recreated in pods/pods.module.css.
// Pod cards take `statuses` so the animation can step a pod through Dormant → Starting → Running.

import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { PODS } from "../demo";
import { AppShell } from "../shell/AppShell";
import { Button } from "../vendor/components/button";
import { AddGroup } from "../vendor/components/icons/addGroup";
import { AddPod } from "../vendor/components/icons/addPod";
import { PodTemplate } from "../vendor/components/icons/podTemplate";
import nav from "../vendor/components/pageNavbar/index.module.css";
import side from "../vendor/components/sidebar/index.module.css";
import { PodCard, type PodCardProps, type PodStatus } from "./pods/PodCard";
import { PodSidebar } from "./pods/PodSidebar";
import learnIcon from "./pods/learn-icon.webp";
import cls from "./pods/pods.module.css";

/** components/pageNavbar with the Pods title, learn link and tabs. */
function PodsHeader() {
  return (
    <div className={nav["container"]} data-v="page-header">
      <div className={nav["topbar"]}>
        <div className={nav["title-container"]}>
          <div className={nav["title"]} data-v="page-title">
            Pods
          </div>
        </div>
        <div className={nav["subtitle"]}>
          <div className={nav["learn-link"]}>
            <button className={classNames(nav["learn-button-icon"], nav["learn-icon"])} data-label="Learn">
              <div className="icon lucide">
                <img src={learnIcon.src} alt="" />
              </div>
            </button>
          </div>
        </div>
        <div className="pushdown" />
        <div className={nav["extra-nav-row"]} />
      </div>
      <div className={nav["links"]}>
        <a
          className={classNames(nav["element"], nav["tab-element"], nav["selected"])}
          aria-current="page"
          style={{ position: "relative" }}
          data-v="tab-selected"
        >
          <span className={nav["tab-label"]} title="My Pods">
            My Pods
          </span>
        </a>
        <a className={classNames(nav["element"], nav["tab-element"])} style={{ position: "relative" }} data-v="tab">
          <PodTemplate className="icon" />
          <span className={nav["tab-label"]} title="Templates">
            Templates
          </span>
        </a>
      </div>
    </div>
  );
}

/** components/sidebar, collapsed (as the Pods page shows it with no pod selected). */
function CollapsedSidebar() {
  return (
    <div
      className={classNames(side["collapse-container"], side["collapsed"])}
      role="button"
      tabIndex={0}
      aria-expanded={false}
    >
      <div className={side["collapse-hover-container"]} />
      <div className={side["container"]}>
        <div className={side["collapse-hinter"]}>
          <Button size="tiny" variant="text" iconLeft={<Icon.Info className="icon" />} />
        </div>
        <div className={side["data-container"]}>
          <div className={side["un-collapse-button-container"]}>
            <div className={cls["tip"]}>
              <Button variant="text" size="tiny" iconLeft={<Icon.PanelRightOpen />} />
            </div>
          </div>
          <div className={side["data-layout-container"]}>
            <div className={side["title-container"]}>
              <div className={side["title"]} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const REGION_FLAG: Record<string, string> = { Oregon: "Oregon 🇺🇸" };

/** What the animation drives on a card (pointer looks, the start request, the apps' health). */
export type PodCardAnim = Partial<Pick<PodCardProps, "requesting" | "appsReady" | "cardHover" | "hover" | "press">>;

export function PodsScreen({
  statuses,
  startup,
  cards,
  sidebarOpen = false,
}: {
  /** Per pod (by index into demo PODS); defaults to each pod's own status. */
  statuses?: PodStatus[];
  /** Startup event shown on a starting pod, e.g. { label: "Pulling Image", progress: 0.6 }. */
  startup?: PodCardProps["startup"];
  /** Per pod (by index), for the animation. */
  cards?: PodCardAnim[];
  /** Select the first pod and open its info sidebar (following its status). Live, with nothing
   *  selected, the sidebar is collapsed. */
  sidebarOpen?: boolean;
}) {
  // A card is a <button> holding buttons (as in the console); browsers' HTML parser can't nest
  // those, so the cards render on the client only.
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  return (
    <AppShell active="pods">
      <div className={cls["container"]}>
        <div className={cls["work-area"]}>
          <PodsHeader />
          <div className={cls["content-area"]}>
            <div className={cls["header"]} data-v="pods-toolbar">
              <div className="pushdown" />
              <Button iconLeft={<AddGroup className="icon" />} variant="secondary">
                Pod Grouping
              </Button>
              <Button size="sm" variant="primary" iconLeft={<AddPod className="icon" />}>
                New Pod
              </Button>
            </div>
            <div className={cls["group-container"]}>
              <div className={cls["group"]} data-v="pod-group">
                {mounted &&
                  PODS.map((pod, i) => {
                    const status: PodStatus = statuses?.[i] ?? (pod.status === "Dormant" ? "STOPPED" : "RUNNING");
                    return (
                      <PodCard
                        key={pod.name}
                        id={`pod-${i}`}
                        name={pod.name}
                        status={status}
                        startup={status === "STARTING" ? startup : undefined}
                        cores={pod.cores}
                        memory={pod.memory}
                        disk={pod.disk}
                        region={REGION_FLAG[pod.region] ?? pod.region}
                        dataV={i === 0}
                        selected={sidebarOpen && i === 0}
                        {...cards?.[i]}
                      />
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
        {sidebarOpen ? (
          <PodSidebar
            name={PODS[0].name}
            status={statuses?.[0] ?? (PODS[0].status === "Dormant" ? "STOPPED" : "RUNNING")}
            startup={startup}
            cores={PODS[0].cores}
            memory={PODS[0].memory}
            disk={PODS[0].disk}
          />
        ) : (
          <CollapsedSidebar />
        )}
      </div>
    </AppShell>
  );
}
