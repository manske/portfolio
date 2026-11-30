// The workflow page's info sidebar, open (console components/sidebar SideBar +
// sidebar/workflow WorkflowSidebar): the workflow's name and description, Version / Version ID / Avg. Run Time /
// Avg. Cost, Tutorial & Docs, Source Code (Fork Workflow, license) and Author. Same markup and
// vendored classes as the Data sidebar (DataSidebar.tsx). Values are the demo's.
import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { WORKFLOW } from "../../demo";
import { Button } from "../../vendor/components/button";
import { GithubLogo } from "../../vendor/components/icons/githubLogo";
import info from "../../vendor/components/sidebar/info/index.module.css";
import side from "../../vendor/components/sidebar/index.module.css";
import { KeyValuePair, SectionWithTitle } from "../data/DataSidebar";
import wsb from "./sidebar.module.css";

/** sidebar/info DetailChunk: an icon and muted text, linked (accent) when it has an href. */
const DetailChunk = ({ text, icon, href }: { text: string; icon?: React.ReactNode; href?: boolean }) => {
  const chunk = (
    <div className={info["detail-chunk"]}>
      {icon != null && <div className={classNames(info["icon"], info["detail-icon"])}>{icon}</div>}
      <span className={info["detail-text"]}>{text}</span>
    </div>
  );
  return href ? <a className={info["link"]}>{chunk}</a> : chunk;
};

export function WorkflowSidebar() {
  return (
    <div
      className={side["collapse-container"]}
      role="button"
      tabIndex={0}
      aria-expanded
      data-v="wf-sidebar"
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
              {/* The plain title (no Nextflow "Forch" tram glyph): Nathan, 2026-11-27. */}
              <div className={side["title"]}>{WORKFLOW.name}</div>
              <div className={side["description"]}>
                RNA sequencing analysis pipeline for gene and isoform quantification, with extensive
                quality control.
              </div>
            </div>
            <div className={classNames(info["basic-section"], info["lone-basic-section"])}>
              <KeyValuePair keyIcon={<Icon.Milestone />} k="Version" value={WORKFLOW.version} />
              <KeyValuePair keyIcon={<Icon.Fingerprint />} k="Version ID" value="2873104" />
              <KeyValuePair keyIcon={<Icon.Bike />} k="Avg. Run Time" value="~2h 14m" />
              <KeyValuePair keyIcon={<Icon.Coins />} k="Avg. Cost" value="0.412 credits/min" />
            </div>
            <SectionWithTitle title="Tutorial & Docs">
              <DetailChunk text="Latch Wiki" icon={<Icon.BookOpen />} href />
              <DetailChunk text="Video Tutorial" icon={<Icon.PlayCircle />} href />
            </SectionWithTitle>
            <SectionWithTitle title="Source Code">
              <DetailChunk text="github.com/nf-core/rnaseq" icon={<GithubLogo className={classNames("icon", wsb.linkLogo)} />} href />
              {/* WorkflowSidebar's buttonContainer: flex, margin xs 0. */}
              <div style={{ display: "flex", margin: "var(--margin-xs) 0" }}>
                <Button variant="secondary" size="sm" iconLeft={<Icon.GitFork className="icon" />}>
                  Fork Workflow
                </Button>
              </div>
              <DetailChunk text="MIT License" icon={<Icon.Scale />} />
            </SectionWithTitle>
            <SectionWithTitle title="Author">
              <DetailChunk text="nf-core" />
            </SectionWithTitle>
          </div>
        </div>
      </div>
    </div>
  );
}
