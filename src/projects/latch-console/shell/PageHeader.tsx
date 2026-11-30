// The console's page header (components/pageNavbar): title, optional subtitle, actions on the
// right. Same markup and vendored classes; routing and the "learn" popover are left out.
import * as React from "react";

import cls from "../vendor/components/pageNavbar/index.module.css";

export function PageHeader({ title, actions }: { title: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className={cls["container"]} data-v="page-header">
      <div className={cls["topbar"]}>
        <div className={cls["title-container"]}>
          <div className={cls["title"]} data-v="page-title">
            {title}
          </div>
        </div>
        <div className="pushdown" />
        {actions != null && <div className={cls["extra-nav-row"]}>{actions}</div>}
      </div>
    </div>
  );
}
