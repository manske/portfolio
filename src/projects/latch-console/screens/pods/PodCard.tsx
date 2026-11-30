"use client";

// A pod card, from the console's components/appCard (+ podControls, progressCircle): the same
// markup, the console's own Button and Latch icons, and its JSS recreated in pods.module.css.
// Data-free: everything the GraphQL query supplied is a prop, and `status` drives the states the
// animation steps through (Dormant → Starting → Running).

import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { Button } from "../../vendor/components/button";
import { JupyterLogo2 } from "../../vendor/components/icons/jupyterLogo2";
import { Loader } from "../../vendor/components/icons/loader";
import { PodCompute } from "../../vendor/components/icons/podCompute";
import { Ram } from "../../vendor/components/icons/ram";
import { RLogo2 } from "../../vendor/components/icons/rLogo2";
import { tertiaryColorsArray } from "../../vendor/css/tertiaryColors";
import { stringToHash } from "../../vendor/utils/stringToHash";
import spin from "../../vendor/components/spinner/index.module.css";
import cls from "./pods.module.css";

/** Pod statuses the card renders (the console's PodStatus subset a start goes through). */
export type PodStatus = "STOPPED" | "STARTING" | "RUNNING";

export interface PodCardProps {
  id: string;
  name: string;
  status: PodStatus;
  /** While starting: the startup event (console podStatus.ts ruleMap), e.g. "Pulling Image". */
  startup?: { label: string; progress: number };
  cores: number;
  memory: string;
  /** "used/total" GiB. */
  disk: string;
  /** awsRegionToGeoLocation, e.g. "Oregon 🇺🇸". */
  region: string;
  jupyter?: boolean;
  rstudio?: boolean;
  selected?: boolean;
  dataV?: boolean;
  // For the animation (all off by default):
  /** The start request is in flight: the Start button spins, disabled (appCard isStartingRequestInProgress). */
  requesting?: boolean;
  /** Running, but the apps (JupyterLab, RStudio) haven't answered their health checks yet
   *  (podControls jupyterStatus / rstudioStatus); default true. */
  appsReady?: boolean;
  /** The pointer is over the card / over one of its buttons, or pressing one. */
  cardHover?: boolean;
  hover?: "start" | "jupyter";
  press?: "start" | "jupyter";
}

// components/catalog/catalogInput/utils.ts stringToColor
const stringToColor = (s: string) => tertiaryColorsArray[stringToHash(s) % tertiaryColorsArray.length]!;

const hexAlpha = (hex: string, a: number) => {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

// appCard StatusBar
const STATUS_CLASS: Record<PodStatus, string> = {
  STOPPED: cls["status-bar-stopped"],
  STARTING: cls["status-bar-starting"],
  RUNNING: cls["status-bar-running"],
};
export const STATUS_LABEL: Record<PodStatus, string> = {
  STOPPED: "Dormant",
  STARTING: "Starting",
  RUNNING: "Running",
};
// podStatus.ts podPercentages
export const STATUS_PROGRESS: Partial<Record<PodStatus, number>> = {
  STARTING: 0.1,
  RUNNING: 1,
};

const RADIUS = 9;
const CIRCUMFERENCE = RADIUS * 2 * Math.PI;

/** components/spinner Spinner (className "icon"), around the Loader icon. */
export const Spinner = () => (
  <div className={classNames(spin["upload-spinner"], spin["active"], "icon")}>
    <Loader />
  </div>
);

/** components/progressCircle with showStopIcon. */
export function ProgressCircle({ value }: { value: number }) {
  const progress = Math.max(Math.min(value, 1), 0);
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="icon lucide">
      <circle cx="12" cy="12" r={RADIUS} strokeWidth="3" stroke="rgba(66, 82, 110, 0.16)" />
      <circle
        cx="12"
        cy="12"
        r={RADIUS}
        strokeWidth="3"
        style={{
          strokeDashoffset: CIRCUMFERENCE * (1 - progress),
          stroke: "#1d60fa",
        }}
        className={cls["progress"]}
      />
      <rect x="9" y="9" width="6" height="6" rx="2" fill="#1d60fa" />
    </svg>
  );
}

const Tip = ({ top, children }: { top?: boolean; children: React.ReactNode }) => (
  <div className={classNames(cls["tip"], { [cls["tip-top"]]: top })} style={top ? { height: "auto" } : undefined}>
    {children}
  </div>
);

export function PodCard(p: PodCardProps) {
  const color = stringToColor(p.name);
  const v = (key: string) => (p.dataV ? { "data-v": key } : {});
  const running = p.status === "RUNNING";
  const appsOpen = running && p.appsReady !== false;
  // The animation's pointer: the console's :hover / pressed looks on a button.
  const look = (which: "start" | "jupyter") => ({
    pressed: p.press === which || undefined,
    className: p.hover === which && p.press !== which ? cls["hover"] : undefined,
  });

  const action =
    p.status === "RUNNING" ? (
      <Button size="sm" variant="secondary" danger iconLeft={<Icon.OctagonPause className="icon" />} />
    ) : p.status === "STOPPED" ? (
      <Button
        size="sm"
        id={`start-pod-${p.id}`}
        variant="secondary"
        iconLeft={p.requesting ? <Spinner /> : <Icon.CirclePlay className="icon" />}
        disabled={p.requesting}
        {...(!p.requesting && look("start"))}
      />
    ) : (
      <Button
        size="sm"
        variant="secondary"
        iconLeft={<ProgressCircle value={p.startup?.progress ?? STATUS_PROGRESS[p.status] ?? 0} />}
      />
    );

  return (
    <Button
      variant="secondary"
      size="custom"
      noStyle
      id={p.id}
      pressed={p.selected}
      className={classNames(cls["button-container"], {
        [cls["selected"]]: p.selected,
        [cls["card-hover"]]: p.cardHover,
      })}
      drag={{}}
      data-testid={p.dataV ? "pod-card" : undefined}
    >
      <div className={cls["card"]} {...v("pod-card-body")}>
        <div className={cls["col"]}>
          <div className={cls["pod-logo"]} style={{ background: color[400] }} {...v("pod-logo")}>
            <PodCompute
              style={{
                filter: `drop-shadow(0px 1px 0px ${hexAlpha(color[800], 0.25)})`,
              }}
            />
          </div>
        </div>
        <div className={classNames(cls["col"], cls["fill"])}>
          <div className={cls["row-space-between"]}>
            <div className={cls["status-container"]}>
              <span className={cls["display-name"]} title={p.name} {...v("pod-name")}>
                {p.name}
              </span>
              <div>
                <Tip>
                  <div className={cls["status-item"]} {...v("pod-status")}>
                    <div className={classNames(cls["circle"], STATUS_CLASS[p.status])} {...v("pod-status-dot")}>
                      {" "}
                    </div>
                    {p.startup?.label ?? STATUS_LABEL[p.status]}
                  </div>
                </Tip>
              </div>
            </div>
            <div className={cls["button-row"]}>
              <Tip top>{action}</Tip>
              <div className={cls["dropdown-container"]}>
                <Button size="sm" iconLeft={<Icon.Ellipsis className="icon" />} variant="text" />
              </div>
            </div>
          </div>
          <div className={cls["link-list"]}>
            <div className={cls["bottom-row-left"]} {...v("pod-apps")}>
              {p.jupyter !== false && (
                <Tip>
                  <Button
                    variant="secondary"
                    size="sm"
                    target="_blank"
                    disabled={!appsOpen}
                    href={appsOpen ? "#" : undefined}
                    iconRight={<JupyterLogo2 />}
                    {...(appsOpen && look("jupyter"))}
                  />
                </Tip>
              )}
              {p.rstudio !== false && (
                <Tip>
                  <Button
                    variant="secondary"
                    size="sm"
                    target="_blank"
                    disabled={!appsOpen}
                    href={appsOpen ? "#" : undefined}
                    iconRight={<RLogo2 />}
                  />
                </Tip>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className={cls["bottom-row-container"]} {...v("pod-footer")}>
        <div className={cls["compute-info-row"]}>
          <div className={cls["compute-info-row-item"]} {...v("pod-stat")}>
            <Icon.Cpu /> {p.cores}
          </div>
          <div className={cls["compute-info-row-item"]}>
            <Ram /> {p.memory}
          </div>
          <div className={cls["compute-info-row-item"]}>
            <Icon.HardDrive /> {p.disk}
          </div>
          <div className={cls["compute-info-row-item"]}>
            <Icon.TramFront />
            {p.region}
          </div>
        </div>
      </div>
    </Button>
  );
}
