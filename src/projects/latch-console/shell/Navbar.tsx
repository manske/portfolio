"use client";

// The console's left rail, from components/navbar/index.tsx: the same markup and class names
// (from the vendored CSS module), the console's own nav icons and Button. Data-free: the account
// avatar is the Latch mark, and admin-only buttons are left out.

import classNames from "classnames";
import * as Icon from "lucide-react";
import * as React from "react";

import { Button } from "../vendor/components/button";
import { CatalogIcon } from "../vendor/components/icons/navbarIcons/catalog";
import { DataIcon } from "../vendor/components/icons/navbarIcons/data";
import { HelpIcon } from "../vendor/components/icons/navbarIcons/help";
import { PlotsIcon } from "../vendor/components/icons/navbarIcons/plots";
import { PodIcon } from "../vendor/components/icons/navbarIcons/pods";
import { WorkflowIcon } from "../vendor/components/icons/navbarIcons/workflows";
import avatar from "../vendor/components/avatar/index.module.css";
import cls from "../vendor/components/navbar/index.module.css";

export type Section = "data" | "registry" | "workflows" | "pods" | "plots";

const NAV: { id: Section; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "data", label: "Data", Icon: DataIcon },
  { id: "registry", label: "Registry", Icon: CatalogIcon },
  { id: "workflows", label: "Workflows", Icon: WorkflowIcon },
  { id: "pods", label: "Pods", Icon: PodIcon },
  { id: "plots", label: "Plots", Icon: PlotsIcon },
];

/** The Latch mark, as the console shows it for a workspace without a picture. */
const LatchMark = () => (
  <svg viewBox="0 0 40 54" fill="currentColor" width="22" height="30" aria-hidden>
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12.1688 7L32.1083 26.8875L11.9202 47L7 42.0942L22.2632 26.8827L7.24388 11.905L12.1688 7ZM27.2691 7L32.1948 11.905L27.2644 16.8202L22.3442 11.9144L27.2691 7ZM27.2644 46.7522L22.3442 41.8464L27.2691 36.9414L32.1854 41.8464L27.2644 46.7522ZM17.1756 26.883L12.2546 21.978L12.1736 22.0588L7.33447 26.8877L12.1689 31.708L12.2546 31.7935L17.1756 26.883Z"
    />
  </svg>
);

export function Navbar({ active }: { active: Section }) {
  return (
    <div className={cls["container"]} data-v="nav">
      <div id="login-container" className={cls["account"]}>
        <div className={avatar["avatar-container"]}>
          <div
            className={classNames(avatar["container"], avatar["md"], avatar["interactive"])}
            style={{ background: "var(--accent-bg)", color: "#fff", display: "grid", placeItems: "center" }}
            data-v="nav-avatar"
          >
            <LatchMark />
          </div>
        </div>
      </div>
      <div className={cls["logo-spacer"]} />
      <div className={cls["nav-row-container"]}>
        {NAV.map(({ id, label, Icon: NavIcon }) => (
          <a
            key={id}
            className={classNames(cls["nav-row"], cls["nav-bar-labeled"], { [cls["selected"]]: id === active })}
            data-label={label}
            data-v={`nav-${id}`}
          >
            <NavIcon className={cls["icon"]} />
          </a>
        ))}
      </div>
      <div className={cls["pushdown"]} />
      <div className={classNames(cls["package-modal-container"], cls["nav-bar-labeled"])} data-label="Analysis Packages">
        <Button variant="text" iconLeft={<Icon.Package />} />
      </div>
      <div className={classNames(cls["help-menu-container"], cls["nav-row"])}>
        <button
          className={classNames(cls["help-menu-button"], cls["nav-bar-labeled"], cls["eye-sore-mode"])}
          data-label="Get Help"
          data-v="nav-help"
        >
          <HelpIcon className={cls["icon"]} />
        </button>
      </div>
    </div>
  );
}
