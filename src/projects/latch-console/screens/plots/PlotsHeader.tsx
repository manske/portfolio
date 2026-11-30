// The Plots page header (console pages/Plots/pageNavbar → components/pageNavbar): title, "Beta"
// subtitle with the learn link, and the My Plots / Templates tabs. Same markup and classes.
import classNames from "classnames";
import * as React from "react";

import cls from "../../vendor/components/pageNavbar/index.module.css";
import { LayoutTemplate, LightBulb } from "./icons";

export function PlotsHeader({ title = "Plots" }: { title?: string }) {
  return (
    <div className={cls["container"]} data-testid="page-header">
      <div className={cls["topbar"]}>
        <div className={cls["title-container"]}>
          <div className={cls["title"]} data-testid="page-title">
            {title}
          </div>
        </div>
        <div className={cls["subtitle"]}>
          {/* Design change (Nathan, 2026-11-28): no "Beta" tag. */}
          <div className={cls["learn-link"]}>
            <button className={cls["learn-button-icon"]} data-label="Learn">
              <LightBulb />
            </button>
          </div>
        </div>
        <div className="pushdown" />
        <div className={cls["extra-nav-row"]} />
      </div>
      <div className={cls["links"]}>
        <a
          style={{ position: "relative" }}
          className={classNames(cls["element"], cls["tab-element"], cls["selected"])}
          aria-current="page"
          data-testid="tab-my-plots"
        >
          <span className={cls["tab-label"]} title="My Plots">
            My Plots
          </span>
        </a>
        <a style={{ position: "relative" }} className={classNames(cls["element"], cls["tab-element"])}>
          <LayoutTemplate />
          <span className={cls["tab-label"]} title="Templates">
            Templates
          </span>
        </a>
      </div>
    </div>
  );
}
