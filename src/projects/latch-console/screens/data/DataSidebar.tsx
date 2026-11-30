// The Data page's info sidebar, open (console components/sidebar SideBar + sidebar/ldata
// LDataSidebar) for a selected file: title, "File, <size>", Open, the node's metadata,
// Permissions, provenance (components/eventCard), Access and the Path card. Same markup and vendored classes; the JSS parts
// (metadata gap, description row, copy button, the sm Select) are in sidebar.module.css.
import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { SELECTED_FILE_EVENTS } from "../../demo";
import { Button } from "../../vendor/components/button";
import { Input } from "../../vendor/components/icons/input";
import { Output } from "../../vendor/components/icons/output";
import info from "../../vendor/components/sidebar/info/index.module.css";
import side from "../../vendor/components/sidebar/index.module.css";
import jss from "./sidebar.module.css";

export type SidebarFile = {
  name: string;
  /** Already formatted, e.g. "1.24 GB" (the console's prettyBytes). */
  size: string;
  dataId: string;
  versionId: string;
  /** As the console prints it: new Date(birthTime).toLocaleString(). */
  created: string;
  contentType: string;
  /** longestAccessibleCanonicalUrl */
  path: string;
};

/** The console's JSS Tooltip container: a centred flex box. */
const Tip = ({ children }: { children: React.ReactNode }) => (
  <div style={{ display: "flex", alignItems: "center" }}>{children}</div>
);

export function KeyValuePair({
  k,
  value,
  valueIcon,
  keyIcon,
  v,
}: {
  k: string;
  value: React.ReactNode;
  valueIcon?: React.ReactNode;
  /** components/sidebar/info KeyValuePair keyIcon (a bare lucide icon before the key). */
  keyIcon?: React.ReactNode;
  v?: string;
}) {
  return (
    <div className={info["meta-entry"]} data-v={v}>
      <div className={info["key"]}>
        {keyIcon}
        <div className={info["key-text"]} data-v={v && `${v}-key`}>
          {k}
        </div>
      </div>
      <div className={info["value"]}>
        {valueIcon}
        {typeof value === "string" ? (
          <div className={info["value-text"]} data-v={v && `${v}-value`}>
            {value}
          </div>
        ) : (
          value
        )}
      </div>
    </div>
  );
}

/** components/select SelectBase, closed, displaySize "sm", flavor "ghost" (inline). */
const Select = ({ value }: { value: string }) => (
  <div
    tabIndex={0}
    role="button"
    className={classNames(
      jss.styledControl,
      jss.buttonContainer,
      jss.sm,
      jss.flavorGhost,
      jss.inline,
    )}
    data-v="sb-select"
  >
    <div className={jss.buttonTitle}>{value}</div>
    <Icon.ChevronDown
      className={classNames(jss.chevron, "nopointer", "icon")}
    />
  </div>
);

export const SectionWithTitle = ({
  title,
  children,
  v,
}: {
  title: string;
  children: React.ReactNode;
  v?: string;
}) => (
  <div className={info["container"]} data-v={v}>
    <div className={info["title"]} data-v={v && `${v}-title`}>
      {title}
    </div>
    <div className={info["basic-section"]}>{children}</div>
  </div>
);

export type FileEvent = {
  kind: "ingress" | "egress";
  title: string;
  ago: string;
  cause: string;
  subCause?: string;
  link?: boolean;
};

/** components/eventCard: one event (icon, "<what> <n> ago", its cause, sub-cause + link). */
function EventCard({ e, v }: { e: FileEvent; v?: string }) {
  return (
    <div className={jss.eventCard} data-v={v}>
      {e.kind === "ingress" ? (
        <Input className="icon" />
      ) : (
        <Output className="icon" />
      )}
      <div className={jss.eventInfo}>
        <div className={jss.eventHeader} data-v={v && `${v}-header`}>
          {e.title}
          <Tip>
            <div className={jss.eventLine}>{e.ago} ago</div>
          </Tip>
        </div>
        <div className={jss.eventLine} data-v={v && `${v}-line`}>
          {e.cause}
        </div>
        {(e.subCause != null || e.link) && (
          <div className={classNames(jss.eventLine, jss.eventLineLinked)}>
            {e.subCause}
            {e.link && (
              <Button
                iconLeft={<Icon.ArrowUpRight className="icon" />}
                variant="link"
                size="custom"
                className={jss.eventLink}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** components/eventCard EventsSidebarCards: the file's provenance. */
export type FileEvents = { created: FileEvent; last?: FileEvent };

function Provenance({ created, last }: FileEvents) {
  return (
    <div className={jss.eventsGap}>
      <div className={jss.eventsContainer}>
        <div className={jss.eventsTitle} data-v="sb-events-title">
          Creation Event
        </div>
        <EventCard e={created} v="sb-event" />
      </div>
      {last != null && (
        <div className={jss.eventsContainer}>
          <div className={jss.eventsTitle}>
            Last Modified
            <Button variant="link" size="custom" className={jss.seeAll}>
              See Full History »
            </Button>
          </div>
          <EventCard e={last} />
        </div>
      )}
    </div>
  );
}

export function DataSidebar({
  file,
  events = SELECTED_FILE_EVENTS,
  style,
  className,
}: {
  file: SidebarFile;
  events?: FileEvents;
  style?: React.CSSProperties;
  className?: string;
}) {
  return (
    <div
      className={classNames(side["collapse-container"], className)}
      style={style}
      role="button"
      tabIndex={0}
      aria-expanded
      data-v="sidebar"
    >
      <div className={side["collapse-hover-container"]}>
        <div className={side["collapse-button-container"]}>
          <Tip>
            <Button
              variant="text"
              size="tiny"
              iconLeft={<Icon.PanelRightClose className="icon" />}
            />
          </Tip>
        </div>
      </div>
      <div className={side["container"]}>
        <div className={side["data-container"]} data-v="sb-data">
          <div className={side["data-layout-container"]}>
            <div className={side["title-container"]}>
              <div className={side["title"]} data-v="sb-title">
                {file.name}
              </div>
              <div className={side["description"]}>
                <div className={jss.description} data-v="sb-description">
                  File, {file.size}
                </div>
              </div>
              <div className={side["actions"]}>
                <Button
                  variant="secondary"
                  size="md"
                  iconRight={<Icon.ChevronRight className="icon" />}
                  data-testid="sb-open"
                >
                  Open
                </Button>
              </div>
            </div>
            <div
              className={classNames(
                info["basic-section"],
                info["lone-basic-section"],
                jss.metadata,
              )}
              data-v="sb-meta"
            >
              {/* Design change from live (Nathan, 2026-11-15): no copy-node-URI button by the Data Id. */}
              <KeyValuePair k="Data Id" value={file.dataId} v="sb-kv" />
              <KeyValuePair k="Version Id" value={file.versionId} />
              <KeyValuePair k="Creation Time" value={file.created} />
              <KeyValuePair k="Data Type" value={file.contentType} />
            </div>
            <SectionWithTitle title="Permissions" v="sb-section">
              <KeyValuePair
                k="Members can"
                value={<Select value="Add & Remove" />}
              />
            </SectionWithTitle>
            <div
              className={classNames(
                info["basic-section"],
                info["lone-basic-section"],
              )}
              data-v="sb-events"
            >
              <Provenance {...events} />
            </div>
            <SectionWithTitle title="Access">
              <div>
                <Button
                  variant="secondary"
                  size="sm"
                  iconLeft={<Icon.UserPlus className="icon" />}
                  data-testid="sb-share"
                >
                  Share
                </Button>
              </div>
            </SectionWithTitle>
            <div className={info["side-bar-card"]} data-v="sb-card">
              <div className={info["side-bar-card-header"]}>
                <div className={info["title-icon"]}>
                  <Icon.Files className="icon" />
                  Path
                </div>
                <div className={info["card-header-actions"]} />
              </div>
              <div>
                <div className={info["string-container"]} data-v="sb-path">
                  <p>{file.path}</p>
                  <div className={info["copy-string"]}>
                    <Tip>
                      <Button
                        variant="text"
                        className={info["height-full"]}
                        iconLeft={<Icon.Copy className="icon" />}
                      />
                    </Tip>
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
